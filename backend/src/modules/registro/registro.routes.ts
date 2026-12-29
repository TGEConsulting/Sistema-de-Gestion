import { Router } from "express";
import rateLimit from "express-rate-limit";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middleware/validate.middleware";
import { consultarTokenSchema, solicitarPruebaSchema, verificarSchema } from "./registro.validators";
import * as registroService from "./registro.service";

// Alta por cuenta propia con prueba gratis. Rutas públicas (sin sesión).
export const registroRouter = Router();

// Cada solicitud manda un correo: pocas por correo destino, para que nadie llene la
// bandeja de otra persona. Se cuenta por correo y no por IP porque detrás del proxy
// de Vercel muchas personas pueden compartir la misma IP vista por la app.
const solicitudesLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `prueba:${String(req.body?.email ?? "").trim().toLowerCase()}`,
  message: { error: "Demasiadas solicitudes de prueba. Intenta de nuevo más tarde." },
});

const verificacionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiados intentos. Intenta de nuevo en unos minutos." },
});

registroRouter.get(
  "/disponible",
  asyncHandler(async (_req, res) => {
    res.json(await registroService.disponibilidad());
  })
);

registroRouter.post(
  "/prueba",
  solicitudesLimiter,
  validate(solicitarPruebaSchema),
  asyncHandler(async (req, res) => {
    await registroService.solicitarPrueba(req.body);
    res.status(202).json({ mensaje: "Si el correo es válido, te llegará un enlace para confirmar tu cuenta." });
  })
);

registroRouter.post(
  "/consultar",
  verificacionLimiter,
  validate(consultarTokenSchema),
  asyncHandler(async (req, res) => {
    res.json(await registroService.consultarToken(req.body.token));
  })
);

registroRouter.post(
  "/verificar",
  verificacionLimiter,
  validate(verificarSchema),
  asyncHandler(async (req, res) => {
    res.json(await registroService.verificar(req.body));
  })
);
