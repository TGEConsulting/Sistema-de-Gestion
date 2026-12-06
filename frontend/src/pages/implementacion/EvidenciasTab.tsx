import { useEffect, useState } from "react";
import { apiClient } from "@/api/client";
import { Badge } from "@/components/common/Badge";
import { Modal } from "@/components/common/Modal";
import { FormField, inputClass } from "@/components/common/FormField";
import { Pagination } from "@/components/common/Pagination";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import { descargarArchivo } from "@/lib/descargas";
import type { EstadoDocumentalEvidencia, EstadoImplementacionEvidencia, EvidenciaImplementacion, MetodoVerificacion, ProyectoImplementacion, RefNombre, ResultadoVerificacion } from "@/types";
import { DOC, DOCUMENTAL, fecha, IMPL, METODOS, PISO, RES, RESULTADOS, SISTEMA, SISTEMAS } from "./comun";

type Modo = "documental" | "piso";

function CapturaDocumental({ ev, onCerrar, onGuardado }: { ev: EvidenciaImplementacion; onCerrar: () => void; onGuardado: () => void }) {
  const [form, setForm] = useState({ estadoDocumental: ev.estadoDocumental, documentoCodigo: ev.documentoCodigo ?? "", fechaReal: ev.fechaReal?.slice(0, 10) ?? "", observaciones: ev.observaciones ?? "" });
  const [error, setError] = useState<string | null>(null);
  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiClient.put(`/implementacion/evidencias/${ev.id}/documental`, { estadoDocumental: form.estadoDocumental, documentoCodigo: form.documentoCodigo || null, fechaReal: form.fechaReal || null, observaciones: form.observaciones || null });
      onGuardado();
    } catch {
      setError("No se pudo guardar.");
    }
  }
  return (
    <form onSubmit={guardar} className="space-y-3">
      <Encabezado ev={ev} />
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Estado documental">
          <select className={inputClass} value={form.estadoDocumental} onChange={(e) => setForm({ ...form, estadoDocumental: e.target.value as EstadoDocumentalEvidencia })}>
            {DOCUMENTAL.map((d) => <option key={d.valor} value={d.valor}>{d.etiqueta} ({d.pct} %)</option>)}
          </select>
        </FormField>
        <FormField label="Código del documento (Lista Maestra)"><input className={inputClass} value={form.documentoCodigo} onChange={(e) => setForm({ ...form, documentoCodigo: e.target.value })} /></FormField>
        <FormField label="Fecha real de liberación"><input type="date" className={inputClass} value={form.fechaReal} onChange={(e) => setForm({ ...form, fechaReal: e.target.value })} /></FormField>
        <FormField label="Fecha objetivo (Plan Maestro)"><input className={inputClass} disabled value={fecha(ev.fechaObjetivo)} /></FormField>
      </div>
      <FormField label="Observaciones"><textarea className={inputClass} value={form.observaciones} onChange={(e) => setForm({ ...form, observaciones: e.target.value })} /></FormField>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Botones onCerrar={onCerrar} />
    </form>
  );
}

function CapturaPiso({ ev, onCerrar, onGuardado }: { ev: EvidenciaImplementacion; onCerrar: () => void; onGuardado: () => void }) {
  const [form, setForm] = useState({ metodoVerificacion: ev.metodoVerificacion ?? "", estadoImplementacion: ev.estadoImplementacion, resultado: ev.resultado, evidenciaObservada: ev.evidenciaObservada ?? "", fechaVerificacion: ev.fechaVerificacion?.slice(0, 10) ?? "" });
  const [error, setError] = useState<string | null>(null);
  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiClient.put(`/implementacion/evidencias/${ev.id}/piso`, { metodoVerificacion: form.metodoVerificacion || null, estadoImplementacion: form.estadoImplementacion, resultado: form.resultado, evidenciaObservada: form.evidenciaObservada || null, fechaVerificacion: form.fechaVerificacion || undefined });
      onGuardado();
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg ?? "No se pudo guardar.");
    }
  }
  return (
    <form onSubmit={guardar} className="space-y-3">
      <Encabezado ev={ev} />
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Método de verificación">
          <select className={inputClass} value={form.metodoVerificacion} onChange={(e) => setForm({ ...form, metodoVerificacion: e.target.value as MetodoVerificacion | "" })}>
            <option value="">Selecciona...</option>
            {METODOS.map((m) => <option key={m.valor} value={m.valor}>{m.etiqueta}</option>)}
          </select>
        </FormField>
        <FormField label="Estado de implementación">
          <select className={inputClass} value={form.estadoImplementacion} onChange={(e) => setForm({ ...form, estadoImplementacion: e.target.value as EstadoImplementacionEvidencia })}>
            {PISO.map((d) => <option key={d.valor} value={d.valor}>{d.etiqueta} ({d.pct} %)</option>)}
          </select>
        </FormField>
        <FormField label="Resultado">
          <select className={inputClass} value={form.resultado} onChange={(e) => setForm({ ...form, resultado: e.target.value as ResultadoVerificacion })}>
            {RESULTADOS.map((d) => <option key={d.valor} value={d.valor}>{d.etiqueta}</option>)}
          </select>
        </FormField>
        <FormField label="Fecha de verificación (vacío = hoy)"><input type="date" className={inputClass} value={form.fechaVerificacion} onChange={(e) => setForm({ ...form, fechaVerificacion: e.target.value })} /></FormField>
      </div>
      <FormField label="Evidencia observada en piso"><textarea className={inputClass} value={form.evidenciaObservada} onChange={(e) => setForm({ ...form, evidenciaObservada: e.target.value })} /></FormField>
      {ev.critico && form.resultado.startsWith("NC") && <p className="rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-700">Evidencia crítica (KO / FUNDAMENTAL / NC Crítica): una no conformidad aquí cierra la puerta G3 de la gerencia hasta resolverse. Registra la NC en el módulo de No Conformidades con la clasificación y la gerencia.</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Botones onCerrar={onCerrar} />
    </form>
  );
}

