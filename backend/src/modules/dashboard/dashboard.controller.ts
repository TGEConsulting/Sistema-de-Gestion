import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { seccionesConNivel } from "../../lib/permisos";
import * as dashboardService from "./dashboard.service";

export async function resumen(req: Request, res: Response) {
  if (!req.auth) throw AppError.unauthorized();
  // El resumen solo cuenta lo de las secciones que el rol del usuario puede ver.
  const visibles = await seccionesConNivel(req.auth.rol, req.auth.secciones, "VER");
  const data = await dashboardService.obtenerResumen(req.auth.sub, [...visibles]);
  res.json(data);
}
