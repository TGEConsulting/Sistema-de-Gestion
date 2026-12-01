import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import type { NombreRol } from "@prisma/client";

export interface AuthPayload {
  sub: string; // usuarioId
  email: string;
  rol: NombreRol;
  tokenVersion: number;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

const RUTAS_PERMITIDAS_SIN_CAMBIO = new Set([
  "GET /api/auth/me",
  "POST /api/auth/cambiar-password",
  "POST /api/auth/logout-all",
]);

export const authMiddleware = asyncHandler(async (req: Request, _res: Response, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw AppError.unauthorized("Falta el token de autenticación");
  }

  const token = header.slice("Bearer ".length);
  let payload: AuthPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as AuthPayload;
  } catch {
    throw AppError.unauthorized("Token inválido o expirado");
  }

  // Se valida contra la BD (no solo la firma) para que desactivar un usuario,
  // cambiar su contraseña o cerrar sesión en todos los dispositivos invalide
  // de inmediato cualquier token ya emitido, en vez de esperar su expiración.
  const usuario = await prisma.usuario.findUnique({
    where: { id: payload.sub },
    select: { activo: true, deletedAt: true, tokenVersion: true, debeCambiarPassword: true },
  });

  if (!usuario || usuario.deletedAt || !usuario.activo || usuario.tokenVersion !== payload.tokenVersion) {
    throw AppError.unauthorized("Token inválido o expirado");
  }

  // Contraseña inicial (asignada por un administrador o por la semilla): hasta que el
  // usuario la cambie solo puede ver su perfil, cambiarla o cerrar sesión.
  if (usuario.debeCambiarPassword && !RUTAS_PERMITIDAS_SIN_CAMBIO.has(`${req.method} ${req.baseUrl}${req.path}`)) {
    throw new AppError(403, "Debes cambiar tu contraseña inicial antes de continuar", { code: "PASSWORD_CHANGE_REQUIRED" });
  }

  req.auth = payload;
  next();
});
