import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { buildPaginatedResult, paginationArgs } from "../../utils/pagination";
import {
  calcularDashboard,
  calcularPrelacion,
  estadoCorte,
  fechaDeSemana,
  PCT_DOCUMENTAL,
  PCT_PISO,
  type EntradaCalculo,
  type ParametrosPrelacion,
} from "./implementacion.calculo";
import type {
  ActualizarActividadInput,
  ActualizarDocumentalInput,
  ActualizarPesosInput,
  ActualizarPisoInput,
  AjustarOlaInput,
  CapturarCorteInput,
  ListarEvidenciasQuery,
} from "./implementacion.validators";

const AREA_SELECT = { select: { id: true, nombre: true } };

const SIGLA_NORMA: Record<string, string> = { "S&D": "SD", "R&D": "RD", Mfg: "MFG" };
/** Sigla de una gerencia a partir de su nombre "Xxx (SIGLA)", normalizada a la Tabla 5.3-1 (SD, RD, MFG). */
export function siglaDeNombre(nombre: string): string {
  const m = nombre.match(/\(([^)]+)\)\s*$/);
  const s = m ? m[1] : nombre;
  return SIGLA_NORMA[s] ?? s;
}

export async function obtenerProyecto() {
  const proyecto = await prisma.proyectoImplementacion.findFirst({
    where: { activo: true },
    include: { fases: { orderBy: { orden: "asc" } }, criterios: { orderBy: { codigo: "asc" } }, cortes: { orderBy: { numero: "asc" } } },
  });
  if (!proyecto) throw AppError.notFound("No hay un proyecto de implementación activo. Corre la semilla db:seed:implementacion.");
  return proyecto;
}

/** Carga todo lo que el motor de cálculo necesita (una sola vez por petición). */
async function cargarEntrada(hoy?: Date): Promise<EntradaCalculo & { proyectoId: string }> {
  const proyecto = await obtenerProyecto();
  const [areas, evidencias, actividades, ncs, cortes, ajustes] = await Promise.all([
    prisma.area.findMany({ where: { deletedAt: null }, select: { id: true, nombre: true } }),
    prisma.evidenciaImplementacion.findMany({
      where: { proyectoId: proyecto.id },
      select: {
        numero: true, lideraAreaId: true, autorizaAreaId: true, participa: true, critico: true, sistema: true,
        estadoDocumental: true, estadoImplementacion: true, resultado: true, actividad: { select: { semanaFin: true } },
      },
    }),
    prisma.actividadPlanMaestro.findMany({ where: { proyectoId: proyecto.id }, select: { avance: true } }),
    prisma.noConformidad.findMany({ where: { deletedAt: null }, select: { areaId: true, clasificacion: true, estado: true } }),
    prisma.corteBimestral.findMany({ where: { proyectoId: proyecto.id }, include: { resultados: true }, orderBy: { numero: "asc" } }),
    prisma.ajusteOlaArea.findMany({ where: { proyectoId: proyecto.id } }),
  ]);
  const parametros = proyecto.parametros as unknown as ParametrosPrelacion;
  const siglas = new Set(parametros.ordenMatriz);
  return {
    proyectoId: proyecto.id,
    fechaInicio: proyecto.fechaInicio,
    semanas: proyecto.semanas,
    pesoDocumental: proyecto.pesoDocumental,
    parametros,
    pesos: Object.fromEntries(proyecto.criterios.map((c) => [c.codigo, c.peso])),
    areas: areas.map((a) => ({ id: a.id, nombre: a.nombre, sigla: siglaDeNombre(a.nombre) })).filter((a) => siglas.has(a.sigla)),
    evidencias: evidencias.map((x) => ({ ...x, semanaObjetivo: x.actividad?.semanaFin ?? null })),
    actividades,
    noConformidades: ncs.map((n) => ({ areaId: n.areaId, clasificacion: n.clasificacion, abierta: n.estado !== "CERRADA" })),
    cortes: cortes.map((c) => ({ numero: c.numero, fecha: c.fecha, hito: c.hito, resultados: c.resultados.map((r) => ({ areaId: r.areaId, conformidad: r.conformidad, decision: r.decision })) })),
    ajustesOla: ajustes.map((a) => ({ areaId: a.areaId, ola: a.ola })),
    hoy,
  };
}

