import { useEffect, useState } from "react";
import { apiClient } from "@/api/client";
import { Badge } from "@/components/common/Badge";
import { inputClass } from "@/components/common/FormField";
import type { CorteBimestral, DecisionCertificacion, RefNombre } from "@/types";
import { DEC, DECISIONES, fecha, pct } from "./comun";

type Fila = { areaId: string; nombre: string; conformidad: string; decision: DecisionCertificacion | ""; observaciones: string };

export function CortesTab({ puedeAprobar }: { puedeAprobar: boolean }) {
  const [cortes, setCortes] = useState<CorteBimestral[]>([]);
  const [areas, setAreas] = useState<RefNombre[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [filas, setFilas] = useState<Fila[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  function cargar() {
    apiClient.get<CorteBimestral[]>("/implementacion/cortes").then((r) => {
      setCortes(r.data);
      if (!sel) setSel(r.data.find((c) => c.estado === "Próximo")?.id ?? r.data[0]?.id ?? null);
    });
  }
  useEffect(() => {
    apiClient.get<RefNombre[]>("/areas").then((r) => setAreas(r.data)).catch(() => setAreas([]));
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const corte = cortes.find((c) => c.id === sel) ?? null;
  useEffect(() => {
    if (!corte) return;
    setFilas(
      areas.map((a) => {
        const r = corte.resultados.find((x) => x.areaId === a.id);
        return { areaId: a.id, nombre: a.nombre, conformidad: r?.conformidad != null ? String(Math.round(r.conformidad * 100)) : "", decision: r?.decision ?? "", observaciones: r?.observaciones ?? "" };
      })
    );
  }, [corte, areas]);

  async function guardar() {
    if (!corte) return;
    setMsg(null);
    const resultados = filas
      .filter((f) => f.conformidad !== "" || f.decision !== "" || f.observaciones !== "")
      .map((f) => ({ areaId: f.areaId, conformidad: f.conformidad === "" ? null : Number(f.conformidad) / 100, decision: f.decision || null, observaciones: f.observaciones || null }));
    if (!resultados.length) { setMsg("No hay nada que guardar."); return; }
    try {
      await apiClient.put(`/implementacion/cortes/${corte.id}`, { resultados });
      setMsg("Corte guardado. La prelación ya refleja estos resultados.");
      cargar();
    } catch {
      setMsg("No se pudo guardar el corte.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-5">
        {cortes.map((c) => (
          <button key={c.id} onClick={() => setSel(c.id)} className={`rounded-lg border p-3 text-left ${sel === c.id ? "border-brand-500 bg-brand-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
            <div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-800">Corte {c.numero}</span><Badge color={c.estado === "Realizado" ? "verde" : c.estado === "Próximo" ? "amarillo" : "gris"}>{c.estado}</Badge></div>
            <p className="text-xs text-slate-500">{fecha(c.fecha)} · semana {c.semana}</p>
            <p className="mt-1 text-xs text-slate-600">{c.hito}</p>
            <p className="mt-1 text-xs text-slate-400">{c.auditadas ? `${c.auditadas} de ${areas.length} auditadas` : "Sin capturar"}</p>
          </button>
        ))}
      </div>

      {corte && (
        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2">
            <div>
              <p className="text-sm font-semibold text-slate-700">Corte {corte.numero} · {fecha(corte.fecha)} — resultado de la auditoría bimestral y decisión del comité (CEO, IMS, QMS)</p>
              <p className="text-xs text-slate-400">% de conformidad por gerencia (alimenta el criterio A4 y la puerta G6 de la prelación) y decisión de certificación cuando aplique.</p>
            </div>
            {puedeAprobar && <button onClick={guardar} className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700">Guardar corte</button>}
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-3 py-2 text-left">Gerencia</th><th className="px-3 py-2 text-left">% conformidad</th><th className="px-3 py-2 text-left">Decisión de certificación</th><th className="px-3 py-2 text-left">Observaciones / acta</th><th className="px-3 py-2 text-left">Histórico</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {filas.map((f, i) => (
                <tr key={f.areaId}>
                  <td className="px-3 py-2 text-slate-700">{f.nombre}</td>
                  <td className="px-3 py-2"><input type="number" min={0} max={100} disabled={!puedeAprobar} className={`${inputClass} w-24`} value={f.conformidad} onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, conformidad: e.target.value } : x)))} /></td>
                  <td className="px-3 py-2">
                    <select disabled={!puedeAprobar} className={`${inputClass} w-44`} value={f.decision} onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, decision: e.target.value as DecisionCertificacion | "" } : x)))}>
                      <option value="">Sin decisión</option>
                      {DECISIONES.map((d) => <option key={d.valor} value={d.valor}>{d.etiqueta}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2"><input disabled={!puedeAprobar} className={inputClass} value={f.observaciones} onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, observaciones: e.target.value } : x)))} /></td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-500">
                    {cortes.map((c) => { const r = c.resultados.find((x) => x.areaId === f.areaId); return r?.conformidad != null ? <span key={c.id} className="mr-2">C{c.numero}: {pct(r.conformidad)}{r.decision && <Badge color={DEC[r.decision].color}>{DEC[r.decision].etiqueta}</Badge>}</span> : null; })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {msg && <p className="px-4 py-2 text-sm text-slate-600">{msg}</p>}
        </div>
      )}
    </div>
  );
}
