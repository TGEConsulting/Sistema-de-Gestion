import { useEffect, useId, useState, type FormEvent } from "react";
import { apiClient } from "@/api/client";
import { Modal } from "@/components/common/Modal";
import { mensajeApi } from "@/lib/secciones";
import type { AjustesPrueba, AltaPrueba, EstadoAltaPrueba, Paquete } from "@/types";

// Pestaña "Pruebas" de Plataforma: cuánto dura la prueba gratis, con qué paquete
// empieza, y cada persona que se dio de alta sola.

const CAMPO =
  "w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";
const BOTON_PRINCIPAL =
  "rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60";
const BOTON_SECUNDARIO =
  "rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800";

const FECHA = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium" });
const fecha = (valor: string | null) => (valor ? FECHA.format(new Date(valor)) : "—");

const ESTADOS: Record<EstadoAltaPrueba, { etiqueta: string; clase: string }> = {
  SIN_VERIFICAR: { etiqueta: "Sin verificar", clase: "bg-slate-100 text-slate-700" },
  ENLACE_VENCIDO: { etiqueta: "Enlace vencido", clase: "bg-slate-100 text-slate-500" },
  EN_PRUEBA: { etiqueta: "En prueba", clase: "bg-sky-100 text-sky-800" },
  PRUEBA_VENCIDA: { etiqueta: "Prueba vencida", clase: "bg-amber-100 text-amber-800" },
  SUSCRITA: { etiqueta: "Suscrita", clase: "bg-emerald-100 text-emerald-800" },
};

