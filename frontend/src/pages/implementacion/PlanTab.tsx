import { useEffect, useMemo, useState } from "react";
import { apiClient } from "@/api/client";
import { Modal } from "@/components/common/Modal";
import { FormField, inputClass } from "@/components/common/FormField";
import type { ActividadPlanMaestro, ProyectoImplementacion } from "@/types";
import { fecha } from "./comun";

const FASE_COLOR: Record<string, string> = {
  F0: "bg-slate-400", F1: "bg-sky-500", F2: "bg-emerald-500", F3: "bg-amber-500",
  F4: "bg-violet-500", F5: "bg-orange-500", F6: "bg-rose-500", F7: "bg-slate-800",
};

function EditarActividad({ a, onCerrar, onGuardado }: { a: ActividadPlanMaestro; onCerrar: () => void; onGuardado: () => void }) {
  const [form, setForm] = useState({ avance: a.avance, semanaInicio: a.semanaInicio, semanaFin: a.semanaFin, observaciones: a.observaciones ?? "" });
  const [error, setError] = useState<string | null>(null);
  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiClient.put(`/implementacion/plan/${a.id}`, { ...form, observaciones: form.observaciones || null });
      onGuardado();
    } catch {
      setError("No se pudo guardar la actividad.");
    }
  }
  return (
    <form onSubmit={guardar} className="space-y-3">
      <p className="text-sm text-slate-600"><span className="font-medium">{a.numero} · {a.fase.codigo}</span> {a.nombre}</p>
      <p className="text-xs text-slate-400">Lidera {a.lidera.nombre} · Participa {a.participa ?? "—"} · Autoriza {a.autoriza?.nombre ?? "—"}</p>
      <div className="grid grid-cols-3 gap-3">
        <FormField label="% Avance"><input type="number" min={0} max={100} className={inputClass} value={form.avance} onChange={(e) => setForm({ ...form, avance: Number(e.target.value) })} /></FormField>
        <FormField label="Sem. inicio"><input type="number" min={1} className={inputClass} value={form.semanaInicio} onChange={(e) => setForm({ ...form, semanaInicio: Number(e.target.value) })} /></FormField>
        <FormField label="Sem. fin"><input type="number" min={1} className={inputClass} value={form.semanaFin} onChange={(e) => setForm({ ...form, semanaFin: Number(e.target.value) })} /></FormField>
      </div>
      <FormField label="Observaciones"><textarea className={inputClass} value={form.observaciones} onChange={(e) => setForm({ ...form, observaciones: e.target.value })} /></FormField>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2"><button type="button" onClick={onCerrar} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600">Cancelar</button><button type="submit" className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700">Guardar</button></div>
    </form>
  );
}

