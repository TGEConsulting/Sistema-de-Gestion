import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination";

export const estadoDocumentalEnum = z.enum(["NO_INICIADO", "EN_ELABORACION", "EN_REVISION", "APROBADO"]);
export const estadoImplementacionEnum = z.enum(["NO_IMPLEMENTADO", "EN_IMPLEMENTACION", "IMPLEMENTADO", "VERIFICADO"]);
export const resultadoEnum = z.enum(["PENDIENTE", "CONFORME", "NC_MENOR", "NC_MAYOR", "NC_CRITICA", "NO_APLICA"]);
export const metodoEnum = z.enum(["OBSERVACION_EN_PISO", "ENTREVISTA", "REVISION_DE_REGISTROS", "MUESTREO_Y_ANALISIS", "SIMULACRO"]);
export const sistemaEnum = z.enum(["INOCUIDAD", "CALIDAD", "AMBIENTE", "SST", "CLIENTE"]);
export const decisionEnum = z.enum(["CERTIFICADA", "CON_RESERVAS", "NO_CERTIFICADA"]);

export const listarEvidenciasQuerySchema = z
  .object({
    areaId: z.string().optional(),
    sistema: sistemaEnum.optional(),
    fase: z.string().optional(),
    estadoDocumental: estadoDocumentalEnum.optional(),
    estadoImplementacion: estadoImplementacionEnum.optional(),
    resultado: resultadoEnum.optional(),
    critico: z.enum(["true", "false"]).optional(),
    q: z.string().optional(),
  })
  .merge(paginationQuerySchema);

export const actualizarDocumentalSchema = z.object({
  estadoDocumental: estadoDocumentalEnum,
  documentoCodigo: z.string().max(200).optional().nullable(),
  fechaReal: z.coerce.date().optional().nullable(),
  observaciones: z.string().max(2000).optional().nullable(),
});

export const actualizarPisoSchema = z.object({
  metodoVerificacion: metodoEnum.optional().nullable(),
  estadoImplementacion: estadoImplementacionEnum,
  resultado: resultadoEnum,
  evidenciaObservada: z.string().max(2000).optional().nullable(),
  fechaVerificacion: z.coerce.date().optional().nullable(),
});

export const actualizarActividadSchema = z.object({
  avance: z.number().int().min(0).max(100).optional(),
  semanaInicio: z.number().int().min(1).optional(),
  semanaFin: z.number().int().min(1).optional(),
  observaciones: z.string().max(2000).optional().nullable(),
});

export const capturarCorteSchema = z.object({
  resultados: z
    .array(
      z.object({
        areaId: z.string(),
        conformidad: z.number().min(0).max(1).optional().nullable(),
        decision: decisionEnum.optional().nullable(),
        observaciones: z.string().max(2000).optional().nullable(),
      })
    )
    .min(1),
});

export const ajustarOlaSchema = z.object({
  ola: z.number().int().min(1).max(3).nullable(),
  motivo: z.string().max(1000).optional().nullable(),
});

export const actualizarPesosSchema = z.object({
  pesos: z.array(z.object({ codigo: z.string(), peso: z.number().int().min(0).max(100) })).min(1),
});

export type ListarEvidenciasQuery = z.infer<typeof listarEvidenciasQuerySchema>;
export type ActualizarDocumentalInput = z.infer<typeof actualizarDocumentalSchema>;
export type ActualizarPisoInput = z.infer<typeof actualizarPisoSchema>;
export type ActualizarActividadInput = z.infer<typeof actualizarActividadSchema>;
export type CapturarCorteInput = z.infer<typeof capturarCorteSchema>;
export type AjustarOlaInput = z.infer<typeof ajustarOlaSchema>;
export type ActualizarPesosInput = z.infer<typeof actualizarPesosSchema>;
