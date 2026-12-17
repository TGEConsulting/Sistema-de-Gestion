import type { PeriodoCobro } from "@prisma/client";

// Estados de Stripe en los que la empresa tiene una suscripción en curso y no debe
// abrir otra.
export const ESTADOS_VIGENTES = new Set(["active", "trialing", "past_due", "incomplete"]);

export interface SuscripcionStripe {
  id: string;
  status: string;
  customer: string | { id: string };
  cancel_at_period_end?: boolean;
  current_period_end?: number;
  metadata?: Record<string, string>;
  items?: {
    data?: {
      current_period_end?: number;
      price?: { recurring?: { interval?: string } | null };
    }[];
  };
}

export function idDe(valor: string | { id: string } | null | undefined): string | null {
  if (!valor) return null;
  return typeof valor === "string" ? valor : valor.id;
}

/** Lo que se guarda en la empresa a partir de una suscripción de Stripe. */
export function datosDeSuscripcion(sub: SuscripcionStripe) {
  const item = sub.items?.data?.[0];
  const intervalo = item?.price?.recurring?.interval;
  const periodo: PeriodoCobro | null = intervalo === "month" ? "MENSUAL" : intervalo === "year" ? "ANUAL" : null;
  // Desde 2025 el fin del periodo vive en cada partida de la suscripción; antes, en la
  // suscripción misma.
  const fin = item?.current_period_end ?? sub.current_period_end;
  return {
    stripeSubscriptionId: sub.id,
    suscripcionEstado: sub.status,
    suscripcionPeriodo: periodo,
    suscripcionVenceEl: fin ? new Date(fin * 1000) : null,
    suscripcionCancelaAlFinal: Boolean(sub.cancel_at_period_end),
  };
}

/**
 * Si una empresa ya tiene otra suscripción vigente, un aviso sobre una suscripción
 * distinta que ya no está vigente (p. ej. un intento anterior que expiró) no debe
 * pisarla.
 */
export function debeIgnorarse(
  empresa: { stripeSubscriptionId: string | null; suscripcionEstado: string | null },
  sub: { id: string; status: string }
): boolean {
  return (
    empresa.stripeSubscriptionId !== null &&
    empresa.stripeSubscriptionId !== sub.id &&
    ESTADOS_VIGENTES.has(empresa.suscripcionEstado ?? "") &&
    !ESTADOS_VIGENTES.has(sub.status)
  );
}

/** Centavos para Stripe a partir del precio en pesos guardado en el paquete. */
export function aCentavos(precio: number): number {
  return Math.round(precio * 100);
}
