import type { PeriodoCobro } from "@prisma/client";
import { env } from "../../config/env";
import { prismaGlobal } from "../../lib/prisma";
import { StripeError, stripeApi, stripeConfigurado } from "../../lib/stripe";
import { AppError } from "../../utils/AppError";
import {
  ESTADOS_VIGENTES,
  aCentavos,
  datosDeSuscripcion,
  debeIgnorarse,
  idDe,
  type SuscripcionStripe,
} from "./suscripcion.utils";

// Etiqueta para distinguir en el Dashboard de Stripe los pagos que inicia esta app.
const IDENTIFICADOR_INTEGRACION = "sgc-suscripcion-qhwzkmtr";

async function cargarEmpresa(empresaId: string) {
  const empresa = await prismaGlobal.empresa.findUnique({
    where: { id: empresaId },
    include: { paquete: true },
  });
  if (!empresa) throw AppError.notFound("Empresa no encontrada");
  return empresa;
}

const aNumero = (valor: { toString(): string } | null) => (valor === null ? null : Number(valor));

export async function obtenerSuscripcion(empresaId: string) {
  const empresa = await cargarEmpresa(empresaId);
  return {
    cobroDisponible: stripeConfigurado(),
    paquete: {
      id: empresa.paquete.id,
      nombre: empresa.paquete.nombre,
      precioMensual: aNumero(empresa.paquete.precioMensual),
      precioAnual: aNumero(empresa.paquete.precioAnual),
      notaPrecio: empresa.paquete.notaPrecio,
    },
    estado: empresa.suscripcionEstado,
    periodo: empresa.suscripcionPeriodo,
    venceEl: empresa.suscripcionVenceEl,
    cancelaAlFinal: empresa.suscripcionCancelaAlFinal,
    puedeAdministrar: Boolean(empresa.stripeCustomerId),
  };
}

// ---------------------------------------------------------------------------
// Cliente y producto en Stripe (se crean una sola vez y se reutilizan)
// ---------------------------------------------------------------------------

async function asegurarCliente(
  empresa: { id: string; nombre: string; razonSocial: string | null; stripeCustomerId: string | null },
  email: string
): Promise<string> {
  if (empresa.stripeCustomerId) return empresa.stripeCustomerId;
  const cliente = await stripeApi<{ id: string }>("POST", "/customers", {
    name: empresa.razonSocial || empresa.nombre,
    email,
    metadata: { empresaId: empresa.id },
  });
  // Si dos pagos se iniciaron a la vez, gana el primero que guardó su cliente.
  const { count } = await prismaGlobal.empresa.updateMany({
    where: { id: empresa.id, stripeCustomerId: null },
    data: { stripeCustomerId: cliente.id },
  });
  if (count === 1) return cliente.id;
  const actual = await prismaGlobal.empresa.findUniqueOrThrow({ where: { id: empresa.id } });
  return actual.stripeCustomerId!;
}

async function asegurarProducto(paquete: { id: string; nombre: string; stripeProductId: string | null }) {
  if (paquete.stripeProductId) return paquete.stripeProductId;
  const producto = await stripeApi<{ id: string }>("POST", "/products", {
    name: `SGC System · ${paquete.nombre}`,
    metadata: { paqueteId: paquete.id },
  });
  const { count } = await prismaGlobal.paquete.updateMany({
    where: { id: paquete.id, stripeProductId: null },
    data: { stripeProductId: producto.id },
  });
  if (count === 1) return producto.id;
  const actual = await prismaGlobal.paquete.findUniqueOrThrow({ where: { id: paquete.id } });
  return actual.stripeProductId!;
}

// ---------------------------------------------------------------------------
// Pago (Stripe Checkout) y portal de cliente
// ---------------------------------------------------------------------------

