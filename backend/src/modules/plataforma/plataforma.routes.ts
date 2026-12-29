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
import { z } from "zod";
import * as pruebasService from "./pruebas.service";
import { DIAS_PRUEBA_MAX, DIAS_PRUEBA_MIN } from "../../lib/prueba";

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

// Prueba gratis: duración, paquete de prueba y altas por cuenta propia.
const ajustesPruebaSchema = z.object({
  diasPrueba: z.coerce.number().int().min(DIAS_PRUEBA_MIN).max(DIAS_PRUEBA_MAX).optional(),
  // null vuelve a "el paquete de nivel más alto".
  paquetePruebaId: z.string().min(1).nullable().optional(),
});
const finPruebaSchema = z.object({ pruebaTerminaEl: z.coerce.date() });

plataformaRouter.get(
  "/prueba/ajustes",
  asyncHandler(async (_req, res) => {
    res.json(await pruebasService.verAjustesPrueba());
  })
);
plataformaRouter.put(
  "/prueba/ajustes",
  validate(ajustesPruebaSchema),
  asyncHandler(async (req, res) => {
    res.json(await pruebasService.actualizarAjustesPrueba(req.body));
  })
);
plataformaRouter.get(
  "/prueba/altas",
  asyncHandler(async (_req, res) => {
    res.json(await pruebasService.listarAltas());
  })
);
plataformaRouter.put(
  "/prueba/altas/:id",
  validate(finPruebaSchema),
  asyncHandler(async (req, res) => {
    res.json(await pruebasService.cambiarFinPrueba(req.params.id, req.body.pruebaTerminaEl));
  })
);
