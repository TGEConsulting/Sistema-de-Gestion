import type { DecisionCertificacion, EstadoDocumentalEvidencia, EstadoImplementacionEvidencia, MetodoVerificacion, ResultadoVerificacion, SistemaGestion } from "@/types";

type Color = "gris" | "azul" | "verde" | "amarillo" | "rojo";

export const SISTEMAS: { valor: SistemaGestion; etiqueta: string }[] = [
  { valor: "INOCUIDAD", etiqueta: "Inocuidad" },
  { valor: "CALIDAD", etiqueta: "Calidad" },
  { valor: "AMBIENTE", etiqueta: "Ambiente" },
  { valor: "SST", etiqueta: "SST" },
  { valor: "CLIENTE", etiqueta: "Cliente" },
];
export const SISTEMA = Object.fromEntries(SISTEMAS.map((s) => [s.valor, s.etiqueta])) as Record<SistemaGestion, string>;

export const DOCUMENTAL: { valor: EstadoDocumentalEvidencia; etiqueta: string; pct: number; color: Color }[] = [
  { valor: "NO_INICIADO", etiqueta: "No iniciado", pct: 0, color: "gris" },
  { valor: "EN_ELABORACION", etiqueta: "En elaboración", pct: 40, color: "azul" },
  { valor: "EN_REVISION", etiqueta: "En revisión", pct: 75, color: "amarillo" },
  { valor: "APROBADO", etiqueta: "Aprobado y liberado", pct: 100, color: "verde" },
];
export const DOC = Object.fromEntries(DOCUMENTAL.map((e) => [e.valor, e])) as Record<EstadoDocumentalEvidencia, (typeof DOCUMENTAL)[number]>;

export const PISO: { valor: EstadoImplementacionEvidencia; etiqueta: string; pct: number; color: Color }[] = [
  { valor: "NO_IMPLEMENTADO", etiqueta: "No implementado", pct: 0, color: "gris" },
  { valor: "EN_IMPLEMENTACION", etiqueta: "En implementación", pct: 40, color: "azul" },
  { valor: "IMPLEMENTADO", etiqueta: "Implementado", pct: 80, color: "amarillo" },
  { valor: "VERIFICADO", etiqueta: "Implementado y verificado", pct: 100, color: "verde" },
];
export const IMPL = Object.fromEntries(PISO.map((e) => [e.valor, e])) as Record<EstadoImplementacionEvidencia, (typeof PISO)[number]>;

export const RESULTADOS: { valor: ResultadoVerificacion; etiqueta: string; color: Color }[] = [
  { valor: "PENDIENTE", etiqueta: "Pendiente", color: "gris" },
  { valor: "CONFORME", etiqueta: "Conforme", color: "verde" },
  { valor: "NC_MENOR", etiqueta: "NC Menor", color: "amarillo" },
  { valor: "NC_MAYOR", etiqueta: "NC Mayor", color: "rojo" },
  { valor: "NC_CRITICA", etiqueta: "NC Crítica", color: "rojo" },
  { valor: "NO_APLICA", etiqueta: "No aplica", color: "azul" },
];
export const RES = Object.fromEntries(RESULTADOS.map((e) => [e.valor, e])) as Record<ResultadoVerificacion, (typeof RESULTADOS)[number]>;

export const METODOS: { valor: MetodoVerificacion; etiqueta: string }[] = [
  { valor: "OBSERVACION_EN_PISO", etiqueta: "Observación en piso" },
  { valor: "ENTREVISTA", etiqueta: "Entrevista a personal" },
  { valor: "REVISION_DE_REGISTROS", etiqueta: "Revisión de registros" },
  { valor: "MUESTREO_Y_ANALISIS", etiqueta: "Muestreo y análisis" },
  { valor: "SIMULACRO", etiqueta: "Simulacro" },
];

export const DECISIONES: { valor: DecisionCertificacion; etiqueta: string; color: Color }[] = [
  { valor: "CERTIFICADA", etiqueta: "Certificada", color: "verde" },
  { valor: "CON_RESERVAS", etiqueta: "Con reservas", color: "amarillo" },
  { valor: "NO_CERTIFICADA", etiqueta: "No certificada", color: "rojo" },
];
export const DEC = Object.fromEntries(DECISIONES.map((e) => [e.valor, e])) as Record<DecisionCertificacion, (typeof DECISIONES)[number]>;

export const SEMAFORO_COLOR: Record<string, Color> = { VERDE: "verde", AMARILLO: "amarillo", ROJO: "rojo" };
export const ESTATUS_COLOR: Record<string, Color> = {
  "LISTA PARA CERTIFICAR": "verde",
  "EN CIERRE": "azul",
  "EN IMPLEMENTACIÓN": "amarillo",
  "EN ARRANQUE": "gris",
  "SIN INICIAR": "gris",
};

export const pct = (v: number | null | undefined, dec = 0) => (v == null ? "—" : `${(v * 100).toFixed(dec)} %`);
export const fecha = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("es-MX", { timeZone: "UTC" }) : "—");

/** Barra de avance compacta para tablas. */
export function barraClase(v: number) {
  return v >= 0.9 ? "bg-emerald-500" : v >= 0.6 ? "bg-amber-500" : v > 0 ? "bg-red-400" : "bg-slate-300";
}
