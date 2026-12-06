import { useEffect, useState } from "react";
import { apiClient } from "@/api/client";
import { Badge } from "@/components/common/Badge";
import { StatCard } from "@/components/common/StatCard";
import type { DashboardImplementacion, RequisitoCritico } from "@/types";
import { Barra } from "./Barra";
import { fecha, pct, SEMAFORO_COLOR, SISTEMA } from "./comun";

export function TableroTab() {
  const [d, setD] = useState<DashboardImplementacion | null>(null);
  const [criticos, setCriticos] = useState<RequisitoCritico[]>([]);

  useEffect(() => {
    apiClient.get<DashboardImplementacion>("/implementacion/dashboard").then((r) => setD(r.data));
    apiClient.get<RequisitoCritico[]>("/implementacion/criticos").then((r) => setCriticos(r.data)).catch(() => setCriticos([]));
  }, []);

  if (!d) return <p className="text-sm text-slate-400">Calculando avance...</p>;

  const semana = typeof d.semanaActual === "number" ? `Semana ${d.semanaActual} de ${d.semanasRestantes === 0 ? d.semanaActual : Number(d.semanaActual) + Number(d.semanasRestantes)}` : d.semanaActual;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard titulo="Avance documental" valor={pct(d.avanceDocumental)} subtitulo={`${d.evidencias} evidencias · ${d.criticas} críticas`} />
        <StatCard titulo="Ejecución en piso" valor={pct(d.ejecucionPiso)} color={d.ejecucionPiso >= 0.9 ? "verde" : d.ejecucionPiso >= 0.6 ? "amarillo" : "rojo"} />
        <StatCard titulo="Avance del plan (Gantt)" valor={pct(d.avancePlan)} subtitulo="promedio de las 50 actividades" />
        <StatCard titulo="Avance global ponderado" valor={pct(d.avanceGlobalPonderado)} subtitulo="documental 40 % · piso 60 %" color="verde" />
        <StatCard titulo="Hallazgos abiertos" valor={d.hallazgosAbiertos} color={d.hallazgosAbiertos > 0 ? "rojo" : "verde"} subtitulo={`${semana} · plan ${fecha(d.fechaInicio)} – ${fecha(d.fechaFin)}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="rounded-lg border border-slate-200 bg-white lg:col-span-2">
          <div className="border-b border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Avance por sistema de gestión</div>
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-3 py-2 text-left">Sistema</th><th className="px-3 py-2 text-right">Evidencias</th><th className="px-3 py-2 text-right">Aprobadas</th><th className="px-3 py-2 text-left">% Documental</th><th className="px-3 py-2 text-left">% En piso</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {d.porSistema.map((s) => (
                <tr key={s.sistema}>
                  <td className="px-3 py-2 font-medium text-slate-700">{SISTEMA[s.sistema]}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{s.evidencias}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{s.aprobadas}</td>
                  <td className="px-3 py-2"><Barra valor={s.pctDocumental} ancho="w-16" /></td>
                  <td className="px-3 py-2"><Barra valor={s.pctPiso} ancho="w-16" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white lg:col-span-3">
          <div className="border-b border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Avance por gerencia responsable <span className="ml-2 text-xs font-normal text-slate-400">semáforo: verde ≥ 90 % · amarillo 60–89 % · rojo &lt; 60 %</span></div>
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-3 py-2 text-left">Gerencia</th><th className="px-3 py-2 text-right">Evid.</th><th className="px-3 py-2 text-left">Documental</th><th className="px-3 py-2 text-left">En piso</th><th className="px-3 py-2 text-left">Avance</th><th className="px-3 py-2 text-left">Semáforo</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {d.porArea.map((a) => (
                <tr key={a.areaId}>
                  <td className="px-3 py-2 text-slate-700"><span className="font-medium">{a.sigla}</span> <span className="text-xs text-slate-400">{a.area.replace(/\s*\([^)]*\)\s*$/, "")}</span></td>
                  <td className="px-3 py-2 text-right tabular-nums">{a.evidencias}</td>
                  <td className="px-3 py-2"><Barra valor={a.pctDocumental} ancho="w-16" /></td>
                  <td className="px-3 py-2"><Barra valor={a.pctPiso} ancho="w-16" /></td>
                  <td className="px-3 py-2 tabular-nums">{pct(a.avance)}</td>
                  <td className="px-3 py-2"><Badge color={SEMAFORO_COLOR[a.semaforo]}>{a.semaforo}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Requisitos críticos que deben estar conformes antes de la auditoría de certificación <span className="ml-2 text-xs font-normal text-slate-400">KO (IFS) · FUNDAMENTAL (BRCGS) · NC Crítica (Tiendas 3B)</span></div>
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-3 py-2 text-left">Cláusula</th><th className="px-3 py-2 text-left">Requisito</th><th className="px-3 py-2 text-left">Gerencias</th><th className="px-3 py-2 text-right">Evid. críticas</th><th className="px-3 py-2 text-right">Conformes</th><th className="px-3 py-2 text-left">Estado</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {criticos.map((c) => (
              <tr key={c.clausula}>
                <td className="px-3 py-2 font-medium tabular-nums text-slate-700">{c.clausula}</td>
                <td className="px-3 py-2 text-slate-700">{c.titulo}</td>
                <td className="px-3 py-2 text-xs text-slate-500">{c.gerencias.map((g) => g.match(/\(([^)]+)\)/)?.[1] ?? g).join(", ")}</td>
                <td className="px-3 py-2 text-right tabular-nums">{c.evidencias}</td>
                <td className="px-3 py-2 text-right tabular-nums">{c.conformes}</td>
                <td className="px-3 py-2"><Badge color={c.estado === "CONFORME" ? "verde" : c.estado === "NO CONFORME" ? "rojo" : "gris"}>{c.estado}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