export async function dashboard() {
  const e = await cargarEntrada();
  return calcularDashboard(e);
}

export async function prelacion() {
  const e = await cargarEntrada();
  return calcularPrelacion(e);
}

// --- Plan Maestro -----------------------------------------------------------

export async function listarPlan() {
  const proyecto = await obtenerProyecto();
  const actividades = await prisma.actividadPlanMaestro.findMany({
    where: { proyectoId: proyecto.id },
    include: { fase: true, lidera: AREA_SELECT, autoriza: AREA_SELECT, _count: { select: { evidencias: true } } },
    orderBy: { numero: "asc" },
  });
  return actividades.map((a) => ({
    ...a,
    fechaInicio: fechaDeSemana(proyecto.fechaInicio, a.semanaInicio),
    fechaFin: fechaDeSemana(proyecto.fechaInicio, a.semanaFin),
  }));
}

export async function actualizarActividad(id: string, data: ActualizarActividadInput) {
  const act = await prisma.actividadPlanMaestro.findUnique({ where: { id } });
  if (!act) throw AppError.notFound("Actividad no encontrada");
  const semanaInicio = data.semanaInicio ?? act.semanaInicio;
  const semanaFin = data.semanaFin ?? act.semanaFin;
  if (semanaFin < semanaInicio) throw AppError.badRequest("La semana fin no puede ser menor que la semana inicio");
  return prisma.actividadPlanMaestro.update({ where: { id }, data: { ...data, semanaInicio, semanaFin }, include: { fase: true, lidera: AREA_SELECT, autoriza: AREA_SELECT } });
}

// --- Evidencias: checklist documental y verificación en piso -------------------

