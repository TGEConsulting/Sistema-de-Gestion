import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { AppError } from "../../utils/AppError";
import { subirArchivo, uploadMiddleware } from "../../lib/storage";
import { asyncHandler } from "../../utils/asyncHandler";
import { seccionesConNivel } from "../../lib/permisos";

export const uploadsRouter = Router();

uploadsRouter.use(authMiddleware);

// Subir un archivo solo tiene sentido para adjuntarlo a algo que el usuario puede
// capturar. Un rol que solo consulta (nivel VER en todo) no sube archivos.
uploadsRouter.use(
  asyncHandler(async (req, _res, next) => {
    if (!req.auth) throw AppError.unauthorized();
    const editables = await seccionesConNivel(req.auth.rol, req.auth.secciones, "EDITAR");
    if (editables.size === 0) {
      throw AppError.forbidden("Tu rol no tiene permiso para subir archivos");
    }
    next();
  })
);

uploadsRouter.post(
  "/",
  (req, res, next) => {
    uploadMiddleware(req, res, (err: unknown) => (err ? next(err) : next()));
  },
  asyncHandler(async (req, res) => {
    if (!req.file) throw AppError.badRequest("No se recibió ningún archivo");

    const url = await subirArchivo(req.file);
    res.status(201).json({ url, nombre: req.file.originalname, tamano: req.file.size });
  })
);