export async function iniciarPago(empresaId: string, periodo: PeriodoCobro, email: string) {
  if (!stripeConfigurado()) {
    throw new AppError(503, "El cobro con Stripe todavía no está configurado.");
  }
  const empresa = await cargarEmpresa(empresaId);
  if (ESTADOS_VIGENTES.has(empresa.suscripcionEstado ?? "")) {
    throw AppError.conflict(
      "Tu empresa ya tiene una suscripción en curso. Usa Administrar pago para cambiarla."
    );
  }
  const precio = periodo === "MENSUAL" ? empresa.paquete.precioMensual : empresa.paquete.precioAnual;
  if (precio === null || Number(precio) <= 0) {
    throw AppError.badRequest("El precio de tu paquete está por definir. Todavía no se puede pagar.");
  }

  const crearSesion = async () => {
    const productId = await asegurarProducto(empresa.paquete);
    const customerId = await asegurarCliente(empresa, email);
    return stripeApi<{ url: string }>("POST", "/checkout/sessions", {
      mode: "subscription",
      customer: customerId,
      client_reference_id: empresa.id,
      line_items: [
        {
          quantity: 1,
          // El monto se toma del precio vigente del paquete, que edita el superadmin.
          price_data: {
            currency: "mxn",
            product: productId,
            unit_amount: aCentavos(Number(precio)),
            recurring: { interval: periodo === "MENSUAL" ? "month" : "year" },
          },
          tax_rates: env.stripeIvaTaxRateId ? [env.stripeIvaTaxRateId] : undefined,
        },
      ],
      metadata: { empresaId: empresa.id, paqueteId: empresa.paquete.id },
      subscription_data: { metadata: { empresaId: empresa.id, paqueteId: empresa.paquete.id } },
      success_url: `${env.appUrl}/suscripcion?pago=listo`,
      cancel_url: `${env.appUrl}/suscripcion?pago=cancelado`,
      integration_identifier: IDENTIFICADOR_INTEGRACION,
    });
  };

  try {
    const sesion = await crearSesion();
    return { url: sesion.url };
  } catch (err) {
    // Un cliente o producto guardado que ya no existe en esta cuenta de Stripe (por
    // ejemplo, al cambiar de llave de prueba) se vuelve a crear una vez.
    if (err instanceof StripeError && err.code === "resource_missing") {
      if (err.param?.includes("customer")) {
        await prismaGlobal.empresa.update({ where: { id: empresa.id }, data: { stripeCustomerId: null } });
        empresa.stripeCustomerId = null;
      } else if (err.param?.includes("product")) {
        await prismaGlobal.paquete.update({ where: { id: empresa.paquete.id }, data: { stripeProductId: null } });
        empresa.paquete.stripeProductId = null;
      } else {
        throw errorDeStripe(err);
      }
      try {
        return { url: (await crearSesion()).url };
      } catch (otro) {
        throw errorDeStripe(otro);
      }
    }
    throw errorDeStripe(err);
  }
}

export async function abrirPortal(empresaId: string) {
  const empresa = await cargarEmpresa(empresaId);
  if (!empresa.stripeCustomerId) {
    throw AppError.badRequest("Tu empresa todavía no tiene pagos registrados.");
  }
  try {
    const sesion = await stripeApi<{ url: string }>("POST", "/billing_portal/sessions", {
      customer: empresa.stripeCustomerId,
      return_url: `${env.appUrl}/suscripcion`,
    });
    return { url: sesion.url };
  } catch (err) {
    throw errorDeStripe(err);
  }
}

function errorDeStripe(err: unknown): unknown {
  if (err instanceof StripeError) {
    console.error("[stripe]", err.status, err.code, err.message);
    return new AppError(502, "Stripe no pudo procesar la solicitud. Intenta de nuevo en un momento.");
  }
  return err;
}

// ---------------------------------------------------------------------------
// Webhook
// ---------------------------------------------------------------------------

interface EventoStripe {
  id: string;
  type: string;
  livemode: boolean;
  data: { object: Record<string, unknown> };
}

/**
 * Trae la suscripción actual de Stripe y la guarda en su empresa. Se lee de Stripe
 * en vez de confiar en el contenido del aviso para que el orden en que lleguen los
 * avisos no importe.
 */
export async function sincronizarSuscripcion(subscriptionId: string) {
  const sub = await stripeApi<SuscripcionStripe>("GET", `/subscriptions/${encodeURIComponent(subscriptionId)}`);
  const customerId = idDe(sub.customer);

  // La empresa se encuentra por su cliente de Stripe; la metadata solo es respaldo.
  let empresa = customerId
    ? await prismaGlobal.empresa.findUnique({ where: { stripeCustomerId: customerId } })
    : null;
  const empresaIdMetadata = sub.metadata?.empresaId;
  if (!empresa && empresaIdMetadata) {
    empresa = await prismaGlobal.empresa.findUnique({ where: { id: empresaIdMetadata } });
  }
  if (!empresa) {
    console.warn("[stripe] suscripción sin empresa", sub.id);
    return;
  }
  if (empresa.stripeCustomerId && customerId && empresa.stripeCustomerId !== customerId) {
    console.warn("[stripe] la suscripción es de otro cliente; se ignora", sub.id);
    return;
  }
  if (debeIgnorarse(empresa, sub)) return;

  await prismaGlobal.empresa.update({
    where: { id: empresa.id },
    data: { ...datosDeSuscripcion(sub), stripeCustomerId: empresa.stripeCustomerId ?? customerId },
  });
}

export async function procesarEvento(evento: EventoStripe) {
  const objeto = evento.data.object;
  switch (evento.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.async_payment_failed": {
      const subId = idDe(objeto.subscription as string | { id: string } | null);
      if (objeto.mode === "subscription" && subId) await sincronizarSuscripcion(subId);
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed":
      await sincronizarSuscripcion(objeto.id as string);
      return;
    case "invoice.paid":
    case "invoice.payment_failed": {
      const padre = objeto.parent as { subscription_details?: { subscription?: string } } | null | undefined;
      const subId =
        padre?.subscription_details?.subscription ??
        idDe(objeto.subscription as string | { id: string } | null | undefined);
      if (subId) await sincronizarSuscripcion(subId);
      return;
    }
    default:
      return;
  }
}
