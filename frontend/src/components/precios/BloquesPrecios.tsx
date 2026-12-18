import { useEffect, useState } from "react";
import { apiClient } from "@/api/client";
import { etiquetaSeccion } from "@/lib/secciones";
import { formatoPrecio } from "@/lib/precios";
import {
  BANDA_OFERTA,
  BOTON_PRINCIPAL,
  BOTON_PRINCIPAL_DETALLE,
  BOTON_SECUNDARIO,
  GARANTIA,
  INCLUYE_PROPUESTO,
  MODULOS_POR_PAQUETE_CONFIRMADOS,
  NOMBRE_PRODUCTO,
  NOTA_PRECIOS,
  PREGUNTAS_FRECUENTES,
  enlaceCorreo,
  textoUsuarios,
} from "@/lib/textosPrecios";
import type { PaquetePublico } from "@/types";

// Piezas de la página de precios. Las usa la página /precios completa y la sección
// de precios del inicio (/inicio#precios).

type EstadoPaquetes = { estado: "cargando" | "listo" | "error"; paquetes: PaquetePublico[] };

/** Paquetes con sus precios, tal como los capturó el superadmin en Plataforma. */
export function usePaquetesPublicos(): EstadoPaquetes {
  const [resultado, setResultado] = useState<EstadoPaquetes>({ estado: "cargando", paquetes: [] });
  useEffect(() => {
    let vigente = true;
    apiClient
      .get<PaquetePublico[]>("/paquetes")
      .then(({ data }) => {
        if (vigente) setResultado({ estado: "listo", paquetes: data });
      })
      .catch(() => {
        if (vigente) setResultado({ estado: "error", paquetes: [] });
      });
    return () => {
      vigente = false;
    };
  }, []);
  return resultado;
}

const TEXTO_SUAVE = "text-brand-800 dark:text-slate-300";

function textoIncluye(paquete: PaquetePublico): string {
  const modulos =
    MODULOS_POR_PAQUETE_CONFIRMADOS && INCLUYE_PROPUESTO[paquete.nombre]
      ? INCLUYE_PROPUESTO[paquete.nombre]
      : `${paquete.secciones.map(etiquetaSeccion).join(", ")}.`;
  return `${modulos} ${textoUsuarios(paquete.limiteUsuarios)}`.trim();
}

// Con el texto del plan, la descripción de la base repetiría lo mismo.
function mostrarDescripcion(paquete: PaquetePublico): boolean {
  return Boolean(paquete.descripcion) && !(MODULOS_POR_PAQUETE_CONFIRMADOS && INCLUYE_PROPUESTO[paquete.nombre]);
}

export function BandaOferta() {
  return (
    <p className="rounded-xl border-2 border-brand-900 bg-white px-5 py-4 text-base font-semibold leading-relaxed text-brand-900 dark:border-slate-300 dark:bg-slate-900 dark:text-slate-100">
      {BANDA_OFERTA}
    </p>
  );
}