export function PlanTab({ proyecto, puedeEditar }: { proyecto: ProyectoImplementacion; puedeEditar: boolean }) {
  const [actividades, setActividades] = useState<ActividadPlanMaestro[]>([]);
  const [fase, setFase] = useState("");
  const [editando, setEditando] = useState<ActividadPlanMaestro | null>(null);

  function cargar() {
    apiClient.get<ActividadPlanMaestro[]>("/implementacion/plan").then((r) => setActividades(r.data));
  }
  useEffect(cargar, []);

  const semanas = useMemo(() => Array.from({ length: proyecto.semanas }, (_, i) => i + 1), [proyecto.semanas]);
  const lunes = (s: number) => { const d = new Date(proyecto.fechaInicio); d.setUTCDate(d.getUTCDate() + (s - 1) * 7); return d; };
  const meses = useMemo(() => {
    const out: { etiqueta: string; desde: number; hasta: number }[] = [];
    for (const s of semanas) {
      const d = lunes(s); const et = d.toLocaleDateString("es-MX", { month: "short", year: "2-digit", timeZone: "UTC" }).toUpperCase();
      const ult = out[out.length - 1];
      if (ult && ult.etiqueta === et) ult.hasta = s; else out.push({ etiqueta: et, desde: s, hasta: s });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [semanas]);
  const hoySemana = (() => { const ms = Date.now() - new Date(proyecto.fechaInicio).getTime(); const s = Math.floor(ms / (7 * 86400000)) + 1; return s >= 1 && s <= proyecto.semanas ? s : null; })();

  const filas = fase ? actividades.filter((a) => a.fase.codigo === fase) : actividades;
  const ancho = 18; // px por semana

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <select className={`${inputClass} w-auto`} value={fase} onChange={(e) => setFase(e.target.value)}>
          <option value="">Todas las fases</option>
          {proyecto.fases.map((f) => <option key={f.codigo} value={f.codigo}>{f.codigo} · {f.nombre}</option>)}
        </select>
        <div className="flex flex-wrap gap-2 text-xs text-slate-500">
          {proyecto.fases.map((f) => <span key={f.codigo} className="inline-flex items-center gap-1"><span className={`inline-block h-2.5 w-2.5 rounded-sm ${FASE_COLOR[f.codigo] ?? "bg-slate-400"}`} />{f.codigo} {f.nombre}</span>)}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="sticky left-0 z-10 bg-slate-50 px-2 py-1 text-left" rowSpan={2}>#</th>
              <th className="sticky left-8 z-10 min-w-[260px] bg-slate-50 px-2 py-1 text-left" rowSpan={2}>Actividad · Evidencia objetiva</th>
              <th className="px-2 py-1 text-left" rowSpan={2}>L / P / A</th>
              <th className="px-2 py-1 text-left" rowSpan={2}>Entregable</th>
              <th className="px-2 py-1 text-right" rowSpan={2}>%</th>
              <th className="px-2 py-1 text-right" rowSpan={2}>Sem.</th>
              {meses.map((m) => <th key={m.etiqueta + m.desde} className="border-l border-slate-200 px-1 py-1 text-center font-medium" colSpan={m.hasta - m.desde + 1}>{m.etiqueta}</th>)}
            </tr>
            <tr>
              {semanas.map((s) => <th key={s} className={`border-l border-slate-100 px-0 py-0.5 text-center font-normal ${s === hoySemana ? "bg-brand-50 text-brand-700" : ""}`} style={{ minWidth: ancho }}>{s}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filas.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50">
                <td className="sticky left-0 z-10 bg-white px-2 py-1 tabular-nums text-slate-500">{a.numero}</td>
                <td className="sticky left-8 z-10 bg-white px-2 py-1 text-slate-700">
                  <span className={`mr-1 inline-block h-2 w-2 rounded-sm ${FASE_COLOR[a.fase.codigo]}`} />
                  {puedeEditar ? <button className="text-left hover:underline" onClick={() => setEditando(a)}>{a.nombre}</button> : a.nombre}
                  {a._count && a._count.evidencias > 0 && <span className="ml-1 text-slate-400">({a._count.evidencias} evid.)</span>}
                </td>
                <td className="whitespace-nowrap px-2 py-1 text-slate-500">{a.lidera.nombre.match(/\(([^)]+)\)/)?.[1]} / {a.participa ?? "—"} / {a.autoriza?.nombre.match(/\(([^)]+)\)/)?.[1] ?? "—"}</td>
                <td className="max-w-[220px] truncate px-2 py-1 text-slate-500" title={`${a.entregable ?? ""} · Cláusulas: ${a.clausulas ?? "—"}`}>{a.entregable}</td>
                <td className="px-2 py-1 text-right tabular-nums">{a.avance}</td>
                <td className="whitespace-nowrap px-2 py-1 text-right tabular-nums text-slate-500" title={`${fecha(a.fechaInicio)} – ${fecha(a.fechaFin)}`}>{a.semanaInicio}–{a.semanaFin}</td>
                {semanas.map((s) => {
                  const dentro = s >= a.semanaInicio && s <= a.semanaFin;
                  const hecho = dentro && (s - a.semanaInicio + 1) / (a.semanaFin - a.semanaInicio + 1) <= a.avance / 100;
                  return <td key={s} className={`border-l border-slate-100 p-0 ${s === hoySemana ? "bg-brand-50/40" : ""}`}>{dentro && <div className={`h-4 ${FASE_COLOR[a.fase.codigo]} ${hecho ? "" : "opacity-40"}`} />}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editando && <Modal titulo="Actividad del Plan Maestro" onClose={() => setEditando(null)}><EditarActividad a={editando} onCerrar={() => setEditando(null)} onGuardado={() => { setEditando(null); cargar(); }} /></Modal>}
    </div>
  );
}
