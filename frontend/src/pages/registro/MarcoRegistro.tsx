import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { LogoSGC } from "@/components/common/LogoSGC";

// Marco común de las páginas públicas del alta: panel de marca y tarjeta con el contenido.
export function MarcoRegistro({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-1/2 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-brand-800 to-brand-600 md:flex">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.12),_transparent_55%)]" />
        <LogoSGC className="relative w-56 text-white drop-shadow-xl" />
        <p className="relative mt-6 max-w-xs text-center text-sm font-medium text-brand-50">
          Sistema de gestión, cumplimiento normativo y mejora continua
        </p>
      </div>
      <div className="flex w-full flex-1 items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950 md:w-1/2">
        <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <LogoSGC className="mx-auto w-24 text-brand-800 dark:text-brand-400 md:hidden" />
          <h1 className="mt-3 text-center text-2xl font-bold text-brand-800 dark:text-brand-400 md:mt-0">{titulo}</h1>
          {subtitulo && <p className="mt-1 text-center text-sm text-slate-500">{subtitulo}</p>}
          <div className="mt-6">{children}</div>
          <p className="mt-6 text-center text-sm text-slate-500">
            ¿Ya tienes cuenta?{" "}
            <Link to="/login" className="font-medium text-brand-600 hover:underline">
              Inicia sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export const CAMPO_REGISTRO =
  "mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white";
export const ETIQUETA_REGISTRO = "block text-sm font-medium text-slate-600 dark:text-slate-300";
export const BOTON_REGISTRO =
  "w-full rounded-md bg-brand-600 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60";
