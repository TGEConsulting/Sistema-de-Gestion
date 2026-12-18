import { z } from "zod";
import { EstadoEmpresa, ModuloSistema } from "@prisma/client";

const seccionesSchema = z
  .array(z.nativeEnum(ModuloSistema))
  .transform((secciones) => [...new Set(secciones)]);

// Precio en pesos sin IVA. null deja el precio "por definir". Se redondea a centavos
// para que un valor como 29800.004 no termine guardado con más decimales.
export const precioSchema = z
  .number()
  .finite()
  .nonnegative("El precio no puede ser negativo")
  .max(9_999_999_999.99, "El precio es demasiado alto")
  .transform((valor) => Math.round(valor * 100) / 100)
  .nullable();

const notaPrecioSchema = z
  .string()
  .trim()
  .max(160)
  .nullable()
  .transform((nota) => nota || null);

// Usuarios activos por empresa. null es "sin límite".
const limiteUsuariosSchema = z
  .number()
  .int("El límite de usuarios debe ser un número entero")
  .min(1, "El límite de usuarios debe ser al menos 1")
  .max(100_000)
  .nullable();

export const crearPaqueteSchema = z.object({
  nombre: z.string().trim().min(2).max(60),
  descripcion: z.string().trim().max(200).optional(),
  nivel: z.number().int().min(1).max(99),
  secciones: seccionesSchema,
  precioMensual: precioSchema.optional(),
  precioAnual: precioSchema.optional(),
  notaPrecio: notaPrecioSchema.optional(),
  limiteUsuarios: limiteUsuariosSchema.optional(),
});

export const actualizarPaqueteSchema = z.object({
  nombre: z.string().trim().min(2).max(60).optional(),
  descripcion: z.string().trim().max(200).nullable().optional(),
  nivel: z.number().int().min(1).max(99).optional(),
  activo: z.boolean().optional(),
  secciones: seccionesSchema.optional(),
  precioMensual: precioSchema.optional(),
  precioAnual: precioSchema.optional(),
  notaPrecio: notaPrecioSchema.optional(),
  limiteUsuarios: limiteUsuariosSchema.optional(),
});

export const crearEmpresaSchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  razonSocial: z.string().trim().max(160).optional(),
  paqueteId: z.string().min(1),
});

export const actualizarEmpresaSchema = z.object({
  nombre: z.string().trim().min(2).max(120).optional(),
  razonSocial: z.string().trim().max(160).nullable().optional(),
  paqueteId: z.string().min(1).optional(),
  estado: z.nativeEnum(EstadoEmpresa).optional(),
  // Secciones que la empresa debe tener habilitadas; el servidor guarda solo
  // la diferencia contra su paquete.
  secciones: seccionesSchema.optional(),
});

export type CrearPaqueteInput = z.infer<typeof crearPaqueteSchema>;
export type ActualizarPaqueteInput = z.infer<typeof actualizarPaqueteSchema>;
export type CrearEmpresaInput = z.infer<typeof crearEmpresaSchema>;
export type ActualizarEmpresaInput = z.infer<typeof actualizarEmpresaSchema>;
