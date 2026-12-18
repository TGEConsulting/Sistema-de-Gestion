import { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { mensajeApi } from "@/lib/secciones";
import { etiquetaEstadoSuscripcion, formatoPrecio, suscripcionVigente } from "@/lib/precios";
import type { PeriodoCobro, SuscripcionEmpresa } from "@/types";

const BOTON_PRINCIPAL =
  "rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60";
const BOTON_SECUNDARIO =
  "rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800";

const FECHA = new Intl.DateTimeFormat("es-MX", { dateStyle: "long" });

export function SuscripcionPage() {
  const { usuario } = useAuth();
  const [params] = useSearchParams();
  const [datos, setDatos] = useState<SuscripcionEmpresa | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (usuario?.rol !== "ADMIN" || !usuario.empresa) return;
    apiClient
      .get<SuscripcionEmpresa>("/suscripcion")
      .then(({ data }) => setDatos(data))
      .catch((err) => setError(mensajeApi(err, "No se pudo cargar la suscripción.")));
  }, [usuario?.rol, usuario?.empresa]);

  if (usuario?.rol !== "ADMIN" || !usuario.empresa) {
    return <Navigate to="/" replace />;
  }

  // Stripe Checkout y el portal son páginas de Stripe: se abre la que devuelve el servidor.
  async function irA(ruta: string, cuerpo?: object) {
    setEnviando(true);
    setError(null);
    try {
      const { data } = await apiClient.post<{ url: string }>(ruta, cuerpo);
      window.location.assign(data.url);
    } catch (err) {
      setError(mensajeApi(err, "No se pudo abrir la página de pago."));
      setEnviando(false);
    }
  }

  const resultado = params.get("pago");
  const vigente = suscripcionVigente(datos?.estado);

  const opciones: { periodo: PeriodoCobro; etiqueta: string; precio: number | null }[] = datos
    ? [
        { periodo: "MENSUAL", etiqueta: "al mes", precio: datos.paquete.precioMensual },
        { periodo: "ANUAL", etiqueta: "al año", precio: datos.paquete.precioAnual },
      ]
    : [];

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Suscripción</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          El paquete de tu empresa y su pago. Los precios son en pesos mexicanos, más IVA.
        </p>
      </div>

      {usuario.prueba && !vigente && (
        <p
          className={`rounded-md p-3 text-sm ${
            usuario.prueba.vencida
              ? "bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-100"
              : "bg-brand-50 text-brand-800 dark:bg-brand-700/20 dark:text-brand-100"
          }`}
        >
          {usuario.prueba.vencida
            ? "Tu prueba gratis terminó. Elige mensual o anual para seguir usando la app; tus datos se conservan."
            : `Estás en tu prueba gratis hasta el ${FECHA.format(new Date(usuario.prueba.terminaEl))}.`}
        </p>
      )}
      {resultado === "listo" && (
        <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">
          Recibimos tu pago. El estado se actualiza en cuanto Stripe lo confirma.
        </p>
      )}
      {resultado === "cancelado" && (
        <p className="rounded-md bg-slate-100 p-3 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          No se hizo ningún cargo.
        </p>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!datos ? (
        !error && <p className="text-sm text-slate-400">Cargando...</p>
      ) : (
        <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">
              Paquete {datos.paquete.nombre}
            </p>
            <span className="text-sm text-slate-600 dark:text-slate-300">
              {etiquetaEstadoSuscripcion(datos.estado)}
              {datos.periodo && ` · ${datos.periodo === "MENSUAL" ? "mensual" : "anual"}`}
            </span>
          </div>

          {datos.venceEl && (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {datos.cancelaAlFinal ? "Termina el " : "Próximo cobro: "}
              {FECHA.format(new Date(datos.venceEl))}
            </p>
          )}
          {datos.paquete.notaPrecio && (
            <p className="text-sm text-slate-500 dark:text-slate-400">{datos.paquete.notaPrecio}</p>
          )}

          {!vigente && (
            <div className="grid gap-3 sm:grid-cols-2">
              {opciones.map((opcion) => (
                <div key={opcion.periodo} className="rounded-md border border-slate-200 p-4 dark:border-slate-700">
                  <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                    {formatoPrecio(opcion.precio)}
                  </p>
                  {opcion.precio !== null && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">{opcion.etiqueta}, más IVA</p>
                  )}
                  {/* Sin precio no hay botón de pago: el monto sigue por definir. */}
                  {opcion.precio !== null && opcion.precio > 0 && datos.cobroDisponible && (
                    <button
                      onClick={() => irA("/suscripcion/pago", { periodo: opcion.periodo })}
                      disabled={enviando}
                      className={`${BOTON_PRINCIPAL} mt-3 w-full`}
                    >
                      Pagar {opcion.etiqueta}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {!vigente && !datos.cobroDisponible && (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              El pago en línea todavía no está disponible. Escríbenos para contratar.
            </p>
          )}

          {datos.puedeAdministrar && (
            <button onClick={() => irA("/suscripcion/portal")} disabled={enviando} className={BOTON_SECUNDARIO}>
              Administrar pago
            </button>
          )}
        </div>
      )}
    </div>
  );
}