export function PruebasPlataforma({ paquetes }: { paquetes: Paquete[] }) {
  const [altas, setAltas] = useState<AltaPrueba[]>([]);
  const [ajustes, setAjustes] = useState<AjustesPrueba | null>(null);
  const [filtro, setFiltro] = useState<EstadoAltaPrueba | "TODAS">("TODAS");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cambiandoFin, setCambiandoFin] = useState<AltaPrueba | null>(null);

  async function cargar() {
    try {
      const [resAltas, resAjustes] = await Promise.all([
        apiClient.get<AltaPrueba[]>("/plataforma/prueba/altas"),
        apiClient.get<AjustesPrueba>("/plataforma/prueba/ajustes"),
      ]);
      setAltas(resAltas.data);
      setAjustes(resAjustes.data);
      setError(null);
    } catch (err) {
      setError(mensajeApi(err, "No se pudieron cargar las pruebas."));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  const visibles = filtro === "TODAS" ? altas : altas.filter((a) => a.estado === filtro);
  const cuenta = (estado: EstadoAltaPrueba) => altas.filter((a) => a.estado === estado).length;

  if (cargando) return <p className="text-sm text-slate-400">Cargando...</p>;

  return (
    <div className="space-y-5">
      {error && <p className="text-sm text-red-600">{error}</p>}
      {ajustes && <FormularioAjustes ajustes={ajustes} paquetes={paquetes} onGuardado={setAjustes} />}

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-600 dark:text-slate-300">
          {altas.length} altas · {cuenta("EN_PRUEBA")} en prueba · {cuenta("SUSCRITA")} suscritas ·{" "}
          {cuenta("PRUEBA_VENCIDA")} vencidas · {cuenta("SIN_VERIFICAR") + cuenta("ENLACE_VENCIDO")} sin verificar
        </span>
        <label className="ml-auto flex items-center gap-2 text-slate-600 dark:text-slate-300">
          Ver
          <select
            value={filtro}
            onChange={(e) => setFiltro(e.target.value as EstadoAltaPrueba | "TODAS")}
            className="rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-800"
          >
            <option value="TODAS">Todas</option>
            {(Object.keys(ESTADOS) as EstadoAltaPrueba[]).map((estado) => (
              <option key={estado} value={estado}>
                {ESTADOS[estado].etiqueta}
              </option>
            ))}
          </select>
        </label>
      </div>

      {visibles.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-600">
          {altas.length === 0
            ? "Aún nadie se ha dado de alta para la prueba gratis."
            : "Ninguna alta con ese estado."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700">
            <thead className="bg-slate-50 text-left text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <tr>
                <th className="px-4 py-2 font-medium">Persona</th>
                <th className="px-4 py-2 font-medium">Empresa</th>
                <th className="px-4 py-2 font-medium">Alta</th>
                <th className="px-4 py-2 font-medium">Fin de la prueba</th>
                <th className="px-4 py-2 font-medium">Estado</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-700 dark:bg-slate-900">
              {visibles.map((alta) => (
                <tr key={alta.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800 dark:text-slate-100">{alta.nombre}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <a href={`mailto:${alta.email}`} className="hover:underline">{alta.email}</a>
                      {" · "}
                      <a href={`tel:${alta.telefono}`} className="hover:underline">{alta.telefono}</a>
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                    {alta.empresa?.nombre ?? alta.empresaNombre}
                    {alta.empresa && (
                      <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">{alta.empresa.paquete}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{fecha(alta.altaEl)}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{fecha(alta.pruebaTerminaEl)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ESTADOS[alta.estado].clase}`}>
                      {ESTADOS[alta.estado].etiqueta}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {alta.empresa && alta.estado !== "SUSCRITA" && (
                      <button onClick={() => setCambiandoFin(alta)} className={BOTON_SECUNDARIO}>
                        Cambiar fin
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cambiandoFin && (
        <FormularioFinPrueba
          alta={cambiandoFin}
          onCerrar={() => setCambiandoFin(null)}
          onGuardado={() => {
            setCambiandoFin(null);
            cargar();
          }}
        />
      )}
    </div>
  );
}

function FormularioAjustes({
  ajustes,
  paquetes,
  onGuardado,
}: {
  ajustes: AjustesPrueba;
  paquetes: Paquete[];
  onGuardado: (ajustes: AjustesPrueba) => void;
}) {
  const id = useId();
  const [dias, setDias] = useState(String(ajustes.diasPrueba));
  const [paqueteId, setPaqueteId] = useState(ajustes.paquetePruebaId ?? "");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setMensaje(null);
    try {
      const { data } = await apiClient.put<AjustesPrueba>("/plataforma/prueba/ajustes", {
        diasPrueba: Number(dias),
        paquetePruebaId: paqueteId || null,
      });
      onGuardado(data);
      setMensaje("Guardado. Aplica a las altas nuevas.");
    } catch (err) {
      setMensaje(mensajeApi(err, "No se pudo guardar."));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form
      onSubmit={guardar}
      className="flex flex-wrap items-end gap-4 rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="w-32">
        <label htmlFor={`${id}-dias`} className="block text-sm font-medium text-slate-600 dark:text-slate-300">
          Días de prueba
        </label>
        <input
          id={`${id}-dias`}
          type="number"
          min={1}
          max={90}
          required
          value={dias}
          onChange={(e) => setDias(e.target.value)}
          className={`mt-1 ${CAMPO}`}
        />
      </div>
      <div className="min-w-56 flex-1">
        <label htmlFor={`${id}-paquete`} className="block text-sm font-medium text-slate-600 dark:text-slate-300">
          Paquete durante la prueba
        </label>
        <select id={`${id}-paquete`} value={paqueteId} onChange={(e) => setPaqueteId(e.target.value)} className={`mt-1 ${CAMPO}`}>
          <option value="">
            El de nivel más alto{ajustes.paqueteEfectivo && !ajustes.paquetePruebaId ? ` (hoy: ${ajustes.paqueteEfectivo.nombre})` : ""}
          </option>
          {paquetes
            .filter((p) => p.activo)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
        </select>
      </div>
      <button type="submit" disabled={guardando} className={BOTON_PRINCIPAL}>
        {guardando ? "Guardando..." : "Guardar"}
      </button>
      {mensaje && <p className="w-full text-sm text-slate-600 dark:text-slate-300">{mensaje}</p>}
    </form>
  );
}

function FormularioFinPrueba({
  alta,
  onCerrar,
  onGuardado,
}: {
  alta: AltaPrueba;
  onCerrar: () => void;
  onGuardado: () => void;
}) {
  const id = useId();
  const actual = alta.pruebaTerminaEl ? new Date(alta.pruebaTerminaEl) : new Date();
  const [dia, setDia] = useState(actual.toISOString().slice(0, 10));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      // Termina al final de ese día, hora del navegador.
      const terminaEl = new Date(`${dia}T23:59:59`);
      await apiClient.put(`/plataforma/prueba/altas/${alta.id}`, { pruebaTerminaEl: terminaEl.toISOString() });
      onGuardado();
    } catch (err) {
      setError(mensajeApi(err, "No se pudo cambiar la fecha."));
      setGuardando(false);
    }
  }

  return (
    <Modal titulo={`Fin de la prueba de ${alta.empresa?.nombre ?? alta.empresaNombre}`} onClose={onCerrar}>
      <form onSubmit={guardar} className="space-y-4">
        <div>
          <label htmlFor={`${id}-fin`} className="block text-sm font-medium text-slate-600">
            La prueba termina el
          </label>
          <input id={`${id}-fin`} type="date" required value={dia} onChange={(e) => setDia(e.target.value)} className={`mt-1 ${CAMPO}`} />
          <p className="mt-1 text-xs text-slate-500">Una fecha pasada termina la prueba de inmediato.</p>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCerrar} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={guardando} className={BOTON_PRINCIPAL}>
            {guardando ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
