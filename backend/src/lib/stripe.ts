import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

// Cliente mínimo de la API de Stripe sobre fetch: la app solo usa cinco llamadas
// (clientes, productos, sesiones de Checkout, portal y lectura de suscripciones),
// así que no se agrega el SDK como dependencia.

export const STRIPE_API_VERSION = "2026-11-18.endive";
const STRIPE_API = "https://api.stripe.com/v1";

export class StripeError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly param?: string
  ) {
    super(message);
    this.name = "StripeError";
  }
}

export function esLlaveDeModoReal(llave: string): boolean {
  return llave.startsWith("sk_live_") || llave.startsWith("rk_live_");
}

/** La llave a usar, o un error claro si el cobro no está configurado o no está permitido. */
function llaveStripe(): string {
  const llave = env.stripeSecretKey;
  if (!llave) {
    throw new AppError(503, "El cobro con Stripe todavía no está configurado.");
  }
  if (esLlaveDeModoReal(llave) && !env.stripePermitirModoReal) {
    throw new AppError(503, "La llave de Stripe es de modo real; por ahora solo se permite el modo de prueba.");
  }
  return llave;
}

export function stripeConfigurado(): boolean {
  const llave = env.stripeSecretKey;
  return Boolean(llave) && (!esLlaveDeModoReal(llave!) || env.stripePermitirModoReal);
}

type Valor = string | number | boolean | null | undefined | Valor[] | { [clave: string]: Valor };

/** Codifica parámetros anidados como los espera Stripe: a[b][0][c]=valor. */
export function codificarParametros(params: Record<string, Valor>): URLSearchParams {
  const salida = new URLSearchParams();
  const agregar = (clave: string, valor: Valor) => {
    if (valor === undefined || valor === null) return;
    if (Array.isArray(valor)) {
      valor.forEach((v, i) => agregar(`${clave}[${i}]`, v));
    } else if (typeof valor === "object") {
      for (const [k, v] of Object.entries(valor)) agregar(`${clave}[${k}]`, v);
    } else {
      salida.append(clave, String(valor));
    }
  };
  for (const [clave, valor] of Object.entries(params)) agregar(clave, valor);
  return salida;
}

export async function stripeApi<T>(
  metodo: "GET" | "POST",
  ruta: string,
  params: Record<string, Valor> = {}
): Promise<T> {
  const cuerpo = codificarParametros(params);
  const url = metodo === "GET" && cuerpo.toString() !== "" ? `${STRIPE_API}${ruta}?${cuerpo}` : `${STRIPE_API}${ruta}`;
  const respuesta = await fetch(url, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${llaveStripe()}`,
      "Stripe-Version": STRIPE_API_VERSION,
      ...(metodo === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: metodo === "POST" ? cuerpo : undefined,
  });
  const datos = (await respuesta.json().catch(() => ({}))) as {
    error?: { message?: string; code?: string; param?: string };
  };
  if (!respuesta.ok) {
    throw new StripeError(
      datos.error?.message ?? `Stripe respondió ${respuesta.status}`,
      respuesta.status,
      datos.error?.code,
      datos.error?.param
    );
  }
  return datos as T;
}

// ---------------------------------------------------------------------------
// Firma de webhooks (https://docs.stripe.com/webhooks#verify-manually)
// ---------------------------------------------------------------------------

const TOLERANCIA_SEGUNDOS = 300;

/**
 * Verifica el encabezado Stripe-Signature contra el cuerpo crudo del request.
 * Devuelve true solo si alguna firma v1 coincide y la marca de tiempo es reciente.
 */
export function firmaValida(
  cuerpo: Buffer,
  encabezado: string | undefined,
  secreto: string,
  ahoraMs: number = Date.now()
): boolean {
  if (!encabezado) return false;
  let marca: number | null = null;
  const firmas: string[] = [];
  for (const parte of encabezado.split(",")) {
    const [clave, valor] = parte.split("=", 2);
    if (clave === "t") marca = Number(valor);
    if (clave === "v1" && valor) firmas.push(valor);
  }
  if (marca === null || !Number.isFinite(marca) || firmas.length === 0) return false;
  if (Math.abs(ahoraMs / 1000 - marca) > TOLERANCIA_SEGUNDOS) return false;

  const esperada = Buffer.from(
    createHmac("sha256", secreto).update(`${marca}.`).update(cuerpo).digest("hex"),
    "utf8"
  );
  return firmas.some((firma) => {
    const recibida = Buffer.from(firma, "utf8");
    return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
  });
}