function whereEvidencias(proyectoId: string, f: Omit<ListarEvidenciasQuery, "page" | "pageSize">) {
  return {
    proyectoId,
    ...(f.areaId ? { lideraAreaId: f.areaId } : {}),
    ...(f.sistema ? { sistema: f.sistema } : {}),
    ...(f.fase ? { actividad: { fase: { codigo: f.fase } } } : {}),
    ...(f.estadoDocumental ? { estadoDocumental: f.estadoDocumental } : {}),
    ...(f.estadoImplementacion ? { estadoImplementacion: f.estadoImplementacion } : {}),
    ...(f.resultado ? { resultado: f.resultado } : {}),
    ...(f.critico ? { critico: f.critico === "true" } : {}),
    ...(f.q
      ? {
          OR: [
            { evidencia: { contains: f.q, mode: "insensitive" as const } },
            { clausula: { startsWith: f.q } },
            { documentoCodigo: { contains: f.q, mode: "insensitive" as const } },
            { tituloClausula: { contains: f.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
}

const EVIDENCIA_INCLUDE = {
  lidera: AREA_SELECT,
  autoriza: AREA_SELECT,
  verificador: { select: { id: true, nombre: true } },
  actividad: { select: { id: true, numero: true, nombre: true, semanaFin: true, fase: { select: { codigo: true, nombre: true } } } },
};

function decorar<T extends { estadoDocumental: keyof typeof PCT_DOCUMENTAL; estadoImplementacion: keyof typeof PCT_PISO; actividad: { semanaFin: number } | null; fechaReal: Date | null }>(fechaInicio: Date, x: T) {
  const fechaObjetivo = x.actividad ? fechaDeSemana(fechaInicio, x.actividad.semanaFin) : null;
  return {
    ...x,
    pctDocumental: PCT_DOCUMENTAL[x.estadoDocumental],
    pctPiso: PCT_PISO[x.estadoImplementacion],
    semanaObjetivo: x.actividad?.semanaFin ?? null,
    fechaObjetivo,
    desviacionDias: fechaObjetivo && x.fechaReal ? Math.round((x.fechaReal.getTime() - fechaObjetivo.getTime()) / 86400000) : null,
  };
}

export async function listarEvidencias(f: ListarEvidenciasQuery) {
  const proyecto = await obtenerProyecto();
  const where = whereEvidencias(proyecto.id, f);
  const [data, total] = await Promise.all([
    prisma.evidenciaImplementacion.findMany({ where, include: EVIDENCIA_INCLUDE, orderBy: { numero: "asc" }, ...paginationArgs(f) }),
    prisma.evidenciaImplementacion.count({ where }),
  ]);
  return buildPaginatedResult(data.map((x) => decorar(proyecto.fechaInicio, x)), total, f);
}

export async function listarEvidenciasParaExportar(f: Omit<ListarEvidenciasQuery, "page" | "pageSize">) {
  const proyecto = await obtenerProyecto();
  const data = await prisma.evidenciaImplementacion.findMany({ where: whereEvidencias(proyecto.id, f), include: EVIDENCIA_INCLUDE, orderBy: { numero: "asc" }, take: 5000 });
  return data.map((x) => decorar(proyecto.fechaInicio, x));
}

export async function actualizarDocumental(id: string, data: ActualizarDocumentalInput) {
  const ev = await prisma.evidenciaImplementacion.findUnique({ where: { id } });
  if (!ev) throw AppError.notFound("Evidencia no encontrada");
  return prisma.evidenciaImplementacion.update({
    where: { id },
    data: {
      estadoDocumental: data.estadoDocumental,
      documentoCodigo: data.documentoCodigo === undefined ? ev.documentoCodigo : data.documentoCodigo,
      // Al aprobar y liberar sin fecha real, se toma la fecha de hoy.
      fechaReal: data.fechaReal === undefined ? (data.estadoDocumental === "APROBADO" && !ev.fechaReal ? new Date() : ev.fechaReal) : data.fechaReal,
      observaciones: data.observaciones === undefined ? ev.observaciones : data.observaciones,
    },
    include: EVIDENCIA_INCLUDE,
  });
}

export async function actualizarPiso(id: string, data: ActualizarPisoInput, verificadorId: string) {
  const ev = await prisma.evidenciaImplementacion.findUnique({ where: { id } });
  if (!ev) throw AppError.notFound("Evidencia no encontrada");
  if (data.resultado !== "PENDIENTE" && !data.metodoVerificacion && !ev.metodoVerificacion) {
    throw AppError.badRequest("Indica el método de verificación antes de registrar un resultado");
  }
  return prisma.evidenciaImplementacion.update({
    where: { id },
    data: {
      metodoVerificacion: data.metodoVerificacion === undefined ? ev.metodoVerificacion : data.metodoVerificacion,
      estadoImplementacion: data.estadoImplementacion,
      resultado: data.resultado,
      evidenciaObservada: data.evidenciaObservada === undefined ? ev.evidenciaObservada : data.evidenciaObservada,
      verificadorId: data.resultado === "PENDIENTE" ? ev.verificadorId : verificadorId,
      fechaVerificacion: data.fechaVerificacion === undefined ? (data.resultado === "PENDIENTE" ? ev.fechaVerificacion : new Date()) : data.fechaVerificacion,
    },
    include: EVIDENCIA_INCLUDE,
  });
}

/** Los requisitos críticos por cláusula (16 en la Norma v29) y su estado desde la verificación en piso. */
export async function criticos() {
  const proyecto = await obtenerProyecto();
  const ev = await prisma.evidenciaImplementacion.findMany({ where: { proyectoId: proyecto.id, critico: true }, select: { clausula: true, tituloClausula: true, resultado: true, evidencia: true, lidera: AREA_SELECT } });
  const porClausula = new Map<string, typeof ev>();
  for (const x of ev) porClausula.set(x.clausula, [...(porClausula.get(x.clausula) ?? []), x]);
  return [...porClausula.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }))
    .map(([clausula, lista]) => {
      const conformes = lista.filter((x) => x.resultado === "CONFORME").length;
      const nc = lista.filter((x) => x.resultado.startsWith("NC")).length;
      return {
        clausula,
        titulo: lista[0].tituloClausula,
        evidencias: lista.length,
        conformes,
        noConformes: nc,
        estado: nc > 0 ? "NO CONFORME" : conformes === lista.length ? "CONFORME" : "PENDIENTE",
        gerencias: [...new Set(lista.map((x) => x.lidera.nombre))],
      };
    });
}

// --- Cortes bimestrales ----------------------------------------------------------

export async function listarCortes() {
  const proyecto = await obtenerProyecto();
  const hoy = new Date();
  const cortes = await prisma.corteBimestral.findMany({ where: { proyectoId: proyecto.id }, include: { resultados: { include: { area: AREA_SELECT } } }, orderBy: { numero: "asc" } });
  const calc = cortes.map((c) => ({ numero: c.numero, fecha: c.fecha, resultados: [] }));
  return cortes.map((c) => ({
    ...c,
    semana: Math.floor((c.fecha.getTime() - proyecto.fechaInicio.getTime()) / (7 * 86400000)) + 1,
    estado: estadoCorte(calc, { numero: c.numero, fecha: c.fecha, resultados: [] }, hoy),
    auditadas: c.resultados.filter((r) => r.conformidad != null).length,
  }));
}

export async function capturarCorte(corteId: string, data: CapturarCorteInput) {
  const corte = await prisma.corteBimestral.findUnique({ where: { id: corteId } });
  if (!corte) throw AppError.notFound("Corte no encontrado");
  await prisma.$transaction(
    data.resultados.map((r) =>
      prisma.corteResultado.upsert({
        where: { corteId_areaId: { corteId, areaId: r.areaId } },
        update: { conformidad: r.conformidad ?? null, decision: r.decision ?? null, observaciones: r.observaciones ?? null },
        create: { corteId, areaId: r.areaId, conformidad: r.conformidad ?? null, decision: r.decision ?? null, observaciones: r.observaciones ?? null },
      })
    )
  );
  return prisma.corteBimestral.findUniqueOrThrow({ where: { id: corteId }, include: { resultados: { include: { area: AREA_SELECT } } } });
}

// --- Prelación: ajustes ------------------------------------------------------------

export async function ajustarOla(areaId: string, data: AjustarOlaInput) {
  const proyecto = await obtenerProyecto();
  if (data.ola && !data.motivo) throw AppError.badRequest("El ajuste manual de ola debe llevar el motivo (consta en el acta del comité)");
  return prisma.ajusteOlaArea.upsert({
    where: { proyectoId_areaId: { proyectoId: proyecto.id, areaId } },
    update: { ola: data.ola, motivo: data.motivo ?? null },
    create: { proyectoId: proyecto.id, areaId, ola: data.ola, motivo: data.motivo ?? null },
  });
}

export async function actualizarPesos(data: ActualizarPesosInput) {
  const proyecto = await obtenerProyecto();
  await prisma.$transaction(
    data.pesos.map((p) => prisma.criterioPrelacion.update({ where: { proyectoId_codigo: { proyectoId: proyecto.id, codigo: p.codigo } }, data: { peso: p.peso } }))
  );
  const criterios = await prisma.criterioPrelacion.findMany({ where: { proyectoId: proyecto.id }, orderBy: { codigo: "asc" } });
  const total = criterios.reduce((a, c) => a + c.peso, 0);
  return { criterios, total, advertencia: total === 100 ? null : `Los pesos suman ${total} puntos: el índice se normaliza, pero se recomienda ajustarlos a 100.` };
}
