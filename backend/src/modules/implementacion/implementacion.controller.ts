import type { Request, Response } from "express";
import { enviarExcel } from "../../utils/excel";
import * as servicio from "./implementacion.service";

const SISTEMA: Record<string, string> = { INOCUIDAD: "Inocuidad", CALIDAD: "Calidad", AMBIENTE: "Ambiente", SST: "SST", CLIENTE: "Cliente" };
const DOCUMENTAL: Record<string, string> = { NO_INICIADO: "No iniciado", EN_ELABORACION: "En elaboración", EN_REVISION: "En revisión", APROBADO: "Aprobado y liberado" };
const PISO: Record<string, string> = { NO_IMPLEMENTADO: "No implementado", EN_IMPLEMENTACION: "En implementación", IMPLEMENTADO: "Implementado", VERIFICADO: "Implementado y verificado" };
const RESULTADO: Record<string, string> = { PENDIENTE: "Pendiente", CONFORME: "Conforme", NC_MENOR: "NC Menor", NC_MAYOR: "NC Mayor", NC_CRITICA: "NC Crítica", NO_APLICA: "No aplica" };
const METODO: Record<string, string> = { OBSERVACION_EN_PISO: "Observación en piso", ENTREVISTA: "Entrevista a personal", REVISION_DE_REGISTROS: "Revisión de registros", MUESTREO_Y_ANALISIS: "Muestreo y análisis", SIMULACRO: "Simulacro" };
const DECISION: Record<string, string> = { CERTIFICADA: "Certificada", CON_RESERVAS: "Con reservas", NO_CERTIFICADA: "No certificada" };

export async function proyecto(_req: Request, res: Response) {
  res.json(await servicio.obtenerProyecto());
}
export async function dashboard(_req: Request, res: Response) {
  res.json(await servicio.dashboard());
}
export async function plan(_req: Request, res: Response) {
  res.json(await servicio.listarPlan());
}
export async function actualizarActividad(req: Request, res: Response) {
  res.json(await servicio.actualizarActividad(req.params.id, req.body));
}
export async function evidencias(req: Request, res: Response) {
  res.json(await servicio.listarEvidencias(req.query as never));
}
export async function actualizarDocumental(req: Request, res: Response) {
  res.json(await servicio.actualizarDocumental(req.params.id, req.body));
}
export async function actualizarPiso(req: Request, res: Response) {
  res.json(await servicio.actualizarPiso(req.params.id, req.body, req.auth!.sub));
}
export async function criticos(_req: Request, res: Response) {
  res.json(await servicio.criticos());
}
export async function cortes(_req: Request, res: Response) {
  res.json(await servicio.listarCortes());
}
export async function capturarCorte(req: Request, res: Response) {
  res.json(await servicio.capturarCorte(req.params.id, req.body));
}
export async function prelacion(_req: Request, res: Response) {
  res.json(await servicio.prelacion());
}
export async function ajustarOla(req: Request, res: Response) {
  res.json(await servicio.ajustarOla(req.params.areaId, req.body));
}
export async function actualizarPesos(req: Request, res: Response) {
  res.json(await servicio.actualizarPesos(req.body));
}

export async function exportarChecklist(req: Request, res: Response) {
  const filas = await servicio.listarEvidenciasParaExportar(req.query as never);
  await enviarExcel(res, "Checklist Documental.xlsx", "Checklist Documental", [
    { encabezado: "ID", valor: (r) => r.numero, ancho: 6 },
    { encabezado: "Cláusula", valor: (r) => r.clausula, ancho: 10 },
    { encabezado: "Capítulo de la Norma", valor: (r) => r.capitulo, ancho: 24 },
    { encabezado: "Título de la cláusula", valor: (r) => r.tituloClausula, ancho: 30 },
    { encabezado: "Evidencia objetiva requerida", valor: (r) => r.evidencia, ancho: 56 },
    { encabezado: "Sistema", valor: (r) => SISTEMA[r.sistema] ?? r.sistema, ancho: 11 },
    { encabezado: "Lidera (L)", valor: (r) => r.lidera.nombre, ancho: 30 },
    { encabezado: "Crítico", valor: (r) => (r.critico ? "Sí" : "No"), ancho: 8 },
    { encabezado: "Fase", valor: (r) => r.actividad?.fase.codigo ?? "", ancho: 7 },
    { encabezado: "Sem. obj.", valor: (r) => r.semanaObjetivo, ancho: 9 },
    { encabezado: "Estado documental", valor: (r) => DOCUMENTAL[r.estadoDocumental], ancho: 20 },
    { encabezado: "% Avance", valor: (r) => r.pctDocumental, ancho: 10 },
    { encabezado: "Código del documento", valor: (r) => r.documentoCodigo, ancho: 20 },
    { encabezado: "Fecha objetivo", valor: (r) => r.fechaObjetivo, ancho: 13 },
    { encabezado: "Fecha real", valor: (r) => r.fechaReal, ancho: 13 },
    { encabezado: "Desv. (días)", valor: (r) => r.desviacionDias, ancho: 11 },
    { encabezado: "Observaciones", valor: (r) => r.observaciones, ancho: 30 },
    { encabezado: "Act. plan", valor: (r) => r.actividad?.numero, ancho: 9 },
    { encabezado: "Actividad del Plan Maestro", valor: (r) => r.actividad?.nombre, ancho: 34 },
    { encabezado: "Participa (P)", valor: (r) => r.participa ?? "—", ancho: 18 },
    { encabezado: "Autoriza (A)", valor: (r) => r.autoriza?.nombre, ancho: 30 },
  ], filas);
}

