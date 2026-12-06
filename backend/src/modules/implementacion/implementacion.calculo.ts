/**
 * Motor de cálculo del módulo Implementación.
 *
 * Replica, con las mismas reglas y pesos, las hojas calculadas de la
 * "Herramienta de Implementación SGI 10 meses" (v4.1): Dashboard, Matriz de
 * Evaluación, Prelación de Certificación y Cortes Bimestrales. Son funciones
 * puras sobre datos ya cargados, para poder probarlas sin base de datos.
 */

export type EstadoDocumental = "NO_INICIADO" | "EN_ELABORACION" | "EN_REVISION" | "APROBADO";
export type EstadoImplementacion = "NO_IMPLEMENTADO" | "EN_IMPLEMENTACION" | "IMPLEMENTADO" | "VERIFICADO";
export type Resultado = "PENDIENTE" | "CONFORME" | "NC_MENOR" | "NC_MAYOR" | "NC_CRITICA" | "NO_APLICA";
export type Clasificacion = "NC_CRITICA" | "NC_MAYOR" | "NC_MENOR" | "OBSERVACION" | "OPORTUNIDAD_MEJORA";
export type Decision = "CERTIFICADA" | "CON_RESERVAS" | "NO_CERTIFICADA";

/** % de avance documental por estado (Checklist Documental, col. L). */
export const PCT_DOCUMENTAL: Record<EstadoDocumental, number> = { NO_INICIADO: 0, EN_ELABORACION: 0.4, EN_REVISION: 0.75, APROBADO: 1 };
/** % de implementación por estado (Verificación en Piso, col. H). */
export const PCT_PISO: Record<EstadoImplementacion, number> = { NO_IMPLEMENTADO: 0, EN_IMPLEMENTACION: 0.4, IMPLEMENTADO: 0.8, VERIFICADO: 1 };

export interface ParametrosPrelacion {
  pesoFirmaA: number;
  pesoParticipacionP: number;
  puntosNcCritica: number;
  puntosNcMayor: number;
  puntosNcMenor: number;
  puntosToleranciaNc: number;
  madurezEnCierre: number;
  madurezEnImplementacion: number;
  semaforoVerde: number;
  semaforoAmarillo: number;
  percentilCierre: number;
  puertas: { G1_documental: number; G2_piso: number; G3_criticos: number; G4_hallazgosGraves: number; G5_fechas: number; G6_auditoria: number };
  olas: Array<{ ola: number; posicionHasta: number; corteMeta: number; descripcion?: string }>;
  toleranciaAlertaDias: number;
  /** Sigla → sigla de la gerencia a la que reporta (null para el CEO). */
  reportaA: Record<string, string | null>;
  /** Orden de las gerencias en la Matriz de Evaluación (desempate). */
  ordenMatriz: string[];
  fechaEvaluacion?: string | null;
}

export interface AreaCalc { id: string; sigla: string; nombre: string }
export interface EvidenciaCalc {
  numero: number;
  lideraAreaId: string;
  autorizaAreaId: string | null;
  participa: string | null; // siglas separadas por coma
  critico: boolean;
  sistema: string;
  estadoDocumental: EstadoDocumental;
  estadoImplementacion: EstadoImplementacion;
  resultado: Resultado;
  /** Semana objetivo (= semana fin de la actividad del Plan Maestro). */
  semanaObjetivo: number | null;
}
export interface ActividadCalc { avance: number }
export interface NcCalc { areaId: string | null; clasificacion: Clasificacion | null; abierta: boolean }
export interface CorteCalc {
  numero: number;
  fecha: Date;
  hito?: string | null;
  resultados: Array<{ areaId: string; conformidad: number | null; decision: Decision | null }>;
}
export interface AjusteOlaCalc { areaId: string; ola: number | null }

export interface EntradaCalculo {
  fechaInicio: Date; // lunes de la semana 1
  semanas: number;
  pesoDocumental: number;
  parametros: ParametrosPrelacion;
  pesos: Record<string, number>; // A1..B3 → puntos
  areas: AreaCalc[];
  evidencias: EvidenciaCalc[];
  actividades: ActividadCalc[];
  noConformidades: NcCalc[];
  cortes: CorteCalc[];
  ajustesOla: AjusteOlaCalc[];
  hoy?: Date;
}

