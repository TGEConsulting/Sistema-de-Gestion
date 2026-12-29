import { barraClase, pct } from "./comun";

/** Barra de porcentaje con etiqueta, para tablas y tarjetas. */
export function Barra({ valor, ancho = "w-24" }: { valor: number; ancho?: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`h-2 ${ancho} overflow-hidden rounded bg-slate-100`}>
        <div className={`h-2 ${barraClase(valor)}`} style={{ width: `${Math.min(100, Math.max(0, valor * 100))}%` }} />
      </div>
      <span className="text-xs tabular-nums text-slate-600">{pct(valor)}</span>
    </div>
  );
}