export async function exportarPiso(req: Request, res: Response) {
  const filas = await servicio.listarEvidenciasParaExportar(req.query as never);
  await enviarExcel(res, "Verificacion en Piso.xlsx", "Verificación en Piso", [
    { encabezado: "ID", valor: (r) => r.numero, ancho: 6 },
    { encabezado: "Cláusula", valor: (r) => r.clausula, ancho: 10 },
    { encabezado: "Evidencia objetiva", valor: (r) => r.evidencia, ancho: 56 },
    { encabezado: "Sistema", valor: (r) => SISTEMA[r.sistema] ?? r.sistema, ancho: 11 },
    { encabezado: "Área responsable", valor: (r) => r.lidera.nombre, ancho: 30 },
    { encabezado: "Método de verificación", valor: (r) => (r.metodoVerificacion ? METODO[r.metodoVerificacion] : ""), ancho: 22 },
    { encabezado: "Estado de implementación", valor: (r) => PISO[r.estadoImplementacion], ancho: 24 },
    { encabezado: "% Implem.", valor: (r) => r.pctPiso, ancho: 10 },
    { encabezado: "Resultado", valor: (r) => RESULTADO[r.resultado], ancho: 12 },
    { encabezado: "Evidencia observada en piso", valor: (r) => r.evidenciaObservada, ancho: 40 },
    { encabezado: "Verificador", valor: (r) => r.verificador?.nombre, ancho: 24 },
    { encabezado: "Fecha", valor: (r) => r.fechaVerificacion, ancho: 13 },
  ], filas);
}

export async function exportarPrelacion(_req: Request, res: Response) {
  const p = await servicio.prelacion();
  await enviarExcel(res, "Prelacion de Certificacion.xlsx", "Prelación", [
    { encabezado: "Orden", valor: (r) => r.orden, ancho: 7 },
    { encabezado: "Gerencia", valor: (r) => r.area, ancho: 36 },
    { encabezado: "Reporta a", valor: (r) => r.reportaA ?? "—", ancho: 10 },
    { encabezado: "Evidencias", valor: (r) => r.evidencias, ancho: 11 },
    { encabezado: "Críticas", valor: (r) => r.criticas, ancho: 9 },
    { encabezado: "A1 Avance documental", valor: (r) => r.criterios.A1, ancho: 12 },
    { encabezado: "A2 Ejecución en piso", valor: (r) => r.criterios.A2, ancho: 12 },
    { encabezado: "A3 Críticos conformes", valor: (r) => r.criterios.A3, ancho: 12 },
    { encabezado: "A4 Auditoría bimestral", valor: (r) => r.criterios.A4, ancho: 12 },
    { encabezado: "A5 Hallazgos abiertos", valor: (r) => r.criterios.A5, ancho: 12 },
    { encabezado: "A6 Cumpl. de fechas", valor: (r) => r.criterios.A6, ancho: 12 },
    { encabezado: "B1 Criticidad normativa", valor: (r) => r.criterios.B1, ancho: 12 },
    { encabezado: "B2 Rol habilitador", valor: (r) => r.criterios.B2, ancho: 12 },
    { encabezado: "B3 Holgura cronograma", valor: (r) => r.criterios.B3, ancho: 12 },
    { encabezado: "Preparación (A)", valor: (r) => r.preparacion, ancho: 12 },
    { encabezado: "Prioridad (B)", valor: (r) => r.prioridad, ancho: 12 },
    { encabezado: "Índice de prelación", valor: (r) => r.indice, ancho: 12 },
    { encabezado: "Estatus", valor: (r) => r.estatus, ancho: 22 },
    { encabezado: "Puertas cumplidas (de 6)", valor: (r) => r.puertasCumplidas, ancho: 12 },
    { encabezado: "Siguiente puerta por cerrar", valor: (r) => r.siguientePuerta, ancho: 40 },
    { encabezado: "Ola", valor: (r) => r.ola, ancho: 6 },
    { encabezado: "Fecha meta", valor: (r) => r.fechaMeta, ancho: 13 },
    { encabezado: "Cierre planificado", valor: (r) => r.fechaCierre, ancho: 13 },
    { encabezado: "Alerta de cronograma", valor: (r) => r.alerta, ancho: 18 },
    { encabezado: "Decisión registrada", valor: (r) => (r.decision ? DECISION[r.decision] : "Sin decisión"), ancho: 18 },
  ], p.filas);
}
