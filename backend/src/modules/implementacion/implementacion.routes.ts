import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middleware/validate.middleware";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requirePermiso } from "../../middleware/rbac.middleware";
import {
  actualizarActividadSchema,
  actualizarDocumentalSchema,
  actualizarPesosSchema,
  actualizarPisoSchema,
  ajustarOlaSchema,
  capturarCorteSchema,
  listarEvidenciasQuerySchema,
} from "./implementacion.validators";
import * as c from "./implementacion.controller";

export const implementacionRouter = Router();
implementacionRouter.use(authMiddleware);

const ver = requirePermiso("IMPLEMENTACION", "VER");
const editar = requirePermiso("IMPLEMENTACION", "EDITAR");
const aprobar = requirePermiso("IMPLEMENTACION", "APROBAR");

implementacionRouter.get("/proyecto", ver, asyncHandler(c.proyecto));
implementacionRouter.get("/dashboard", ver, asyncHandler(c.dashboard));

implementacionRouter.get("/plan", ver, asyncHandler(c.plan));
implementacionRouter.put("/plan/:id", editar, validate(actualizarActividadSchema), asyncHandler(c.actualizarActividad));

implementacionRouter.get("/evidencias", ver, validate(listarEvidenciasQuerySchema, "query"), asyncHandler(c.evidencias));
implementacionRouter.get("/evidencias/export", ver, validate(listarEvidenciasQuerySchema, "query"), asyncHandler(c.exportarChecklist));
implementacionRouter.get("/evidencias/export-piso", ver, validate(listarEvidenciasQuerySchema, "query"), asyncHandler(c.exportarPiso));
implementacionRouter.put("/evidencias/:id/documental", editar, validate(actualizarDocumentalSchema), asyncHandler(c.actualizarDocumental));
implementacionRouter.put("/evidencias/:id/piso", editar, validate(actualizarPisoSchema), asyncHandler(c.actualizarPiso));

implementacionRouter.get("/criticos", ver, asyncHandler(c.criticos));

implementacionRouter.get("/cortes", ver, asyncHandler(c.cortes));
implementacionRouter.put("/cortes/:id", aprobar, validate(capturarCorteSchema), asyncHandler(c.capturarCorte));

implementacionRouter.get("/prelacion", ver, asyncHandler(c.prelacion));
implementacionRouter.get("/prelacion/export", ver, asyncHandler(c.exportarPrelacion));
implementacionRouter.put("/prelacion/ola/:areaId", aprobar, validate(ajustarOlaSchema), asyncHandler(c.ajustarOla));
implementacionRouter.put("/prelacion/pesos", aprobar, validate(actualizarPesosSchema), asyncHandler(c.actualizarPesos));
