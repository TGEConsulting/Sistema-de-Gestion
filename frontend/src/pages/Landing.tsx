import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useDarkMode } from "@/hooks/useDarkMode";
import { LogoSGC } from "@/components/common/LogoSGC";
import { apiClient } from "@/api/client";
import { etiquetaSeccion } from "@/lib/secciones";
import { formatoPrecio } from "@/lib/precios";
import type { PaquetePublico } from "@/types";

// Fotografías de Unsplash (licencia libre), guardadas en public/landing.
// Son imágenes de referencia de distintos sectores, no de un cliente.
const FONDOS = [
  { src: "/landing/tanques.webp", pie: "Planta de proceso" },
  { src: "/landing/registro.webp", pie: "Registro en área controlada" },
  { src: "/landing/almacen.webp", pie: "Almacén y distribución" },
  { src: "/landing/tuberia.webp", pie: "Líneas y equipos de proceso" },
];

const SEGUNDOS_POR_FOTO = 7;

const MODULOS = [
  { nombre: "Documentos", detalle: "Versiones, flujo de borrador a aprobado y evidencia de lectura." },
  { nombre: "Objetivos y planes", detalle: "Objetivos con sus actividades y el avance de cada una." },
  { nombre: "Riesgos", detalle: "Matriz con nivel calculado al momento y planes de tratamiento." },
  { nombre: "No conformidades", detalle: "Causa raíz, acciones correctivas y cierre controlado." },
  { nombre: "Auditorías", detalle: "Programa, lista de verificación, hallazgos e informe final." },
  { nombre: "Indicadores", detalle: "Captura periódica con gráfica y semáforo de cumplimiento." },
  { nombre: "Personas y roles", detalle: "Áreas, puestos y el rol de cada persona en el sistema." },
  { nombre: "Proveedores", detalle: "Evaluaciones que actualizan el estado de cada proveedor." },
  { nombre: "Tareas y alertas", detalle: "Pendientes, vencimientos y avisos por correo." },
  { nombre: "Gestión de cambios", detalle: "Solicitud, evaluación y seguimiento de cada cambio." },
];

const PASOS = [
  { titulo: "Tu empresa se suscribe", detalle: "Eliges el paquete que cubre lo que tu sistema de gestión necesita hoy." },
  { titulo: "Se habilitan tus secciones", detalle: "Tu espacio queda listo con los módulos del paquete, separado del de otras empresas." },
  { titulo: "Invitas a tu equipo por correo", detalle: "Cada persona recibe su invitación y crea su propio acceso." },
  { titulo: "Cada quien entra con su rol", detalle: "El rol define qué módulos ve y qué puede hacer en cada uno." },
];

const ACCESOS = [
  { nombre: "Un espacio por empresa", detalle: "Los documentos, registros y usuarios de tu empresa solo los ve tu empresa." },
  { nombre: "Roles y permisos por módulo", detalle: "Decides quién consulta, quién captura y quién aprueba en cada sección." },
  { nombre: "Paquetes por secciones", detalle: "Empiezas con los módulos que usas y agregas secciones cuando las necesites." },
];

const FUENTE = { fontFamily: "'Archivo', ui-sans-serif, system-ui, sans-serif" };

