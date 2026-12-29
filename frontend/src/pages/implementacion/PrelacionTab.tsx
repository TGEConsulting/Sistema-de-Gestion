import { useEffect, useState } from "react";
import { apiClient } from "@/api/client";
import { Badge } from "@/components/common/Badge";
import { Modal } from "@/components/common/Modal";
import { FormField, inputClass } from "@/components/common/FormField";
import { StatCard } from "@/components/common/StatCard";
import { descargarArchivo } from "@/lib/descargas";
import type { FilaPrelacion, PrelacionResultado, ProyectoImplementacion } from "@/types";
import { DEC, ESTATUS_COLOR, fecha, pct } from "./comun";

const CRITERIOS = ["A1", "A2", "A3", "A4", "A5", "A6", "B1", "B2", "B3"] as const;
const NOMBRE: Record<string, string> = { A1: "Avance documental", A2: "Ejecución en piso", A3: "Críticos conformes", A4: "Auditoría bimestral", A5: "Hallazgos abiertos", A6: "Cumpl. de fechas", B1: "Criticidad normativa", B2: "Rol habilitador", B3: "Holgura cronograma" };
const PUERTAS: { k: keyof FilaPrelacion["puertas"]; t: string }[] = [{ k: "G1", t: "Documental ≥ 95 %" }, { k: "G2", t: "En piso ≥ 90 %" }, { k: "G3", t: "Críticos 100 %" }, { k: "G4", t: "Sin NC crít./mayor" }, { k: "G5", t: "Fechas ≥ 90 %" }, { k: "G6", t: "Auditoría ≥ 85 %" }];

function AjusteOla({ f, onCerrar, onGuardado }: { f: FilaPrelacion; onCerrar: () => void; onGuardado: () => void }) {
  const [ola, setOla] = useState<string>(f.olaManual ? String(f.olaManual) : "");
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiClient.put(`/implementacion/prelacion/ola/${f.areaId}`, { ola: ola ? Number(ola) : null, motivo: motivo || null });
      onGuardado();
    } catch (err) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "No se pudo guardar.");
    }
  }
  return (
    <form onSubmit={guardar} className="space-y-3">
      <p className="text-sm text-slate-700">{f.area} · ola calculada: <b>{f.ola}</b></p>
      <FormField label="Ola manual (decisión del comité; vacío = usar la calculada)">
        <select className={inputClass} value={ola} onChange={(e) => setOla(e.target.value)}><option value="">Calculada</option><option value="1">Ola 1</option><option value="2">Ola 2</option><option value="3">Ola 3</option></select>
      </FormField>
      <FormField label="Motivo (debe constar en el acta del comité)"><textarea className={inputClass} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></FormField>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2"><button type="button" onClick={onCerrar} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600">Cancelar</button><button type="submit" className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700">Guardar</button></div>
    </form>
  );
}

function Pesos({ proyecto, onGuardado }: { proyecto: ProyectoImplementacion; onGuardado: () => void }) {
  const [pesos, setPesos] = useState(proyecto.criterios.map((c) => ({ codigo: c.codigo, nombre: c.nombre, dimension: c.dimension, calculo: c.calculo, peso: c.peso })));
  const total = pesos.reduce((a, p) => a + p.peso, 0);
  async function guardar() {
    await apiClient.put("/implementacion/prelacion/pesos", { pesos: pesos.map((p) => ({ codigo: p.codigo, peso: p.peso })) });
    onGuardado();
  }
  return (
    <div className="space-y-2">
      {pesos.map((p, i) => (
        <div key={p.codigo} className="grid grid-cols-[48px_1fr_80px] items-center gap-2 text-sm">
          <span className="font-mono text-slate-500">{p.codigo}</span>
          <span title={p.calculo ?? ""}><span className="text-slate-700">{p.nombre}</span> <span className="text-xs text-slate-400">· {p.dimension}</span></span>
          <input type="number" min={0} max={100} className={inputClass} value={p.peso} onChange={(e) => setPesos(pesos.map((x, j) => (j === i ? { ...x, peso: Number(e.target.value) } : x)))} />
        </div>
      ))}
      <p className={`text-sm ${total === 100 ? "text-emerald-600" : "text-amber-600"}`}>{total === 100 ? "✔ Los pesos suman 100 puntos." : `⚠ Los pesos suman ${total}: el índice se normaliza, pero se recomienda ajustarlos a 100.`}</p>
      <div className="flex justify-end"><button onClick={guardar} className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700">Guardar pesos</button></div>
    </div>
  );
}

