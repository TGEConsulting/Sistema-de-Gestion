import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import * as plataformaService from "./plataforma.service";

// Lista pública de paquetes con sus precios por escrito, para la página de inicio.
// No requiere sesión y es solo de lectura: crear, editar precios o cambiar secciones
// sigue siendo exclusivo del superadmin en /api/plataforma.
export const paquetesPublicosRouter = Router();

paquetesPublicosRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.json(await plataformaService.listarPaquetesPublicos());
  })
);
