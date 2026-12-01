/**
 * El motor de cálculo del módulo Implementación debe reproducir, con los datos
 * de La Quinta, las cifras de la "Herramienta de Implementación SGI 10 meses
 * v4.1" recalculada (Matriz de Evaluación al 30/11/2026, todas las evidencias
 * "En revisión" y sin verificación en piso ni hallazgos).
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { calcularDashboard, calcularPrelacion, estadoCorte, fechaDeSemana, semanaActual, type EntradaCalculo } from "@/modules/implementacion/implementacion.calculo";

const DATA = path.join(__dirname, "..", "prisma", "data", "la-quinta");
const leer = <T>(f: string): T => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf-8")) as T;
const esperado = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures-matriz-v41.json"), "utf-8")) as Record<string, Record<string, number | string>>;

const SIGLA_APP: Record<string, string> = { "S&D": "SD", "R&D": "RD", Mfg: "MFG" };
const sig = (s: string) => SIGLA_APP[s] ?? s;
const siglaDeNombre = (n: string) => sig(n.match(/\(([^)]+)\)\s*$/)?.[1] ?? n);
const HOY = new Date("2026-11-30T12:00:00Z");

function entrada(): EntradaCalculo {
  const areas = leer<Array<{ sigla: string; nombre: string }>>("areas.json").map((a) => ({ id: `id-${a.sigla}`, sigla: a.sigla, nombre: a.nombre }));
  const plan = leer<{ actividades: Array<{ id: number; fin: number; avance: number }> }>("plan_maestro.json");
  const semFin = new Map(plan.actividades.map((a) => [a.id, a.fin]));
  const ev = leer<Array<{ numero: number; lidera: string; autoriza: string; participa: string | null; critico: boolean; sistema: string; actividad: number | null; documentoCodigo: string | null }>>("evidencias.json");
  const param = leer<EntradaCalculo["parametros"]>("parametros_implementacion.json");
  const criterios = leer<Array<{ codigo: string; peso: number }>>("criterios_prelacion.json");
  const cortes = leer<Array<{ numero: number; fecha: string }>>("cortes.json");
  return {
    fechaInicio: new Date("2026-12-28T00:00:00Z"),
    semanas: 44,
    pesoDocumental: 0.4,
    parametros: param,
    pesos: Object.fromEntries(criterios.map((c) => [c.codigo, c.peso])),
    areas,
    evidencias: ev.map((e) => ({
      numero: e.numero,
      lideraAreaId: `id-${siglaDeNombre(e.lidera)}`,
      autorizaAreaId: `id-${sig(e.autoriza)}`,
      participa: e.participa ? e.participa.split(",").map((x) => sig(x.trim())).join(", ") : null,
      critico: e.critico,
      sistema: e.sistema,
      estadoDocumental: e.documentoCodigo ? "EN_REVISION" : "NO_INICIADO",
      estadoImplementacion: "NO_IMPLEMENTADO",
      resultado: "PENDIENTE",
      semanaObjetivo: e.actividad ? semFin.get(e.actividad) ?? null : null,
    })),
    actividades: plan.actividades.map((a) => ({ avance: a.avance })),
    noConformidades: [],
    cortes: cortes.map((c) => ({ numero: c.numero, fecha: new Date(`${c.fecha}T00:00:00Z`), resultados: [] })),
    ajustesOla: [],
    hoy: HOY,
  };
}

const TOOL_SIGLA: Record<string, string> = { SD: "S&D", RD: "R&D", MFG: "Mfg" };

describe("fechas del plan", () => {
  it("la semana n cierra el viernes correspondiente", () => {
    expect(fechaDeSemana(new Date("2026-12-28T00:00:00Z"), 1).toISOString().slice(0, 10)).toBe("2027-01-01");
    expect(fechaDeSemana(new Date("2026-12-28T00:00:00Z"), 44).toISOString().slice(0, 10)).toBe("2027-10-29");
  });
  it("semana actual: sin iniciar antes del arranque, número durante, concluido después", () => {
    expect(semanaActual(new Date("2026-12-28T00:00:00Z"), 44, HOY)).toBe("Sin iniciar");
    expect(semanaActual(new Date("2026-12-28T00:00:00Z"), 44, new Date("2027-02-26T00:00:00Z"))).toBe(9);
    expect(semanaActual(new Date("2026-12-28T00:00:00Z"), 44, new Date("2027-11-15T00:00:00Z"))).toBe("Concluido");
  });
  it("estado de los cortes: realizado / próximo / programado", () => {
    const cortes = entrada().cortes;
    expect(estadoCorte(cortes, cortes[0], HOY)).toBe("Próximo");
    expect(estadoCorte(cortes, cortes[1], HOY)).toBe("Programado");
    expect(estadoCorte(cortes, cortes[0], new Date("2027-03-01T00:00:00Z"))).toBe("Realizado");
  });
});

describe("dashboard (hoja Dashboard de la herramienta)", () => {
  const d = calcularDashboard(entrada());
  it("avance documental 75 %, piso 0 %, ponderado 30 %", () => {
    expect(d.avanceDocumental).toBeCloseTo(0.75, 9);
    expect(d.ejecucionPiso).toBe(0);
    expect(d.avanceGlobalPonderado).toBeCloseTo(0.3, 9);
    expect(d.avancePlan).toBe(0);
  });
  it("239 evidencias repartidas por sistema como en la herramienta", () => {
    const porSistema = Object.fromEntries(d.porSistema.map((s) => [s.sistema, s.evidencias]));
    expect(porSistema).toEqual({ INOCUIDAD: 156, CALIDAD: 28, AMBIENTE: 19, SST: 29, CLIENTE: 7 });
    expect(d.evidencias).toBe(239);
    expect(d.criticas).toBe(76);
  });
  it("11 gerencias con evidencias, todas en ROJO mientras no haya aprobadas", () => {
    expect(d.porArea).toHaveLength(11);
    expect(d.porArea.every((a) => a.semaforo === "ROJO")).toBe(true);
    expect(d.porArea.find((a) => a.sigla === "QC")?.evidencias).toBe(40);
  });
});

describe("prelación (hojas Matriz de Evaluación y Prelación Certificación)", () => {
  const p = calcularPrelacion(entrada());
  const fila = (sigla: string) => p.filas.find((f) => f.sigla === sigla)!;

  it("evidencias y críticas por gerencia, QMS agrega FS + EHS + QC", () => {
    for (const [tool, esp] of Object.entries(esperado)) {
      const f = fila(sig(tool));
      expect(f.evidencias, tool).toBe(esp.F);
      expect(f.criticas, tool).toBe(esp.G);
    }
  });

  it("índice de prelación igual al de la herramienta (±1e-6) para las 12 gerencias", () => {
    for (const [tool, esp] of Object.entries(esperado)) {
      expect(fila(sig(tool)).indice, tool).toBeCloseTo(esp.AH as number, 6);
      expect(fila(sig(tool)).preparacion, tool).toBeCloseTo(esp.AF as number, 6);
      expect(fila(sig(tool)).prioridad, tool).toBeCloseTo(esp.AG as number, 6);
    }
  });

  it("orden recomendado: FS, QC, EHS, IMS, PFM, QMS, Mfg, R&D, CEO, SCM, HR, S&D", () => {
    expect(p.filas.map((f) => TOOL_SIGLA[f.sigla] ?? f.sigla)).toEqual(["FS", "QC", "EHS", "IMS", "PFM", "QMS", "Mfg", "R&D", "CEO", "SCM", "HR", "S&D"]);
    for (const [tool, esp] of Object.entries(esperado)) {
      expect(fila(sig(tool)).orden, tool).toBe(esp.AJ);
      expect(fila(sig(tool)).ordenConEvidencias, tool).toBe(esp.AK === "—" ? null : esp.AK);
    }
  });

  it("semana de cierre (P90), olas, fechas meta y alertas de cronograma", () => {
    for (const [tool, esp] of Object.entries(esperado)) {
      const f = fila(sig(tool));
      expect(f.semanaCierre, tool).toBe(esp.R);
      expect(f.fechaCierre?.toISOString().slice(0, 10), tool).toBe(esp.S);
      expect(f.ola, tool).toBe(esp.AV);
      expect(f.fechaMeta?.toISOString().slice(0, 10), tool).toBe(esp.AX);
      expect(f.alerta, tool).toBe(esp.AZ);
      expect(f.estatus, tool).toBe(esp.AU);
    }
  });

  it("resumen: FS primero, ninguna lista, 6 alertas, próximo corte 26/02/2027", () => {
    expect(p.resumen.primera?.sigla).toBe("FS");
    expect(p.resumen.primera?.indice).toBeCloseTo(0.427798746617291, 9);
    expect(p.resumen.listasParaCertificar).toBe(0);
    expect(p.resumen.alertasCronograma).toBe(6);
    expect(p.resumen.proximoCorte?.fecha.toISOString().slice(0, 10)).toBe("2027-02-26");
    expect(fila("FS").siguientePuerta).toBe("G1 · Documental 75 % (mín. 95 %)");
  });

  it("una gerencia con todo aprobado, verificado y auditada queda LISTA PARA CERTIFICAR", () => {
    const e = entrada();
    const fs = e.areas.find((a) => a.sigla === "FS")!;
    for (const ev of e.evidencias) {
      if (ev.lideraAreaId === fs.id) {
        ev.estadoDocumental = "APROBADO";
        ev.estadoImplementacion = "VERIFICADO";
        ev.resultado = "CONFORME";
      }
    }
    e.cortes[0].resultados.push({ areaId: fs.id, conformidad: 0.9, decision: null });
    const r = calcularPrelacion(e);
    const f = r.filas.find((x) => x.sigla === "FS")!;
    expect(f.elegible).toBe(true);
    expect(f.estatus).toBe("LISTA PARA CERTIFICAR");
    expect(f.orden).toBe(1);
    expect(r.resumen.listasParaCertificar).toBe(1);
    expect(r.resumen.primeraElegible).toBe(fs.nombre);
    // QMS hereda el mínimo de sus hijas: sigue sin ser elegible
    expect(r.filas.find((x) => x.sigla === "QMS")!.elegible).toBe(false);
  });

  it("una NC mayor abierta cierra la puerta G4 y resta puntos en A5", () => {
    const e = entrada();
    const qc = e.areas.find((a) => a.sigla === "QC")!;
    for (const ev of e.evidencias) if (ev.lideraAreaId === qc.id) ev.resultado = "CONFORME";
    e.noConformidades.push({ areaId: qc.id, clasificacion: "NC_MAYOR", abierta: true });
    const f = calcularPrelacion(e).filas.find((x) => x.sigla === "QC")!;
    expect(f.puertas.G4).toBe(false);
    expect(f.ncGravesAbiertas).toBe(1);
    expect(f.criterios.A5).toBeCloseTo(1 - 3 / 10, 9);
    // y el ajuste manual de ola se respeta
    e.ajustesOla.push({ areaId: qc.id, ola: 3 });
    expect(calcularPrelacion(e).filas.find((x) => x.sigla === "QC")!.ola).toBe(3);
  });
});

describe("siglaDeNombre", () => {
  it("normaliza Mfg, S&D y R&D a las siglas de la Norma", async () => {
    const { siglaDeNombre } = await import("@/modules/implementacion/implementacion.service");
    expect(siglaDeNombre("Manufacturing (Mfg)")).toBe("MFG");
    expect(siglaDeNombre("Sales and Distribution (S&D)")).toBe("SD");
    expect(siglaDeNombre("Quality Management System (QMS)")).toBe("QMS");
  });
});