export function PrelacionTab({ proyecto, puedeAprobar, onProyectoCambio }: { proyecto: ProyectoImplementacion; puedeAprobar: boolean; onProyectoCambio: () => void }) {
  const [p, setP] = useState<PrelacionResultado | null>(null);
  const [detalle, setDetalle] = useState<FilaPrelacion | null>(null);
  const [ajuste, setAjuste] = useState<FilaPrelacion | null>(null);
  const [pesos, setPesos] = useState(false);

  const cargar = () => apiClient.get<PrelacionResultado>("/implementacion/prelacion").then((r) => setP(r.data));
  useEffect(() => { cargar(); }, []);

  if (!p) return <p className="text-sm text-slate-400">Calculando prelación...</p>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard titulo="Gerencia a certificar primero" valor={p.resumen.primera?.sigla ?? "—"} subtitulo={p.resumen.primera ? `${p.resumen.primera.area} · IP ${pct(p.resumen.primera.indice, 1)}` : ""} />
        <StatCard titulo="Listas para certificar" valor={`${p.resumen.listasParaCertificar} de ${p.resumen.totalGerencias}`} color={p.resumen.listasParaCertificar ? "verde" : "amarillo"} subtitulo={p.resumen.primeraElegible ? `Primera elegible: ${p.resumen.primeraElegible}` : "Ninguna cumple aún las 6 puertas"} />
        <StatCard titulo="Alertas de cronograma" valor={p.resumen.alertasCronograma} color={p.resumen.alertasCronograma ? "rojo" : "verde"} subtitulo="gerencias cuyo cierre planificado va después de su fecha meta" />
        <StatCard titulo="Próximo corte bimestral" valor={p.resumen.proximoCorte ? `Corte ${p.resumen.proximoCorte.numero}` : "Plan concluido"} subtitulo={p.resumen.proximoCorte ? fecha(p.resumen.proximoCorte.fecha) : ""} />
        <StatCard titulo="Fecha de evaluación" valor={fecha(p.fechaEvaluacion)} subtitulo="el índice ordena; las puertas autorizan" />
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">Índice de prelación = promedio ponderado de 9 criterios (A: preparación real · B: prioridad estratégica). QMS hereda el mínimo de FS, EHS y QC. Las olas se ligan a los cortes bimestrales.</p>
        <div className="flex gap-2">
          {puedeAprobar && <button onClick={() => setPesos(true)} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50">Criterios y pesos</button>}
          <button onClick={() => descargarArchivo("/implementacion/prelacion/export", {}, "Prelacion.xlsx")} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50">Exportar a Excel</button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr><th className="px-3 py-2 text-left">Orden</th><th className="px-3 py-2 text-left">Gerencia</th><th className="px-3 py-2 text-left">Reporta a</th><th className="px-3 py-2 text-right">Prep. (A)</th><th className="px-3 py-2 text-right">Prior. (B)</th><th className="px-3 py-2 text-right">Índice</th><th className="px-3 py-2 text-left">Estatus</th><th className="px-3 py-2 text-left">Puertas</th><th className="px-3 py-2 text-left">Ola</th><th className="px-3 py-2 text-left">Fecha meta</th><th className="px-3 py-2 text-left">Cierre plan.</th><th className="px-3 py-2 text-left">Alerta</th><th className="px-3 py-2 text-left">Decisión</th><th /></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {p.filas.map((f) => (
              <tr key={f.areaId} className="hover:bg-slate-50">
                <td className="px-3 py-2 tabular-nums font-semibold text-slate-700">{f.orden}</td>
                <td className="px-3 py-2 text-slate-700"><button className="text-left hover:underline" onClick={() => setDetalle(f)}>{f.area}</button></td>
                <td className="px-3 py-2 text-slate-500">{f.reportaA ?? "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{pct(f.preparacion, 1)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{pct(f.prioridad, 1)}</td>
                <td className="px-3 py-2 text-right tabular-nums font-semibold">{pct(f.indice, 1)}</td>
                <td className="px-3 py-2"><Badge color={ESTATUS_COLOR[f.estatus] ?? "gris"}>{f.estatus}</Badge></td>
                <td className="px-3 py-2"><span className="inline-flex gap-0.5" title={f.siguientePuerta}>{PUERTAS.map((g) => <span key={g.k} className={`inline-block h-3 w-3 rounded-sm ${f.puertas[g.k] ? "bg-emerald-500" : "bg-slate-200"}`} title={`${g.k} ${g.t}`} />)}</span> <span className="ml-1 text-xs text-slate-400">{f.puertasCumplidas}/6</span></td>
                <td className="px-3 py-2 tabular-nums">{f.ola}{f.olaManual && <span className="ml-1 text-xs text-amber-600" title="Ajuste manual del comité">✎</span>}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{fecha(f.fechaMeta)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{fecha(f.fechaCierre)}</td>
                <td className="whitespace-nowrap px-3 py-2">{f.alerta.startsWith("ADELANTAR") ? <Badge color="rojo">{f.alerta}</Badge> : f.alerta ? <Badge color="verde">{f.alerta}</Badge> : "—"}</td>
                <td className="px-3 py-2">{f.decision ? <Badge color={DEC[f.decision].color}>{DEC[f.decision].etiqueta}{f.decision === "CERTIFICADA" && !f.elegible ? " · REVISAR" : ""}</Badge> : <span className="text-xs text-slate-400">Sin decisión</span>}</td>
                <td className="px-3 py-2">{puedeAprobar && <button onClick={() => setAjuste(f)} className="text-xs text-brand-600 hover:underline">Ola</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detalle && (
        <Modal titulo={`${detalle.area} · orden ${detalle.orden}`} onClose={() => setDetalle(null)}>
          <div className="space-y-3 text-sm">
            <p className="text-slate-600">{detalle.evidencias} evidencias ({detalle.criticas} críticas) · semana de cierre P90: {detalle.semanaCierre} ({fecha(detalle.fechaCierre)}) · participa en {detalle.participaEnOtros} evidencias de otros y autoriza {detalle.autorizaDeOtros}.</p>
            <table className="min-w-full text-sm"><thead className="text-xs text-slate-500"><tr><th className="text-left">Criterio</th><th className="text-right">Valor</th><th className="text-right">Peso</th></tr></thead>
              <tbody>{CRITERIOS.map((k) => <tr key={k} className="border-t border-slate-100"><td className="py-1"><span className="font-mono text-slate-400">{k}</span> {NOMBRE[k]}</td><td className="py-1 text-right tabular-nums">{pct(detalle.criterios[k], 1)}</td><td className="py-1 text-right tabular-nums text-slate-400">{p.pesos[k]}</td></tr>)}</tbody>
            </table>
            <div><p className="text-xs font-medium text-slate-500">Puertas de elegibilidad</p>{PUERTAS.map((g) => <p key={g.k} className="text-slate-700">{detalle.puertas[g.k] ? "✔" : "✖"} {g.k} · {g.t}</p>)}<p className="mt-1 text-slate-600">Siguiente puerta por cerrar: <b>{detalle.siguientePuerta}</b></p></div>
            <p className="text-xs text-slate-400">Vencidas {detalle.vencidas} / liberadas {detalle.vencidasLiberadas} · última auditoría bimestral {pct(detalle.ultimaAuditoria)} · NC crít./mayor abiertas {detalle.ncGravesAbiertas} · madurez {pct(detalle.madurez)}</p>
          </div>
        </Modal>
      )}
      {ajuste && <Modal titulo="Ajuste manual de ola" onClose={() => setAjuste(null)}><AjusteOla f={ajuste} onCerrar={() => setAjuste(null)} onGuardado={() => { setAjuste(null); cargar(); }} /></Modal>}
      {pesos && <Modal titulo="Criterios y pesos del índice de prelación" onClose={() => setPesos(false)}><Pesos proyecto={proyecto} onGuardado={() => { setPesos(false); onProyectoCambio(); cargar(); }} /></Modal>}
    </div>
  );
}
