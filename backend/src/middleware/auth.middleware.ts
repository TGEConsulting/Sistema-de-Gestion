import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";
import { prismaGlobal } from "../lib/prisma";
import { SIN_EMPRESA, conEmpresa } from "../lib/empresa-contexto";
import { asyncHandler } from "../utils/asyncHandler";
import { ACCESO_SELECT, empresaSuspendida, pruebaDeEmpresaVencida, seccionesDeAcceso } from "../lib/secciones";
import type { ModuloSistema, NombreRol } from "@prisma/client";

// Con la prueba gratis vencida y sin pagar, la empresa solo entra a su sesión y a
// Suscripción (para contratar). Todo lo demás responde 403 con este código.
const RUTAS_CON_PRUEBA_VENCIDA = ["/api/auth", "/api/suscripcion"];
export const CODIGO_PRUEBA_VENCIDA = "PRUEBA_VENCIDA";

// Contenido del token.
export interface AuthPayload {
  sub: string; // usuarioId
  email: string;
  rol: NombreRol;
  tokenVersion: number;
}

// Lo que cada request conoce del usuario: el token más lo que se lee de la BD en
// cada llamada (empresa y secciones), para que un cambio de paquete o una
// suspensión apliquen de inmediato y no hasta que expire el token.
export interface AuthContext extends AuthPayload {
  esSuperadmin: boolean;
  empresaId: string | null;
  secciones: ModuloSistema[];
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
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
  const usuario = await prismaGlobal.usuario.findUnique({
    where: { id: payload.sub },
    select: { activo: true, deletedAt: true, tokenVersion: true, debeCambiarPassword: true, ...ACCESO_SELECT },
  });

  if (!usuario || usuario.deletedAt || !usuario.activo || usuario.tokenVersion !== payload.tokenVersion) {
    throw AppError.unauthorized("Token inválido o expirado");
  }
  if (empresaSuspendida(usuario)) {
    throw AppError.unauthorized("La cuenta de tu empresa está suspendida");
  }
  if (pruebaDeEmpresaVencida(usuario) && !RUTAS_CON_PRUEBA_VENCIDA.some((ruta) => req.baseUrl.startsWith(ruta))) {
    throw new AppError(403, "La prueba gratis de tu empresa terminó. Contrata un paquete para seguir usando la app.", {
      codigo: CODIGO_PRUEBA_VENCIDA,
    });
  }

  // Contraseña inicial (asignada por un administrador o por la semilla): hasta que el
  // usuario la cambie solo puede ver su perfil, cambiarla o cerrar sesión.
  if (usuario.debeCambiarPassword && !RUTAS_PERMITIDAS_SIN_CAMBIO.has(`${req.method} ${req.baseUrl}${req.path}`)) {
    throw new AppError(403, "Debes cambiar tu contraseña inicial antes de continuar", { code: "PASSWORD_CHANGE_REQUIRED" });
  }

  req.auth = {
    ...payload,
    esSuperadmin: usuario.esSuperadmin,
    empresaId: usuario.empresaId,
    secciones: seccionesDeAcceso(usuario),
  };
  // Todo lo que corra después en este request ve solo los datos de su empresa.
  conEmpresa(usuario.empresaId ?? SIN_EMPRESA, () => next());
});
