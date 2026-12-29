/**
 * Semilla del módulo Implementación — Productos Lácteos La Quinta.
 *
 * Carga la Herramienta de Implementación SGI 10 meses (v4.1, enero–octubre 2027)
 * como datos del módulo: proyecto, 8 fases, 50 actividades del Plan Maestro,
 * 239 evidencias del Anexo B (checklist documental + verificación en piso),
 * 5 cortes bimestrales, 9 criterios de prelación y las 4 auditorías del plan
 * (en el módulo Auditorías, programa 2027).
 *
 * Requiere haber corrido antes `db:seed` y `db:seed:la-quinta` (gerencias y usuarios).
 * Es idempotente: no duplica ni pisa capturas ya hechas en la app.
 *
 *   npm run db:seed:implementacion
 */
import type { SistemaGestion } from "@prisma/client";
import { prisma, prismaGlobal } from "../src/lib/prisma";
import { conEmpresa } from "../src/lib/empresa-contexto";
import fs from "node:fs";
import path from "node:path";

const EMPRESA_NOMBRE = process.env.EMPRESA_NOMBRE ?? "Productos Lácteos La Quinta";
const DATA = path.join(__dirname, "data", "la-quinta");
const read = <T>(f: string): T => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf-8")) as T;

/** Siglas de la herramienta → siglas de la app (Tabla 5.3-1 de la Norma). */
const SIGLA_APP: Record<string, string> = { "S&D": "SD", "R&D": "RD", Mfg: "MFG" };
const siglaApp = (s: string) => SIGLA_APP[s] ?? s;
/** Normaliza "CEO, EHS, Mfg" → "CEO, EHS, MFG". */
const participaApp = (s: string | null) =>
  s ? s.split(",").map((x) => siglaApp(x.trim())).filter(Boolean).join(", ") : null;

type ActividadJ = { id: number; fase: string; actividad: string; L: string; P: string | null; A: string; entregable: string; clausulas: string | null; avance: number; ini: number; fin: number };
type EvidenciaJ = { numero: number; clausula: string; capitulo: string; tituloClausula: string; evidencia: string; sistema: SistemaGestion; lidera: string; critico: boolean; actividad: number | null; documentoCodigo: string | null; participa: string | null; autoriza: string };
type CorteJ = { numero: number; fecha: string; hito: string };
type CriterioJ = { codigo: string; nombre: string; dimension: string; descripcion: string; calculo: string; peso: number };
type AuditoriaJ = { numero: number; nombre: string; semanas: string; fecha: string; objetivo: string; criterio: string; responsable: string };

async function main() {
  const empresa = await prismaGlobal.empresa.findUniqueOrThrow({ where: { nombre: EMPRESA_NOMBRE } });
  console.log(`Empresa: ${empresa.nombre} (${empresa.id})`);
  await conEmpresa(empresa.id, () => sembrarEmpresa(empresa.id));
}

