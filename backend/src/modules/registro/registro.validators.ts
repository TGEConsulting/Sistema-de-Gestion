import { z } from "zod";
import { normalizarTelefono } from "../../lib/prueba";

export const solicitarPruebaSchema = z.object({
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(120),
  empresa: z.string().trim().min(2, "Escribe el nombre de tu empresa").max(120),
  email: z.string().trim().toLowerCase().email("Correo inválido").max(200),
  telefono: z
    .string()
    .max(30)
    .transform((valor, ctx) => {
      const limpio = normalizarTelefono(valor);
      if (!limpio) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Escribe un teléfono de 10 dígitos (con lada)" });
        return z.NEVER;
      }
      return limpio;
    }),
  // Campo trampa para bots: la persona no lo ve, así que debe llegar vacío.
  sitioWeb: z.string().max(0).optional(),
});

const token = z.string().min(20).max(200);

export const consultarTokenSchema = z.object({ token });

export const verificarSchema = z.object({
  token,
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(200),
});

export type SolicitarPruebaInput = z.infer<typeof solicitarPruebaSchema>;
export type VerificarInput = z.infer<typeof verificarSchema>;