function Encabezado({ ev }: { ev: EvidenciaImplementacion }) {
  return (
    <div className="rounded-md bg-slate-50 p-3 text-sm">
      <p className="text-xs text-slate-400">#{ev.numero} · Cláusula {ev.clausula} · {ev.tituloClausula} · {SISTEMA[ev.sistema]} {ev.critico && <Badge color="rojo">Crítica</Badge>}</p>
      <p className="text-slate-700">{ev.evidencia}</p>
      <p className="mt-1 text-xs text-slate-400">Lidera {ev.lidera.nombre} · Participa {ev.participa ?? "—"} · Autoriza {ev.autoriza?.nombre ?? "—"} · Act. {ev.actividad?.numero} {ev.actividad?.fase.codigo} sem. {ev.semanaObjetivo}</p>
    </div>
  );
}
function Botones({ onCerrar }: { onCerrar: () => void }) {
  return <div className="flex justify-end gap-2"><button type="button" onClick={onCerrar} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600">Cancelar</button><button type="submit" className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700">Guardar</button></div>;
}

export function EvidenciasTab({ modo, proyecto, puedeEditar }: { modo: Modo; proyecto: ProyectoImplementacion; puedeEditar: boolean }) {
  const [areas, setAreas] = useState<RefNombre[]>([]);
  const [filtros, setFiltros] = useState({ q: "", areaId: "", sistema: "", fase: "", estadoDocumental: "", estadoImplementacion: "", resultado: "", critico: "" });
  const [sel, setSel] = useState<EvidenciaImplementacion | null>(null);
  const { items, pagination, setPage, cargando, recargar } = usePaginatedList<EvidenciaImplementacion>("/implementacion/evidencias", filtros, 25);

  useEffect(() => {
    apiClient.get<RefNombre[]>("/areas").then((r) => setAreas(r.data)).catch(() => setAreas([]));
  }, []);

  const exportar = () => descargarArchivo(modo === "documental" ? "/implementacion/evidencias/export" : "/implementacion/evidencias/export-piso", filtros, modo === "documental" ? "Checklist Documental.xlsx" : "Verificacion en Piso.xlsx");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input className={`${inputClass} w-64`} placeholder="Buscar evidencia, cláusula o código..." value={filtros.q} onChange={(e) => setFiltros({ ...filtros, q: e.target.value })} />
        <select className={`${inputClass} w-auto`} value={filtros.areaId} onChange={(e) => setFiltros({ ...filtros, areaId: e.target.value })}><option value="">Todas las gerencias</option>{areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select>
        <select className={`${inputClass} w-auto`} value={filtros.sistema} onChange={(e) => setFiltros({ ...filtros, sistema: e.target.value })}><option value="">Todos los sistemas</option>{SISTEMAS.map((s) => <option key={s.valor} value={s.valor}>{s.etiqueta}</option>)}</select>
        <select className={`${inputClass} w-auto`} value={filtros.fase} onChange={(e) => setFiltros({ ...filtros, fase: e.target.value })}><option value="">Todas las fases</option>{proyecto.fases.map((f) => <option key={f.codigo} value={f.codigo}>{f.codigo} · {f.nombre}</option>)}</select>
        {modo === "documental" ? (
          <select className={`${inputClass} w-auto`} value={filtros.estadoDocumental} onChange={(e) => setFiltros({ ...filtros, estadoDocumental: e.target.value })}><option value="">Todos los estados</option>{DOCUMENTAL.map((d) => <option key={d.valor} value={d.valor}>{d.etiqueta}</option>)}</select>
        ) : (
          <>
            <select className={`${inputClass} w-auto`} value={filtros.estadoImplementacion} onChange={(e) => setFiltros({ ...filtros, estadoImplementacion: e.target.value })}><option value="">Todos los estados</option>{PISO.map((d) => <option key={d.valor} value={d.valor}>{d.etiqueta}</option>)}</select>
            <select className={`${inputClass} w-auto`} value={filtros.resultado} onChange={(e) => setFiltros({ ...filtros, resultado: e.target.value })}><option value="">Todos los resultados</option>{RESULTADOS.map((d) => <option key={d.valor} value={d.valor}>{d.etiqueta}</option>)}</select>
          </>
        )}
        <select className={`${inputClass} w-auto`} value={filtros.critico} onChange={(e) => setFiltros({ ...filtros, critico: e.target.value })}><option value="">Críticas y no críticas</option><option value="true">Solo críticas</option><option value="false">Solo no críticas</option></select>
        <button onClick={exportar} className="ml-auto rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50">Exportar a Excel</button>
      </div>

      {cargando ? <p className="text-sm text-slate-400">Cargando evidencias...</p> : items.length === 0 ? <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">Sin evidencias con esos filtros.</div> : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-3 py-2 text-left">#</th><th className="px-3 py-2 text-left">Cláusula</th><th className="px-3 py-2 text-left">Evidencia objetiva</th><th className="px-3 py-2 text-left">Sistema</th><th className="px-3 py-2 text-left">Lidera</th>
                {modo === "documental" ? (<><th className="px-3 py-2 text-left">Fase / sem.</th><th className="px-3 py-2 text-left">Documento</th><th className="px-3 py-2 text-left">Estado documental</th><th className="px-3 py-2 text-left">Fecha objetivo</th><th className="px-3 py-2 text-left">Real / desv.</th></>) : (<><th className="px-3 py-2 text-left">Método</th><th className="px-3 py-2 text-left">Implementación</th><th className="px-3 py-2 text-left">Resultado</th><th className="px-3 py-2 text-left">Verificador</th></>)}
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 tabular-nums text-slate-500">{ev.numero}</td>
                  <td className="px-3 py-2 tabular-nums text-slate-700">{ev.clausula}</td>
                  <td className="max-w-[420px] px-3 py-2 text-slate-700" title={ev.evidencia}>{ev.critico && <span className="mr-1 text-red-500" title="Crítica">●</span>}{ev.evidencia.length > 120 ? ev.evidencia.slice(0, 120) + "…" : ev.evidencia}</td>
                  <td className="px-3 py-2 text-slate-500">{SISTEMA[ev.sistema]}</td>
                  <td className="px-3 py-2 text-slate-500">{ev.lidera.nombre.match(/\(([^)]+)\)/)?.[1] ?? ev.lidera.nombre}</td>
                  {modo === "documental" ? (
                    <>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-500">{ev.actividad?.fase.codigo} · {ev.semanaObjetivo}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-700">{ev.documentoCodigo ?? "—"}</td>
                      <td className="px-3 py-2"><Badge color={DOC[ev.estadoDocumental].color}>{DOC[ev.estadoDocumental].etiqueta}</Badge></td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-500">{fecha(ev.fechaObjetivo)}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-500">{fecha(ev.fechaReal)}{ev.desviacionDias != null && <span className={ev.desviacionDias > 0 ? "ml-1 text-red-600" : "ml-1 text-emerald-600"}>({ev.desviacionDias > 0 ? "+" : ""}{ev.desviacionDias} d)</span>}</td>
                    </>
                  ) : (
                    <>
                      <td className="px-3 py-2 text-slate-500">{METODOS.find((m) => m.valor === ev.metodoVerificacion)?.etiqueta ?? "—"}</td>
                      <td className="px-3 py-2"><Badge color={IMPL[ev.estadoImplementacion].color}>{IMPL[ev.estadoImplementacion].etiqueta}</Badge></td>
                      <td className="px-3 py-2"><Badge color={RES[ev.resultado].color}>{RES[ev.resultado].etiqueta}</Badge></td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-500">{ev.verificador?.nombre ?? "—"} {ev.fechaVerificacion && <span className="text-xs">({fecha(ev.fechaVerificacion)})</span>}</td>
                    </>
                  )}
                  <td className="px-3 py-2">{puedeEditar && <button onClick={() => setSel(ev)} className="text-sm font-medium text-brand-600 hover:underline">{modo === "documental" ? "Capturar" : "Verificar"}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {pagination && <Pagination meta={pagination} onPageChange={setPage} />}
        </div>
      )}

      {sel && (
        <Modal titulo={modo === "documental" ? "Checklist documental" : "Verificación en piso"} onClose={() => setSel(null)}>
          {modo === "documental" ? <CapturaDocumental ev={sel} onCerrar={() => setSel(null)} onGuardado={() => { setSel(null); recargar(); }} /> : <CapturaPiso ev={sel} onCerrar={() => setSel(null)} onGuardado={() => { setSel(null); recargar(); }} />}
        </Modal>
      )}
    </div>
  );
}
