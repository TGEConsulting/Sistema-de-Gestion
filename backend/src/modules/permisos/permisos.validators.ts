import { z } from "zod";
import { ModuloSistema } from "@prisma/client";

const NIVELES = ["NINGUNO", "VER", "EDITAR", "APROBAR"] as const;

export const actualizarMatrizSchema = z.object({
  permisos: z
    .array(
      z.object({
        rolId: z.string().min(1),
        modulo: z.nativeEnum(ModuloSistema),
        nivel: z.enum(NIVELES),
      })
    )
    .min(1),
});
