import express, { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env";
import { asyncHandler } from "../../utils/asyncHandler";
import { AppError } from "../../utils/AppError";
import { validate } from "../../middleware/validate.middleware";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/rbac.middleware";
import { firmaValida } from "../../lib/stripe";
import * as suscripcionService from "./suscripcion.service";

// Suscripción de la empresa del usuario: ver su estado, pagar con Stripe Checkout y
// abrir el portal de Stripe para cambiar tarjeta, ver facturas o cancelar. Solo el
// ADMIN de la empresa.
export const suscripcionRouter = Router();

suscripcionRouter.use(authMiddleware, requireRole("ADMIN"));

function empresaDe(req: express.Request): string {
  const empresaId = req.auth?.empresaId;
  if (!empresaId) throw AppError.badRequest("Tu usuario no pertenece a ninguna empresa.");
  return empresaId;
}

suscripcionRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json(await suscripcionService.obtenerSuscripcion(empresaDe(req)));
  })
);

suscripcionRouter.post(
  "/pago",
  validate(z.object({ periodo: z.enum(["MENSUAL", "ANUAL"]) })),
  asyncHandler(async (req, res) => {
    const { periodo } = req.body as { periodo: "MENSUAL" | "ANUAL" };
    res.json(await suscripcionService.iniciarPago(empresaDe(req), periodo, req.auth!.email));
  })
);

suscripcionRouter.post(
  "/portal",
  asyncHandler(async (req, res) => {
    res.json(await suscripcionService.abrirPortal(empresaDe(req)));
  })
);

// ---------------------------------------------------------------------------
// Webhook de Stripe: POST /api/stripe/webhook
// ---------------------------------------------------------------------------
// Necesita el cuerpo crudo para verificar la firma, así que se monta en app.ts antes
// de express.json(). Sin firma válida no se procesa nada.
export const stripeWebhookRouter = Router();

stripeWebhookRouter.post(
  "/",
  express.raw({ type: "application/json", limit: "1mb" }),
  asyncHandler(async (req, res) => {
    if (!env.stripeWebhookSecret) {
      throw new AppError(503, "El webhook de Stripe no está configurado.");
    }
    const cuerpo = req.body;
    if (!Buffer.isBuffer(cuerpo) || !firmaValida(cuerpo, req.header("stripe-signature"), env.stripeWebhookSecret)) {
      throw AppError.badRequest("Firma de Stripe inválida");
    }
    const evento = JSON.parse(cuerpo.toString("utf8"));
    if (evento.livemode && !env.stripePermitirModoReal) {
      // Por ahora solo se procesa modo de prueba.
      res.json({ recibido: true, ignorado: "modo real" });
      return;
    }
    // Si algo falla, se responde con error para que Stripe reintente el aviso.
    await suscripcionService.procesarEvento(evento);
    res.json({ recibido: true });
  })
);