// Paquetes disponibles con sus precios por escrito. Si la API no responde, la sección
// de precios simplemente no se muestra.
function usePaquetesPublicos() {
  const [paquetes, setPaquetes] = useState<PaquetePublico[]>([]);
  useEffect(() => {
    let vigente = true;
    apiClient
      .get<PaquetePublico[]>("/paquetes")
      .then(({ data }) => {
        if (vigente) setPaquetes(data);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, []);
  return paquetes;
}

function useFondoRotativo(total: number) {
  const [activo, setActivo] = useState(0);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    const sinMovimiento = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (sinMovimiento || pausado) return;
    const id = window.setInterval(() => setActivo((i) => (i + 1) % total), SEGUNDOS_POR_FOTO * 1000);
    return () => window.clearInterval(id);
  }, [total, pausado, activo]);

  return { activo, setActivo, setPausado };
}

export function Landing() {
  const { usuario } = useAuth();
  const { activo, setActivo, setPausado } = useFondoRotativo(FONDOS.length);
  const { oscuro, toggle } = useDarkMode();
  const destino = usuario ? "/" : "/login";
  const textoEntrar = usuario ? "Ir al tablero" : "Iniciar sesión";
  const paquetes = usePaquetesPublicos();

  useEffect(() => {
    const anterior = document.title;
    document.title = "Gestión SGC · Sistema de gestión para tu empresa";
    return () => {
      document.title = anterior;
    };
  }, []);

  return (
    <div style={FUENTE} className="bg-[#f3f8fc] text-brand-900 dark:bg-slate-950 dark:text-slate-100">
      {/* ---------- Portada con fondo dinámico ---------- */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-brand-900 text-white">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          {FONDOS.map((fondo, i) => (
            <div
              key={fondo.src}
              className={`absolute inset-0 transition-opacity duration-[1800ms] ease-in-out ${
                i === activo ? "opacity-100" : "opacity-0"
              }`}
            >
              <img
                src={fondo.src}
                alt=""
                loading={i === 0 ? "eager" : "lazy"}
                className="landing-zoom h-full w-full object-cover"
              />
            </div>
          ))}
          {/* Velo azul marino: mantiene legible el texto sobre cualquier foto */}
          <div className="absolute inset-0 bg-gradient-to-r from-brand-900/95 via-brand-900/80 to-brand-900/45 dark:from-slate-950/95 dark:via-slate-950/85 dark:to-slate-950/60" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-brand-900/90 to-transparent dark:from-slate-950/90" />
        </div>

        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 md:px-8">
          <div className="flex items-center gap-3">
            <LogoSGC className="h-8 w-auto" />
            <span className="hidden text-sm text-brand-200 [font-stretch:88%] sm:inline">
              Gestión SGC, de TGE Consulting
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggle}
              aria-label={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/60 hover:bg-white hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {oscuro ? (
                  <>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                  </>
                ) : (
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                )}
              </svg>
            </button>
          <Link
            to={destino}
            className="rounded-full border border-white/60 px-5 py-2 text-sm font-semibold hover:bg-white hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {textoEntrar}
          </Link>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 pb-10 pt-6 md:px-8">
          <p className="text-base font-medium text-brand-200 [font-stretch:88%]">
            Para empresas con sistemas de gestión de calidad, inocuidad, ambiente y seguridad
          </p>
          <h1 className="mt-3 max-w-3xl text-[2.6rem] font-extrabold leading-[1.02] [font-stretch:118%] sm:text-6xl lg:text-7xl">
            El sistema de gestión de tu empresa, en un solo lugar.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-brand-50">
            Documentos, riesgos, no conformidades, auditorías e indicadores, con responsable, fecha y
            evidencia a la vista. Cada empresa trabaja en su propio espacio, con sus usuarios y sus
            permisos.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              to={destino}
              className="rounded-full bg-white px-7 py-3 text-base font-bold text-brand-900 hover:bg-brand-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {textoEntrar}
            </Link>
            <a
              href="#modulos"
              className="rounded-full border border-white/60 px-7 py-3 text-base font-semibold hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Ver qué incluye
            </a>
          </div>
        </div>

        {/* Selector de foto: el pie dice qué se ve y permite cambiarla */}
        <div
          className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 pb-6 md:px-8"
          onMouseEnter={() => setPausado(true)}
          onMouseLeave={() => setPausado(false)}
        >
          <p className="text-sm text-brand-100 [font-stretch:88%]" aria-live="polite">
            {FONDOS[activo].pie}
          </p>
          <div className="flex gap-2">
            {FONDOS.map((fondo, i) => (
              <button
                key={fondo.src}
                type="button"
                onClick={() => setActivo(i)}
                aria-label={`Mostrar foto: ${fondo.pie}`}
                aria-pressed={i === activo}
                className="flex h-8 items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span
                  className={`block h-1 rounded-full transition-all duration-500 ${
                    i === activo ? "w-10 bg-white" : "w-5 bg-white/40 hover:bg-white/70"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Módulos ---------- */}
      <section id="modulos" className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-16">
          <div>
            <h2 className="text-3xl font-extrabold leading-tight [font-stretch:115%] sm:text-4xl">
              Qué incluye
            </h2>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-brand-800 dark:text-slate-300">
              Diez módulos conectados entre sí. Tu paquete define cuáles se habilitan para tu empresa.
            </p>
          </div>
          <dl className="border-t-2 border-brand-900 dark:border-slate-300">
            {MODULOS.map((modulo) => (
              <div
                key={modulo.nombre}
                className="grid gap-1 border-b border-brand-200 dark:border-slate-800 py-4 sm:grid-cols-[13rem_1fr] sm:gap-6"
              >
                <dt className="text-lg font-bold [font-stretch:108%]">{modulo.nombre}</dt>
                <dd className="text-base leading-relaxed text-brand-800 dark:text-slate-300">{modulo.detalle}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Recorrido de un hallazgo ---------- */}
      <section className="bg-brand-900 text-white dark:bg-slate-900">
        <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
          <h2 className="max-w-2xl text-3xl font-extrabold leading-tight [font-stretch:115%] sm:text-4xl">
            Cómo empieza tu empresa
          </h2>
          <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {PASOS.map((paso, i) => (
              <li key={paso.titulo} className="border-t border-brand-400 pt-5">
                <span className="text-5xl font-extrabold text-brand-400 [font-stretch:125%]">{i + 1}</span>
                <h3 className="mt-3 text-lg font-bold">{paso.titulo}</h3>
                <p className="mt-2 text-base leading-relaxed text-brand-100">{paso.detalle}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Empresas, roles y paquetes ---------- */}
      <section className="mx-auto max-w-6xl px-5 pt-20 md:px-8 md:pt-28">
        <h2 className="max-w-2xl text-3xl font-extrabold leading-tight [font-stretch:115%] sm:text-4xl">
          Cada empresa, con su acceso y sus reglas
        </h2>
        <dl className="mt-10 grid gap-x-10 gap-y-8 border-t-2 border-brand-900 dark:border-slate-300 pt-8 md:grid-cols-3">
          {ACCESOS.map((acceso) => (
            <div key={acceso.nombre}>
              <dt className="text-xl font-bold [font-stretch:108%]">{acceso.nombre}</dt>
              <dd className="mt-2 text-base leading-relaxed text-brand-800 dark:text-slate-300">{acceso.detalle}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ---------- Paquetes y precios ---------- */}
      {paquetes.length > 0 && (
        <section id="precios" className="mx-auto max-w-6xl px-5 pt-20 md:px-8 md:pt-28">
          <h2 className="max-w-2xl text-3xl font-extrabold leading-tight [font-stretch:115%] sm:text-4xl">
            Paquetes y precios
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-brand-800 dark:text-slate-300">
            Precios en pesos mexicanos, más IVA.
          </p>
          <ul className="mt-10 grid gap-6 border-t-2 border-brand-900 pt-8 dark:border-slate-300 md:grid-cols-3">
            {paquetes.map((paquete) => {
              const sinPrecio = paquete.precioMensual === null && paquete.precioAnual === null;
              return (
                <li key={paquete.id} className="flex flex-col">
                  <h3 className="text-xl font-bold [font-stretch:108%]">{paquete.nombre}</h3>
                  {paquete.descripcion && (
                    <p className="mt-2 text-base leading-relaxed text-brand-800 dark:text-slate-300">
                      {paquete.descripcion}
                    </p>
                  )}
                  <div className="mt-4 space-y-1 text-base">
                    {sinPrecio ? (
                      <p className="text-2xl font-extrabold">{formatoPrecio(null)}</p>
                    ) : (
                      <>
                        {paquete.precioMensual !== null && (
                          <p className="flex items-baseline gap-2">
                            <span className="text-2xl font-extrabold">{formatoPrecio(paquete.precioMensual)}</span>
                            <span className="text-sm text-brand-800 dark:text-slate-300">al mes + IVA</span>
                          </p>
                        )}
                        {paquete.precioAnual !== null && (
                          <p className="flex items-baseline gap-2">
                            <span
                              className={
                                paquete.precioMensual === null ? "text-2xl font-extrabold" : "text-lg font-bold"
                              }
                            >
                              {formatoPrecio(paquete.precioAnual)}
                            </span>
                            <span className="text-sm text-brand-800 dark:text-slate-300">al año + IVA</span>
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  {paquete.notaPrecio && (
                    <p className="mt-1 text-sm text-brand-800 dark:text-slate-300">{paquete.notaPrecio}</p>
                  )}
                  <p className="mt-4 text-sm leading-relaxed text-brand-800 dark:text-slate-300">
                    <span className="font-semibold">Incluye:</span>{" "}
                    {paquete.secciones.map(etiquetaSeccion).join(", ")}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* ---------- Cierre ---------- */}
      <section className="mx-auto max-w-6xl px-5 py-20 md:px-8">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <div>
            <h2 className="max-w-xl text-3xl font-extrabold leading-tight [font-stretch:115%] sm:text-4xl">
              Entra con la cuenta de tu empresa
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-800 dark:text-slate-300">
              Si ya tienes una invitación, inicia sesión con tu correo. Dentro puedes exportar a Excel
              y PDF, buscar en todo el sistema y revisar el calendario de vencimientos.
            </p>
          </div>
          <Link
            to={destino}
            className="rounded-full bg-brand-800 px-8 py-3.5 text-base font-bold text-white hover:bg-brand-900 dark:bg-brand-400 dark:text-slate-950 dark:hover:bg-brand-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-800"
          >
            {textoEntrar}
          </Link>
        </div>
      </section>

      <footer className="border-t border-brand-200 dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-brand-800 dark:text-slate-300 md:flex-row md:items-center md:justify-between md:px-8">
          <p>Gestión SGC es un producto de TGE Consulting.</p>
          <p>
            Fotografías de{" "}
            <a href="https://unsplash.com" className="underline underline-offset-2 hover:text-brand-900 dark:hover:text-white">
              Unsplash
            </a>
            .
          </p>
        </div>
      </footer>
    </div>
  );
}
