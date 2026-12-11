import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middleware/validate.middleware";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireSuperadmin } from "../../middleware/rbac.middleware";
import {
  actualizarEmpresaSchema,
  actualizarPaqueteSchema,
  crearEmpresaSchema,
  crearPaqueteSchema,
} from "./plataforma.validators";
import * as plataformaController from "./plataforma.controller";

// Administración de la plataforma: empresas, paquetes y las secciones que habilitan.
// Solo para el superadmin; el ADMIN de una empresa no entra aquí.
export const plataformaRouter = Router();

plataformaRouter.use(authMiddleware);
plataformaRouter.use(requireSuperadmin);

plataformaRouter.get("/paquetes", asyncHandler(plataformaController.listarPaquetes));
plataformaRouter.post(
  "/paquetes",
  validate(crearPaqueteSchema),
  asyncHandler(plataformaController.crearPaquete)
);
plataformaRouter.put(
  "/paquetes/:id",
  validate(actualizarPaqueteSchema),
  asyncHandler(plataformaController.actualizarPaquete)
);
plataformaRouter.delete("/paquetes/:id", asyncHandler(plataformaController.eliminarPaquete));

plataformaRouter.get("/empresas", asyncHandler(plataformaController.listarEmpresas));
plataformaRouter.post(
  "/empresas",
  validate(crearEmpresaSchema),
  asyncHandler(plataformaController.crearEmpresa)
);
plataformaRouter.put(
  "/empresas/:id",
  validate(actualizarEmpresaSchema),
  asyncHandler(plataformaController.actualizarEmpresa)
);