export function TarjetasPaquetes({ paquetes }: { paquetes: PaquetePublico[] }) {
  return (
    <ul className="grid gap-6 border-t-2 border-brand-900 pt-8 dark:border-slate-300 md:grid-cols-3">
      {paquetes.map((paquete) => {
        const sinPrecio = paquete.precioMensual === null && paquete.precioAnual === null;
        return (
          <li key={paquete.id} className="flex flex-col">
            <h3 className="text-xl font-bold [font-stretch:108%]">{paquete.nombre}</h3>
            {mostrarDescripcion(paquete) && (
              <p className={`mt-2 text-base leading-relaxed ${TEXTO_SUAVE}`}>{paquete.descripcion}</p>
            )}
            <div className="mt-4 space-y-1 text-base">
              {sinPrecio ? (
                <p className="text-2xl font-extrabold">{formatoPrecio(null)}</p>
              ) : (
                <>
                  {paquete.precioMensual !== null && (
                    <p className="flex items-baseline gap-2">
                      <span className="text-2xl font-extrabold">{formatoPrecio(paquete.precioMensual)}</span>
                      <span className={`text-sm ${TEXTO_SUAVE}`}>al mes + IVA</span>
                    </p>
                  )}
                  {paquete.precioAnual !== null && (
                    <p className="flex items-baseline gap-2">
                      <span
                        className={paquete.precioMensual === null ? "text-2xl font-extrabold" : "text-lg font-bold"}
                      >
                        {formatoPrecio(paquete.precioAnual)}
                      </span>
                      <span className={`text-sm ${TEXTO_SUAVE}`}>al año + IVA</span>
                    </p>
                  )}
                </>
              )}
            </div>
            {paquete.notaPrecio && <p className={`mt-1 text-sm ${TEXTO_SUAVE}`}>{paquete.notaPrecio}</p>}
            <p className={`mt-4 text-sm leading-relaxed ${TEXTO_SUAVE}`}>
              <span className="font-semibold">Incluye:</span> {textoIncluye(paquete)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/** Tarjetas, o un aviso si la lista de paquetes no se pudo leer. */
export function ListaPaquetes() {
  const { estado, paquetes } = usePaquetesPublicos();
  if (estado === "cargando") {
    return <p className={`border-t-2 border-brand-900 pt-8 text-base dark:border-slate-300 ${TEXTO_SUAVE}`}>Cargando paquetes…</p>;
  }
  if (paquetes.length === 0) {
    return (
      <p className={`border-t-2 border-brand-900 pt-8 text-base leading-relaxed dark:border-slate-300 ${TEXTO_SUAVE}`}>
        No pudimos mostrar los paquetes en este momento.{" "}
        <a href={enlaceCorreo(`Precios de ${NOMBRE_PRODUCTO}`)} className="font-semibold underline underline-offset-2">
          Escríbenos
        </a>{" "}
        y te enviamos los precios.
      </p>
    );
  }
  return <TarjetasPaquetes paquetes={paquetes} />;
}

export function NotaPrecios() {
  return <p className={`text-base leading-relaxed ${TEXTO_SUAVE}`}>{NOTA_PRECIOS}</p>;
}

export function BotonesPrecios() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex flex-col gap-1.5">
          <a
            href={enlaceCorreo(`Quiero probar ${NOMBRE_PRODUCTO} 14 días`)}
            className="rounded-full bg-brand-800 px-7 py-3 text-center text-base font-bold text-white hover:bg-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-800 dark:bg-brand-400 dark:text-slate-950 dark:hover:bg-brand-300"
          >
            {BOTON_PRINCIPAL}
          </a>
          <span className={`text-sm ${TEXTO_SUAVE}`}>{BOTON_PRINCIPAL_DETALLE}</span>
        </div>
        <a
          href={enlaceCorreo(`Quiero hablar con un asesor de ${NOMBRE_PRODUCTO}`)}
          className="rounded-full border-2 border-brand-800 px-7 py-2.5 text-base font-semibold text-brand-900 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-800 dark:border-slate-300 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          {BOTON_SECUNDARIO}
        </a>
      </div>
      <p className={`text-base leading-relaxed ${TEXTO_SUAVE}`}>
        <span className="font-semibold">Garantía:</span> {GARANTIA}
      </p>
    </div>
  );
}

export function PreguntasFrecuentes() {
  return (
    <dl className="border-t-2 border-brand-900 dark:border-slate-300">
      {PREGUNTAS_FRECUENTES.map((item) => (
        <div
          key={item.pregunta}
          className="grid gap-1 border-b border-brand-200 py-4 dark:border-slate-800 sm:grid-cols-[18rem_1fr] sm:gap-6"
        >
          <dt className="text-lg font-bold [font-stretch:108%]">{item.pregunta}</dt>
          <dd className={`text-base leading-relaxed ${TEXTO_SUAVE}`}>{item.respuesta}</dd>
        </div>
      ))}
    </dl>
  );
}
