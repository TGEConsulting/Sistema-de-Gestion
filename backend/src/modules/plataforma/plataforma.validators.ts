import { z } from "zod";
import { EstadoEmpresa, ModuloSistema } from "@prisma/client";

const seccionesSchema = z
  .array(z.nativeEnum(ModuloSistema))
  .transform((secciones) => [...new Set(secciones)]);

export const crearPaqueteSchema = z.object({
  nombre: z.string().trim().min(2).max(60),
  descripcion: z.string().trim().max(200).optional(),
  nivel: z.number().int().min(1).max(99),
  secciones: seccionesSchema,
});

export const actualizarPaqueteSchema = z.object({
  nombre: z.string().trim().min(2).max(60).optional(),
  descripcion: z.string().trim().max(200).nullable().optional(),
  nivel: z.number().int().min(1).max(99).optional(),
  activo: z.boolean().optional(),
  secciones: seccionesSchema.optional(),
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
