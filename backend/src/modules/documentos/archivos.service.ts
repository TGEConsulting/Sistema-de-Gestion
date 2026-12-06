import crypto from "node:crypto";
import type { TipoArchivoDocumento } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

/** Tipos que el navegador puede mostrar en un popup (iframe) sin convertir. */
const MIME_VISIBLES = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);

export const SELECT_ARCHIVO_META = {
  id: true,
  tipo: true,
  nombre: true,
  mime: true,
  tamano: true,
  sha256: true,
  createdAt: true,
} as const;

async function versionDestino(documentoId: string) {
  const documento = await prisma.documento.findFirst({
    where: { id: documentoId, deletedAt: null },
    include: { versiones: { orderBy: { numeroVersion: "desc" }, take: 1 } },
  });
  if (!documento) throw AppError.notFound("Documento no encontrado");
  const version =
    (documento.versionVigenteId
      ? await prisma.versionDocumento.findUnique({ where: { id: documento.versionVigenteId } })
      : null) ?? documento.versiones[0];
  if (!version) throw AppError.badRequest("El documento no tiene versiones");
  return { documento, version };
}

/**
 * Guarda (o reemplaza) el archivo ORIGINAL y/o el PDF de consulta de la versión
 * vigente del documento. Idempotente: el mismo contenido (sha256) no se vuelve a escribir.
 */
export async function guardarArchivos(
  documentoId: string,
  archivos: { tipo: TipoArchivoDocumento; file: Express.Multer.File }[],
  usuarioId: string
) {
  if (archivos.length === 0) throw AppError.badRequest("No se recibió ningún archivo");
  const { version } = await versionDestino(documentoId);
  const guardados = [];
  for (const { tipo, file } of archivos) {
    if (tipo === "PDF" && file.mimetype !== "application/pdf") {
      throw AppError.badRequest("La vista de consulta debe ser un PDF");
    }
    const sha256 = crypto.createHash("sha256").update(file.buffer).digest("hex");
    const existente = await prisma.archivoDocumento.findUnique({
      where: { versionId_tipo: { versionId: version.id, tipo } },
      select: { id: true, sha256: true },
    });
    if (existente?.sha256 === sha256) {
      guardados.push({ tipo, nombre: file.originalname, tamano: file.size, sinCambios: true });
      continue;
    }
    const data = {
      nombre: file.originalname,
      mime: file.mimetype,
      tamano: file.size,
      sha256,
      contenido: file.buffer,
      subidoPorId: usuarioId,
    };
    await prisma.archivoDocumento.upsert({
      where: { versionId_tipo: { versionId: version.id, tipo } },
      update: data,
      create: { versionId: version.id, tipo, ...data },
    });
    guardados.push({ tipo, nombre: file.originalname, tamano: file.size, sinCambios: false });
  }
  return { versionId: version.id, numeroVersion: version.numeroVersion, archivos: guardados };
}

/** Archivo para VER en popup: el PDF de consulta o, si el original ya es visible (pdf/imagen), el original. */
export async function archivoParaVer(documentoId: string) {
  const { version } = await versionDestino(documentoId);
  const archivos = await prisma.archivoDocumento.findMany({ where: { versionId: version.id } });
  const pdf = archivos.find((a) => a.tipo === "PDF");
  if (pdf) return pdf;
  const original = archivos.find((a) => a.tipo === "ORIGINAL");
  if (original && MIME_VISIBLES.has(original.mime)) return original;
  throw AppError.notFound(
    original
      ? "Este documento no tiene vista de consulta (PDF); solicita el original a quien tenga permiso de edición"
      : "Este documento aún no tiene archivo cargado"
  );
}

/** Archivo ORIGINAL para DESCARGAR (requiere permiso EDITAR). */
export async function archivoParaDescargar(documentoId: string) {
  const { version } = await versionDestino(documentoId);
  const original = await prisma.archivoDocumento.findUnique({
    where: { versionId_tipo: { versionId: version.id, tipo: "ORIGINAL" } },
  });
  if (!original) throw AppError.notFound("Este documento aún no tiene archivo original cargado");
  return original;
}
