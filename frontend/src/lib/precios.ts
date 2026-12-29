// Precios de los paquetes: pesos mexicanos sin IVA. Un precio vacío (null) se
// muestra como "Por definir".

const FORMATO_MXN = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const POR_DEFINIR = "Por definir";

export function formatoPrecio(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? POR_DEFINIR : FORMATO_MXN.format(valor);
}

/** Convierte lo que se escribió en el campo a número, o null si se dejó vacío. */
export function leerPrecio(texto: string): number | null {
  const limpio = texto.replace(/[$,\s]/g, "");
  if (limpio === "") return null;
  const valor = Number(limpio);
  return Number.isFinite(valor) ? valor : NaN;
}

export function precioATexto(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? "" : String(valor);
}

// Estados de suscripción de Stripe, en palabras.
const ESTADOS: Record<string, string> = {
  active: "Activa",
  trialing: "En periodo de prueba",
  past_due: "Pago vencido",
  incomplete: "Pago pendiente",
  incomplete_expired: "Pago no completado",
  unpaid: "Sin pagar",
  canceled: "Cancelada",
  paused: "En pausa",
};

export function etiquetaEstadoSuscripcion(estado: string | null | undefined): string {
  if (!estado) return "Sin suscripción";
  return ESTADOS[estado] ?? estado;
}

export function suscripcionVigente(estado: string | null | undefined): boolean {
  return estado === "active" || estado === "trialing" || estado === "past_due" || estado === "incomplete";
}
