import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "La contraseña es requerida"),
});

export const loginGoogleSchema = z.object({
  credential: z.string().min(1, "Falta el token de Google"),
});

// Contraseña nueva: mínimo 10 caracteres con letras y números (política de acceso del SGI).
export const passwordNuevaSchema = z
  .string()
  .min(10, "La contraseña debe tener al menos 10 caracteres")
  .regex(/[A-Za-z]/, "Debe incluir letras")
  .regex(/\d/, "Debe incluir números");

export const cambiarPasswordPropiaSchema = z.object({
  passwordActual: z.string().min(1, "Indica tu contraseña actual"),
  passwordNueva: passwordNuevaSchema,
});

export type CambiarPasswordPropiaInput = z.infer<typeof cambiarPasswordPropiaSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type LoginGoogleInput = z.infer<typeof loginGoogleSchema>;
