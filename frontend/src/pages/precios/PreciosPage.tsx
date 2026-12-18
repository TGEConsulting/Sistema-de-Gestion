import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { LogoSGC } from "@/components/common/LogoSGC";
import {
  BandaOferta,
  BotonesPrecios,
  ListaPaquetes,
  NotaPrecios,
  PreguntasFrecuentes,
} from "@/components/precios/BloquesPrecios";
import { ENCABEZADO, NOMBRE_PRODUCTO, PIE, POR_QUE, POR_QUE_TITULO, SUBTITULO } from "@/lib/textosPrecios";

const FUENTE = { fontFamily: "'Archivo', ui-sans-serif, system-ui, sans-serif" };

// Página pública de precios (/precios). Los montos salen de la base; los textos, de
// lib/textosPrecios.ts.
export function PreciosPage() {
  const { usuario } = useAuth();
  const destino = usuario ? "/" : "/login";
  const textoEntrar = usuario ? "Ir al tablero" : "Iniciar sesión";

  useEffect(() => {
    const anterior = document.title;
    document.title = `Precios · ${NOMBRE_PRODUCTO}`;
    return () => {
      document.title = anterior;
    };
  }, []);

  return (
    <div style={FUENTE} className="min-h-screen bg-[#f3f8fc] text-brand-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="bg-brand-900 text-white dark:bg-slate-900">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 md:px-8">
          <Link
            to="/inicio"
            className="flex items-center gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <LogoSGC className="h-8 w-auto" />
            <span className="hidden text-sm text-brand-200 [font-stretch:88%] sm:inline">
              {NOMBRE_PRODUCTO}, de TGE Consulting
            </span>
          </Link>
          <Link
            to={destino}
            className="rounded-full border border-white/60 px-5 py-2 text-sm font-semibold hover:bg-white hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {textoEntrar}
          </Link>
        </div>
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-8 md:px-8 md:pb-20">
          <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.05] [font-stretch:118%] sm:text-5xl">
            {ENCABEZADO}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-brand-50">{SUBTITULO}</p>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl space-y-8 px-5 py-16 md:px-8 md:py-20">
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl font-extrabold leading-tight [font-stretch:115%] sm:text-4xl">Paquetes y precios</h2>
            <NotaPrecios />
          </div>
          <BandaOferta />
          <ListaPaquetes />
          <BotonesPrecios />
        </section>

        <section className="bg-brand-900 text-white dark:bg-slate-900">
          <div className="mx-auto max-w-6xl px-5 py-14 md:px-8">
            <h2 className="text-3xl font-extrabold leading-tight [font-stretch:115%] sm:text-4xl">{POR_QUE_TITULO}</h2>
            <p className="mt-4 max-w-3xl text-lg leading-relaxed text-brand-50">{POR_QUE}</p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
          <h2 className="mb-8 text-3xl font-extrabold leading-tight [font-stretch:115%] sm:text-4xl">
            Preguntas frecuentes
          </h2>
          <PreguntasFrecuentes />
        </section>
      </main>

      <footer className="border-t border-brand-200 dark:border-slate-800">
        <div className="mx-auto max-w-6xl px-5 py-8 text-sm text-brand-800 dark:text-slate-300 md:px-8">
          <p>{PIE}</p>
        </div>
      </footer>
    </div>
  );
}