async function sembrarEmpresa(empresaId: string) {
  // Gerencias por sigla (nombre "Xxx (SIGLA)") y por nombre completo
  const areas = await prisma.area.findMany({ where: { deletedAt: null } });
  const areaPorSigla: Record<string, string> = {};
  const areaPorNombre: Record<string, string> = {};
  for (const a of areas) {
    const m = a.nombre.match(/\(([^)]+)\)\s*$/);
    if (m) areaPorSigla[siglaApp(m[1])] = a.id; // "Manufacturing (Mfg)" → MFG, "(S&D)" → SD
    areaPorNombre[a.nombre] = a.id;
  }
  // La herramienta llama a QMS "Management Systems (QMS)"; la app, "Quality Management System (QMS)".
  const areaId = (ref: string): string => {
    const r = ref.trim();
    const m = r.match(/\(([^)]+)\)\s*$/);
    const sig = siglaApp(m ? m[1] : r);
    const id = areaPorSigla[sig] ?? areaPorNombre[r];
    if (!id) throw new Error(`Gerencia no encontrada: ${ref}`);
    return id;
  };
  if (Object.keys(areaPorSigla).length < 12) {
    throw new Error("Faltan gerencias: corre primero npm run db:seed:la-quinta");
  }

  // 0. Permisos del módulo (misma matriz que prisma/seed.ts; idempotente para bases ya sembradas)
  console.log("Permisos del módulo IMPLEMENTACION...");
  const NIVEL: Record<string, "VER" | "EDITAR" | "APROBAR"> = { ADMIN: "APROBAR", AUDITOR: "APROBAR", RESPONSABLE_PROCESO: "EDITAR", LECTURA: "VER" };
  for (const rol of await prisma.rol.findMany()) {
    await prisma.permisoModulo.upsert({
      where: { empresaId_rolId_modulo: { empresaId, rolId: rol.id, modulo: "IMPLEMENTACION" } },
      update: {},
      create: { rolId: rol.id, modulo: "IMPLEMENTACION", nivel: NIVEL[rol.nombre] ?? "VER" },
    });
  }

  const param = read<Record<string, unknown>>("parametros_implementacion.json");
  const plan = read<{ fases: Record<string, string>; actividades: ActividadJ[] }>("plan_maestro.json");

  // 1. Proyecto
  console.log("Proyecto de implementación...");
  const nombre = "Implementación SGI La Quinta 2027 (Norma Integrada v29)";
  let proyecto = await prisma.proyectoImplementacion.findFirst({ where: { nombre } });
  if (!proyecto) {
    proyecto = await prisma.proyectoImplementacion.create({
      data: {
        nombre,
        normaBase: "Norma Integrada v29 (MN-IMS-01) · Herramienta de Implementación SGI 10 meses v4.1",
        fechaInicio: new Date(`${param.semanaInicioLunes as string}T00:00:00.000Z`),
        semanas: 44,
        pesoDocumental: 0.4,
        parametros: param as object,
        activo: true,
      },
    });
  }

  // 2. Fases
  console.log("Fases...");
  const faseId: Record<string, string> = {};
  let orden = 0;
  for (const [codigo, nom] of Object.entries(plan.fases)) {
    const f = await prisma.faseImplementacion.upsert({
      where: { proyectoId_codigo: { proyectoId: proyecto.id, codigo } },
      update: {},
      create: { proyectoId: proyecto.id, codigo, nombre: nom, orden: orden++ },
    });
    faseId[codigo] = f.id;
  }

  // 3. Actividades del Plan Maestro (50)
  console.log("Plan Maestro Gantt...");
  const actividadId: Record<number, string> = {};
  let na = 0;
  for (const a of plan.actividades) {
    const existente = await prisma.actividadPlanMaestro.findUnique({ where: { proyectoId_numero: { proyectoId: proyecto.id, numero: a.id } } });
    if (existente) {
      actividadId[a.id] = existente.id;
      continue;
    }
    const creada = await prisma.actividadPlanMaestro.create({
      data: {
        proyectoId: proyecto.id,
        numero: a.id,
        faseId: faseId[a.fase],
        nombre: a.actividad,
        lideraAreaId: areaId(a.L),
        participa: participaApp(a.P),
        autorizaAreaId: areaId(a.A),
        entregable: a.entregable,
        clausulas: a.clausulas,
        semanaInicio: a.ini,
        semanaFin: a.fin,
        avance: a.avance ?? 0,
      },
    });
    actividadId[a.id] = creada.id;
    na++;
  }
  console.log(`  ${na} actividades nuevas`);

  // 4. Evidencias (239) — el estado documental se toma de la Lista Maestra (documentos.json)
  console.log("Evidencias del Anexo B (checklist + piso)...");
  const estadoDoc: Record<string, { estado: string; fechaEmision: string | null }> = {};
  for (const d of read<Array<{ codigo: string; estado: string; fechaEmision: string | null }>>("documentos.json")) estadoDoc[d.codigo] = d;
  const documental = (codigo: string | null) => {
    const d = codigo ? estadoDoc[codigo.split(",")[0].trim()] : undefined;
    if (!d) return { estadoDocumental: "NO_INICIADO" as const, fechaReal: null as Date | null };
    if (d.estado === "Emitido") return { estadoDocumental: "APROBADO" as const, fechaReal: d.fechaEmision ? new Date(`${d.fechaEmision}T00:00:00.000Z`) : null };
    if (d.estado === "En revisión") return { estadoDocumental: "EN_REVISION" as const, fechaReal: null };
    return { estadoDocumental: "EN_ELABORACION" as const, fechaReal: null };
  };
  let ne = 0;
  for (const e of read<EvidenciaJ[]>("evidencias.json")) {
    const existente = await prisma.evidenciaImplementacion.findUnique({ where: { proyectoId_numero: { proyectoId: proyecto.id, numero: e.numero } } });
    if (existente) continue;
    await prisma.evidenciaImplementacion.create({
      data: {
        proyectoId: proyecto.id,
        numero: e.numero,
        clausula: e.clausula,
        capitulo: e.capitulo,
        tituloClausula: e.tituloClausula,
        evidencia: e.evidencia,
        sistema: e.sistema,
        lideraAreaId: areaId(e.lidera),
        participa: participaApp(e.participa),
        autorizaAreaId: areaId(e.autoriza),
        critico: e.critico,
        actividadId: e.actividad ? actividadId[e.actividad] : null,
        documentoCodigo: e.documentoCodigo,
        ...documental(e.documentoCodigo),
      },
    });
    ne++;
  }
  console.log(`  ${ne} evidencias nuevas`);

  // 5. Cortes bimestrales (5)
  console.log("Cortes bimestrales...");
  for (const c of read<CorteJ[]>("cortes.json")) {
    await prisma.corteBimestral.upsert({
      where: { proyectoId_numero: { proyectoId: proyecto.id, numero: c.numero } },
      update: {},
      create: { proyectoId: proyecto.id, numero: c.numero, fecha: new Date(`${c.fecha}T00:00:00.000Z`), hito: c.hito },
    });
  }

  // 6. Criterios de prelación (9)
  console.log("Criterios y pesos...");
  for (const c of read<CriterioJ[]>("criterios_prelacion.json")) {
    await prisma.criterioPrelacion.upsert({
      where: { proyectoId_codigo: { proyectoId: proyecto.id, codigo: c.codigo } },
      update: {},
      create: { proyectoId: proyecto.id, ...c },
    });
  }

  // 7. Las 4 auditorías del plan → módulo Auditorías (programa 2027)
  console.log("Auditorías del plan 2027...");
  const lider =
    (await prismaGlobal.usuario.findFirst({ where: { email: "gerente.ims@laquinta.local", empresaId } })) ??
    (await prismaGlobal.usuario.findFirstOrThrow({ where: { rol: { nombre: "ADMIN" }, empresaId } }));
  const programa = await prisma.programaAuditoria.findFirst({ where: { anio: 2027 } }) ??
    (await prisma.programaAuditoria.create({ data: { anio: 2027, nombre: "Programa 2027 — implementación y certificación", descripcion: "Las 4 auditorías del plan de 10 meses (Herramienta de Implementación SGI)" } }));
  let nau = 0;
  for (const a of read<AuditoriaJ[]>("auditorias_plan.json")) {
    const alcance = `${a.nombre} (sem. ${a.semanas}) — ${a.objetivo}`;
    const ya = await prisma.auditoria.findFirst({ where: { programaId: programa.id, alcance: { startsWith: a.nombre } } });
    if (ya) continue;
    const inicio = new Date(`${a.fecha}T00:00:00.000Z`);
    const fin = new Date(inicio); fin.setUTCDate(fin.getUTCDate() + 11);
    await prisma.auditoria.create({
      data: {
        programaId: programa.id,
        tipo: a.numero <= 2 ? "INTERNA" : a.numero === 3 ? "EXTERNA" : "CERTIFICACION",
        alcance: `${alcance} · Criterio para avanzar: ${a.criterio}`,
        fechaInicio: inicio, fechaFin: fin,
        liderAuditorId: lider.id, equipoAuditor: a.responsable, estado: "PROGRAMADA",
      },
    });
    nau++;
  }
  console.log(`  ${nau} auditorías nuevas`);
  console.log("Listo: módulo Implementación sembrado.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prismaGlobal.$disconnect());
