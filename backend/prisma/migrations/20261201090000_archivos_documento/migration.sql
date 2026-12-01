-- CreateEnum
CREATE TYPE "TipoArchivoDocumento" AS ENUM ('ORIGINAL', 'PDF');

-- CreateTable
CREATE TABLE "archivos_documento" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "tipo" "TipoArchivoDocumento" NOT NULL,
    "nombre" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "tamano" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "contenido" BYTEA NOT NULL,
    "subidoPorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "archivos_documento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "archivos_documento_versionId_tipo_key" ON "archivos_documento"("versionId", "tipo");

-- AddForeignKey
ALTER TABLE "archivos_documento" ADD CONSTRAINT "archivos_documento_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "versiones_documento"("id") ON DELETE CASCADE ON UPDATE CASCADE;