const DIA = 24 * 60 * 60 * 1000;
const prom = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const min = (xs: number[]) => (xs.length ? Math.min(...xs) : 0);
const max = (xs: number[]) => (xs.length ? Math.max(...xs) : 0);

/** Viernes de la semana n del plan (fecha objetivo del Checklist, col. N). */
export function fechaDeSemana(fechaInicio: Date, semana: number): Date {
  return new Date(fechaInicio.getTime() + ((semana - 1) * 7 + 4) * DIA);
}

/** Semana del proyecto a una fecha: "Sin iniciar", "Concluido" o el número. */
export function semanaActual(fechaInicio: Date, semanas: number, hoy: Date): number | "Sin iniciar" | "Concluido" {
  const inicio = Date.UTC(fechaInicio.getUTCFullYear(), fechaInicio.getUTCMonth(), fechaInicio.getUTCDate());
  const h = Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate());
  if (h < inicio) return "Sin iniciar";
  const fin = inicio + ((semanas - 1) * 7 + 6) * DIA;
  if (h > fin) return "Concluido";
  return Math.floor((h - inicio) / (7 * DIA)) + 1;
}

export function semaforo(avance: number, p: Pick<ParametrosPrelacion, "semaforoVerde" | "semaforoAmarillo">) {
  return avance >= p.semaforoVerde ? "VERDE" : avance >= p.semaforoAmarillo ? "AMARILLO" : "ROJO";
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export function calcularDashboard(e: EntradaCalculo) {
  const hoy = e.hoy ?? new Date();
  const doc = e.evidencias.map((x) => PCT_DOCUMENTAL[x.estadoDocumental]);
  const piso = e.evidencias.map((x) => PCT_PISO[x.estadoImplementacion]);
  const avanceDocumental = prom(doc);
  const ejecucionPiso = prom(piso);
  const avancePlan = prom(e.actividades.map((a) => a.avance / 100));
  const ponderado = avanceDocumental * e.pesoDocumental + ejecucionPiso * (1 - e.pesoDocumental);
  const hallazgosAbiertos = e.noConformidades.filter((n) => n.abierta).length;

  const porSistema = ["INOCUIDAD", "CALIDAD", "AMBIENTE", "SST", "CLIENTE"].map((s) => {
    const ev = e.evidencias.filter((x) => x.sistema === s);
    const aprobadas = ev.filter((x) => x.estadoDocumental === "APROBADO").length;
    const verificadas = ev.filter((x) => x.estadoImplementacion === "VERIFICADO").length;
    return { sistema: s, evidencias: ev.length, aprobadas, pctDocumental: ev.length ? aprobadas / ev.length : 0, pctPiso: ev.length ? verificadas / ev.length : 0 };
  });

  const porArea = e.areas
    .map((a) => {
      const ev = e.evidencias.filter((x) => x.lideraAreaId === a.id);
      const aprobadas = ev.filter((x) => x.estadoDocumental === "APROBADO").length;
      const verificadas = ev.filter((x) => x.estadoImplementacion === "VERIFICADO").length;
      const pctDocumental = ev.length ? aprobadas / ev.length : 0;
      const pctPiso = ev.length ? verificadas / ev.length : 0;
      const avance = pctDocumental * e.pesoDocumental + pctPiso * (1 - e.pesoDocumental);
      return { areaId: a.id, sigla: a.sigla, area: a.nombre, evidencias: ev.length, aprobadas, pctDocumental, verificadas, pctPiso, avance, semaforo: semaforo(avance, e.parametros) };
    })
    .filter((r) => r.evidencias > 0);

  const sem = semanaActual(e.fechaInicio, e.semanas, hoy);
  return {
    fechaCorte: hoy,
    avanceDocumental,
    ejecucionPiso,
    avancePlan,
    avanceGlobalPonderado: ponderado,
    hallazgosAbiertos,
    evidencias: e.evidencias.length,
    criticas: e.evidencias.filter((x) => x.critico).length,
    semanaActual: sem,
    semanasRestantes: typeof sem === "number" ? Math.max(0, e.semanas - sem) : sem === "Sin iniciar" ? e.semanas : 0,
    fechaInicio: e.fechaInicio,
    fechaFin: fechaDeSemana(e.fechaInicio, e.semanas),
    porSistema,
    porArea,
  };
}

// ---------------------------------------------------------------------------
// Matriz de evaluación y prelación
// ---------------------------------------------------------------------------

export interface FilaPrelacion {
  areaId: string;
  sigla: string;
  area: string;
  reportaA: string | null;
  evidencias: number;
  criticas: number;
  pctDocumental: number;
  pctPiso: number;
  criticasConformes: number;
  evidenciasConformes: number;
  evaluadasEnPiso: number;
  puntosNcAbiertas: number;
  ncGravesAbiertas: number;
  vencidas: number;
  vencidasLiberadas: number;
  ultimaAuditoria: number;
  semanaCierre: number;
  fechaCierre: Date | null;
  participaEnOtros: number;
  autorizaDeOtros: number;
  indiceHabilitador: number;
  criterios: { A1: number; A2: number; A3: number; A4: number; A5: number; A6: number; B1: number; B2: number; B3: number };
  preparacion: number;
  prioridad: number;
  indice: number;
  orden: number;
  ordenConEvidencias: number | null;
  puertas: { G1: boolean; G2: boolean; G3: boolean; G4: boolean; G5: boolean; G6: boolean };
  puertasCumplidas: number;
  elegible: boolean;
  madurez: number;
  estatus: "LISTA PARA CERTIFICAR" | "EN CIERRE" | "EN IMPLEMENTACIÓN" | "EN ARRANQUE" | "SIN INICIAR";
  ola: number;
  olaManual: number | null;
  corteMeta: number;
  fechaMeta: Date | null;
  brechaDias: number | null;
  alerta: string;
  decision: Decision | null;
  siguientePuerta: string;
}

export function calcularPrelacion(e: EntradaCalculo) {
  const p = e.parametros;
  const hoy = p.fechaEvaluacion ? new Date(p.fechaEvaluacion) : e.hoy ?? new Date();
  const porSigla = new Map(e.areas.map((a) => [a.sigla, a]));
  const siglaDe = new Map(e.areas.map((a) => [a.id, a.sigla]));
  const orden = p.ordenMatriz.filter((s) => porSigla.has(s));
  const idx = (sigla: string) => orden.indexOf(sigla) + 1; // 1..12 (B)
  const cortesOrdenados = [...e.cortes].sort((a, b) => a.numero - b.numero);
  const pesoA = Object.fromEntries(["A1", "A2", "A3", "A4", "A5", "A6"].map((k) => [k, e.pesos[k] ?? 0]));
  const pesoB = Object.fromEntries(["B1", "B2", "B3"].map((k) => [k, e.pesos[k] ?? 0]));
  const sumA = Object.values(pesoA).reduce((a, b) => a + b, 0);
  const sumB = Object.values(pesoB).reduce((a, b) => a + b, 0);
  const sumTotal = sumA + sumB;

  // --- Curva de entrega planificada por gerencia: semana en que vence el P90 de sus evidencias ---
  const semanaCierreDe = (areaId: string) => {
    const ev = e.evidencias.filter((x) => x.lideraAreaId === areaId);
    if (!ev.length) return 0;
    let semana = 1;
    for (let w = 1; w <= e.semanas; w++) {
      const acumulado = ev.filter((x) => x.semanaObjetivo != null && x.semanaObjetivo <= w).length / ev.length;
      if (acumulado < p.percentilCierre - 1e-9) semana = w + 1;
      else break;
    }
    return Math.min(semana, e.semanas);
  };

  const ncAbiertas = e.noConformidades.filter((n) => n.abierta);
  const puntosNc = (areaId: string) =>
    ncAbiertas.filter((n) => n.areaId === areaId).reduce((acc, n) => {
      if (n.clasificacion === "NC_CRITICA") return acc + p.puntosNcCritica;
      if (n.clasificacion === "NC_MAYOR") return acc + p.puntosNcMayor;
      if (n.clasificacion === "NC_MENOR") return acc + p.puntosNcMenor;
      return acc;
    }, 0);
  const ncGraves = (areaId: string) => ncAbiertas.filter((n) => n.areaId === areaId && (n.clasificacion === "NC_CRITICA" || n.clasificacion === "NC_MAYOR")).length;
  const ultimaAuditoriaDe = (areaId: string) => {
    let ultima = 0;
    for (const c of cortesOrdenados) {
      const r = c.resultados.find((x) => x.areaId === areaId);
      if (r && r.conformidad != null) ultima = r.conformidad;
    }
    return ultima;
  };
  const decisionDe = (areaId: string): Decision | null => {
    let d: Decision | null = null;
    for (const c of cortesOrdenados) {
      const r = c.resultados.find((x) => x.areaId === areaId);
      if (r && r.decision) d = r.decision;
    }
    return d;
  };

  // --- Paso 1: datos vivos de cada gerencia (sin agregación) ---
  type Base = ReturnType<typeof baseDe>;
  const baseDe = (a: AreaCalc) => {
    const ev = e.evidencias.filter((x) => x.lideraAreaId === a.id);
    const criticas = ev.filter((x) => x.critico);
    const pctDocumental = prom(ev.map((x) => PCT_DOCUMENTAL[x.estadoDocumental]));
    const pctPiso = prom(ev.map((x) => PCT_PISO[x.estadoImplementacion]));
    const criticasConformes = criticas.filter((x) => x.resultado === "CONFORME").length;
    const evidenciasConformes = ev.filter((x) => x.resultado === "CONFORME").length;
    const evaluadasEnPiso = ev.filter((x) => x.resultado !== "PENDIENTE").length;
    const vencidasLista = ev.filter((x) => x.semanaObjetivo != null && fechaDeSemana(e.fechaInicio, x.semanaObjetivo) < hoy);
    const vencidas = vencidasLista.length;
    const vencidasLiberadas = vencidasLista.filter((x) => x.estadoDocumental === "APROBADO").length;
    const participaEnOtros = e.evidencias.filter((x) => x.lideraAreaId !== a.id && (x.participa ?? "").split(",").map((s) => s.trim()).includes(a.sigla)).length;
    const autorizaDeOtros = e.evidencias.filter((x) => x.lideraAreaId !== a.id && x.autorizaAreaId === a.id).length;
    const indiceHabilitador = participaEnOtros * p.pesoParticipacionP + autorizaDeOtros * p.pesoFirmaA;
    const semanaCierre = semanaCierreDe(a.id);
    const ultimaAuditoria = ultimaAuditoriaDe(a.id);
    const ncPuntos = puntosNc(a.id);
    const A1 = pctDocumental;
    const A2 = pctPiso;
    const A3 = criticas.length > 0 ? criticasConformes / criticas.length : ev.length > 0 ? evidenciasConformes / ev.length : 0;
    const A4 = ultimaAuditoria;
    const A5 = evaluadasEnPiso + (ultimaAuditoria > 0 ? 1 : 0) === 0 ? 0 : Math.max(0, 1 - ncPuntos / p.puntosToleranciaNc);
    const A6 = vencidas === 0 ? (pctDocumental > 0 ? 1 : 0) : vencidasLiberadas / vencidas;
    return {
      area: a, evidencias: ev.length, criticas: criticas.length, pctDocumental, pctPiso, criticasConformes, evidenciasConformes, evaluadasEnPiso,
      puntosNcAbiertas: ncPuntos, ncGravesAbiertas: ncGraves(a.id), vencidas, vencidasLiberadas, ultimaAuditoria, semanaCierre,
      participaEnOtros, autorizaDeOtros, indiceHabilitador, A1, A2, A3, A4, A5, A6,
    };
  };
  const base = new Map<string, Base>(e.areas.map((a) => [a.sigla, baseDe(a)]));

  // --- Paso 2: gerencias agregadoras (QMS agrega FS, EHS y QC; regla de la Matriz de Evaluación) ---
  const hijosDe = (sigla: string) => orden.filter((s) => p.reportaA[s] === sigla && (base.get(s)?.evidencias ?? 0) > 0);
  // Se decide ANTES de agregar: una gerencia sin evidencias propias que tiene hijas con evidencias.
  const agregadoras = new Set(orden.filter((s) => (base.get(s)?.evidencias ?? 0) === 0 && hijosDe(s).length > 0));
  const esAgregadora = (sigla: string) => agregadoras.has(sigla);
  for (const s of orden) {
    if (!esAgregadora(s)) continue;
    const b = base.get(s)!;
    const hijos = hijosDe(s).map((h) => base.get(h)!);
    b.evidencias = hijos.reduce((x, h) => x + h.evidencias, 0);
    b.criticas = hijos.reduce((x, h) => x + h.criticas, 0);
    b.pctDocumental = min(hijos.map((h) => h.pctDocumental));
    b.pctPiso = min(hijos.map((h) => h.pctPiso));
    b.criticasConformes = hijos.reduce((x, h) => x + h.criticasConformes, 0);
    b.evidenciasConformes = hijos.reduce((x, h) => x + h.evidenciasConformes, 0);
    b.evaluadasEnPiso = hijos.reduce((x, h) => x + h.evaluadasEnPiso, 0);
    b.ncGravesAbiertas = b.ncGravesAbiertas + hijos.reduce((x, h) => x + h.ncGravesAbiertas, 0);
    b.vencidas = hijos.reduce((x, h) => x + h.vencidas, 0);
    b.vencidasLiberadas = hijos.reduce((x, h) => x + h.vencidasLiberadas, 0);
    b.semanaCierre = max(hijos.map((h) => h.semanaCierre));
    b.A1 = b.pctDocumental;
    b.A2 = b.pctPiso;
    b.A3 = min(hijos.map((h) => h.A3));
    b.A4 = min([b.ultimaAuditoria, ...hijos.map((h) => h.A4)]);
    b.A5 = Math.max(0, min(hijos.map((h) => h.A5)) - b.puntosNcAbiertas / p.puntosToleranciaNc);
    b.A6 = min(hijos.map((h) => h.A6));
  }

  // --- Paso 3: criterios B (normalizados contra el máximo de las gerencias no agregadoras) ---
  const noAgreg = orden.filter((s) => !esAgregadora(s));
  const maxCrit = max(noAgreg.map((s) => base.get(s)!.criticas));
  const maxHab = max(noAgreg.map((s) => base.get(s)!.indiceHabilitador));
  const cierres = noAgreg.map((s) => base.get(s)!.semanaCierre);
  const maxCierre = max(cierres);
  const minCierre = min(cierres);
  const B = new Map<string, { B1: number; B2: number; B3: number }>();
  for (const s of noAgreg) {
    const b = base.get(s)!;
    B.set(s, {
      B1: maxCrit === 0 ? 0 : b.criticas / maxCrit,
      B2: maxHab === 0 ? 0 : Math.min(1, b.indiceHabilitador / maxHab),
      B3: maxCierre === minCierre ? 1 : (maxCierre - b.semanaCierre) / (maxCierre - minCierre),
    });
  }
  for (const s of orden) {
    if (!esAgregadora(s)) continue;
    const hijos = hijosDe(s).map((h) => B.get(h)!);
    B.set(s, { B1: min(hijos.map((h) => h.B1)), B2: min(hijos.map((h) => h.B2)), B3: min(hijos.map((h) => h.B3)) });
  }

  // --- Paso 4: índices, orden y puertas ---
  const g = p.puertas;
  const filas: FilaPrelacion[] = orden.map((s) => {
    const b = base.get(s)!;
    const bb = B.get(s)!;
    const c = { A1: b.A1, A2: b.A2, A3: b.A3, A4: b.A4, A5: b.A5, A6: b.A6, ...bb };
    const sumaA = ["A1", "A2", "A3", "A4", "A5", "A6"].reduce((acc, k) => acc + c[k as keyof typeof c] * pesoA[k], 0);
    const sumaB = ["B1", "B2", "B3"].reduce((acc, k) => acc + c[k as keyof typeof c] * pesoB[k], 0);
    const preparacion = sumA ? sumaA / sumA : 0;
    const prioridad = sumB ? sumaB / sumB : 0;
    const indice = sumTotal ? (sumaA + sumaB) / sumTotal : 0;
    const agreg = esAgregadora(s);
    const hijos = agreg ? hijosDe(s).map((h) => base.get(h)!) : [];
    const puertas = {
      G1: b.pctDocumental >= g.G1_documental,
      G2: b.pctPiso >= g.G2_piso,
      G3: c.A3 >= g.G3_criticos,
      G4: agreg
        ? hijos.every((h) => h.ncGravesAbiertas <= g.G4_hallazgosGraves) && ncGraves(b.area.id) <= g.G4_hallazgosGraves
        : b.ncGravesAbiertas <= g.G4_hallazgosGraves,
      G5: c.A6 >= g.G5_fechas,
      G6: agreg ? b.ultimaAuditoria >= g.G6_auditoria && hijos.every((h) => h.ultimaAuditoria >= g.G6_auditoria) : b.ultimaAuditoria >= g.G6_auditoria,
    };
    const puertasCumplidas = Object.values(puertas).filter(Boolean).length;
    const elegible = puertasCumplidas === 6;
    const madurez = (b.pctDocumental + b.pctPiso) / 2;
    const estatus = elegible ? "LISTA PARA CERTIFICAR" : madurez >= p.madurezEnCierre ? "EN CIERRE" : madurez >= p.madurezEnImplementacion ? "EN IMPLEMENTACIÓN" : madurez > 0 ? "EN ARRANQUE" : "SIN INICIAR";
    const siguientePuerta = elegible
      ? "Ninguna: cumple las seis puertas"
      : !puertas.G1 ? `G1 · Documental ${Math.round(b.pctDocumental * 100)} % (mín. ${Math.round(g.G1_documental * 100)} %)`
      : !puertas.G2 ? `G2 · En piso ${Math.round(b.pctPiso * 100)} % (mín. ${Math.round(g.G2_piso * 100)} %)`
      : !puertas.G3 ? `G3 · Críticos conformes ${Math.round(c.A3 * 100)} % (mín. ${Math.round(g.G3_criticos * 100)} %)`
      : !puertas.G4 ? `G4 · ${b.ncGravesAbiertas} NC Crít./Mayor abiertas (máx. ${g.G4_hallazgosGraves})`
      : !puertas.G5 ? `G5 · Fechas ${Math.round(c.A6 * 100)} % (mín. ${Math.round(g.G5_fechas * 100)} %)`
      : `G6 · Auditoría bimestral ${Math.round(b.ultimaAuditoria * 100)} % (mín. ${Math.round(g.G6_auditoria * 100)} %)`;
    const olaManual = e.ajustesOla.find((x) => x.areaId === b.area.id)?.ola ?? null;
    return {
      areaId: b.area.id, sigla: s, area: b.area.nombre, reportaA: p.reportaA[s] ?? null,
      evidencias: b.evidencias, criticas: b.criticas, pctDocumental: b.pctDocumental, pctPiso: b.pctPiso,
      criticasConformes: b.criticasConformes, evidenciasConformes: b.evidenciasConformes, evaluadasEnPiso: b.evaluadasEnPiso,
      puntosNcAbiertas: b.puntosNcAbiertas, ncGravesAbiertas: b.ncGravesAbiertas, vencidas: b.vencidas, vencidasLiberadas: b.vencidasLiberadas,
      ultimaAuditoria: b.ultimaAuditoria, semanaCierre: b.semanaCierre, fechaCierre: b.semanaCierre ? fechaDeSemana(e.fechaInicio, b.semanaCierre) : null,
      participaEnOtros: b.participaEnOtros, autorizaDeOtros: b.autorizaDeOtros, indiceHabilitador: b.indiceHabilitador,
      criterios: c, preparacion, prioridad, indice,
      orden: 0, ordenConEvidencias: null, puertas, puertasCumplidas, elegible, madurez, estatus,
      ola: 0, olaManual, corteMeta: 0, fechaMeta: null, brechaDias: null, alerta: "", decision: decisionDe(b.area.id), siguientePuerta,
    };
  });

  // Orden con desempate (IP + B1·1e-6 + posición en la matriz·1e-9; las agregadoras no reciben desempate por posición)
  const claves = new Map(filas.map((f) => [f.sigla, f.indice + f.criterios.B1 * 1e-6 + (esAgregadora(f.sigla) ? 0 : (orden.length + 1 - idx(f.sigla)) * 1e-9)]));
  const ordenadas = [...filas].sort((a, b) => claves.get(b.sigla)! - claves.get(a.sigla)!);
  ordenadas.forEach((f, i) => (f.orden = i + 1));
  const rangoAgreg = ordenadas.filter((f) => esAgregadora(f.sigla)).map((f) => f.orden);
  for (const f of filas) {
    f.ordenConEvidencias = esAgregadora(f.sigla) ? null : f.orden - rangoAgreg.filter((r) => f.orden > r).length;
  }
  // Olas, corte meta, fecha meta, brecha y alerta
  const olaPorPosicion = (pos: number) => {
    const olas = [...p.olas].sort((a, b) => a.ola - b.ola);
    for (const o of olas) if (pos <= o.posicionHasta) return o.ola;
    return olas[olas.length - 1]?.ola ?? 3;
  };
  for (const f of filas) {
    if (!esAgregadora(f.sigla)) f.ola = f.olaManual && f.olaManual >= 1 && f.olaManual <= 3 ? f.olaManual : olaPorPosicion(f.ordenConEvidencias ?? 99);
  }
  for (const f of filas) {
    if (esAgregadora(f.sigla)) f.ola = f.olaManual && f.olaManual >= 1 && f.olaManual <= 3 ? f.olaManual : max(hijosDe(f.sigla).map((h) => filas.find((x) => x.sigla === h)!.ola));
  }
  for (const f of filas) {
    const ola = p.olas.find((o) => o.ola === f.ola);
    f.corteMeta = ola?.corteMeta ?? 0;
    const corte = cortesOrdenados.find((c) => c.numero === f.corteMeta);
    f.fechaMeta = corte?.fecha ?? null;
    f.brechaDias = f.fechaCierre && f.fechaMeta ? Math.round((f.fechaCierre.getTime() - f.fechaMeta.getTime()) / DIA) : null;
    f.alerta = f.brechaDias == null ? "" : f.brechaDias > p.toleranciaAlertaDias ? `ADELANTAR ${f.brechaDias} d` : "En plazo";
  }

  const primera = ordenadas[0];
  const elegibles = filas.filter((f) => f.elegible);
  const primeraElegible = elegibles.length ? [...elegibles].sort((a, b) => a.orden - b.orden)[0] : null;
  const proximoCorte = cortesOrdenados.find((c) => c.fecha > hoy) ?? null;
  return {
    fechaEvaluacion: hoy,
    resumen: {
      primera: primera ? { area: primera.area, sigla: primera.sigla, indice: primera.indice } : null,
      listasParaCertificar: elegibles.length,
      totalGerencias: filas.length,
      primeraElegible: primeraElegible ? primeraElegible.area : null,
      alertasCronograma: filas.filter((f) => f.alerta.startsWith("ADELANTAR")).length,
      proximoCorte: proximoCorte ? { numero: proximoCorte.numero, fecha: proximoCorte.fecha } : null,
    },
    filas: ordenadas,
    pesos: { ...pesoA, ...pesoB },
  };
}

// ---------------------------------------------------------------------------
// Cortes bimestrales
// ---------------------------------------------------------------------------

export function estadoCorte(cortes: CorteCalc[], corte: CorteCalc, hoy: Date): "Realizado" | "Próximo" | "Programado" {
  if (corte.fecha <= hoy) return "Realizado";
  const hayAnteriorFuturo = cortes.some((c) => c.fecha > hoy && c.fecha < corte.fecha);
  return hayAnteriorFuturo ? "Programado" : "Próximo";
}
