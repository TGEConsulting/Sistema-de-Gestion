-- CreateEnum
CREATE TYPE "SistemaGestion" AS ENUM ('INOCUIDAD', 'CALIDAD', 'AMBIENTE', 'SST', 'CLIENTE');

-- CreateEnum
CREATE TYPE "ClasificacionNC" AS ENUM ('NC_CRITICA', 'NC_MAYOR', 'NC_MENOR', 'OBSERVACION', 'OPORTUNIDAD_MEJORA');

-- CreateEnum
CREATE TYPE "EstadoDocumentalEvidencia" AS ENUM ('NO_INICIADO', 'EN_ELABORACION', 'EN_REVISION', 'APROBADO');

-- CreateEnum
CREATE TYPE "EstadoImplementacionEvidencia" AS ENUM ('NO_IMPLEMENTADO', 'EN_IMPLEMENTACION', 'IMPLEMENTADO', 'VERIFICADO');

-- CreateEnum
CREATE TYPE "ResultadoVerificacion" AS ENUM ('PENDIENTE', 'CONFORME', 'NC_MENOR', 'NC_MAYOR', 'NC_CRITICA', 'NO_APLICA');

-- CreateEnum
CREATE TYPE "MetodoVerificacion" AS ENUM ('OBSERVACION_EN_PISO', 'ENTREVISTA', 'REVISION_DE_REGISTROS', 'MUESTREO_Y_ANALISIS', 'SIMULACRO');

-- CreateEnum
CREATE TYPE "DecisionCertificacion" AS ENUM ('CERTIFICADA', 'CON_RESERVAS', 'NO_CERTIFICADA');

-- AlterEnum
ALTER TYPE "ModuloSistema" ADD VALUE 'IMPLEMENTACION';

-- AlterTable
ALTER TABLE "no_conformidades" ADD COLUMN     "areaId" TEXT,
ADD COLUMN     "clasificacion" "ClasificacionNC",
ADD COLUMN     "clausula" TEXT,
ADD COLUMN     "sistema" "SistemaGestion";

-- CreateTable
CREATE TABLE "impl_proyectos" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "normaBase" TEXT,
    "fechaInicio" TIMESTAMP(3) NOT NULL,
    "semanas" INTEGER NOT NULL DEFAULT 44,
    "pesoDocumental" DOUBLE PRECISION NOT NULL DEFAULT 0.4,
    "parametros" JSONB NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "impl_proyectos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "impl_fases" (
    "id" TEXT NOT NULL,
    "proyectoId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "orden" INTEGER NOT NULL,

    CONSTRAINT "impl_fases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "impl_actividades" (
    "id" TEXT NOT NULL,
    "proyectoId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "faseId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "lideraAreaId" TEXT NOT NULL,
    "participa" TEXT,
    "autorizaAreaId" TEXT,
    "entregable" TEXT,
    "clausulas" TEXT,
    "semanaInicio" INTEGER NOT NULL,
    "semanaFin" INTEGER NOT NULL,
    "avance" INTEGER NOT NULL DEFAULT 0,
    "observaciones" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "impl_actividades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "impl_evidencias" (
    "id" TEXT NOT NULL,
    "proyectoId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "clausula" TEXT NOT NULL,
    "capitulo" TEXT,
    "tituloClausula" TEXT,
    "evidencia" TEXT NOT NULL,
    "sistema" "SistemaGestion" NOT NULL,
    "lideraAreaId" TEXT NOT NULL,
    "participa" TEXT,
    "autorizaAreaId" TEXT,
    "critico" BOOLEAN NOT NULL DEFAULT false,
    "actividadId" TEXT,
    "documentoCodigo" TEXT,
    "estadoDocumental" "EstadoDocumentalEvidencia" NOT NULL DEFAULT 'NO_INICIADO',
    "fechaReal" TIMESTAMP(3),
    "observaciones" TEXT,
    "metodoVerificacion" "MetodoVerificacion",
    "estadoImplementacion" "EstadoImplementacionEvidencia" NOT NULL DEFAULT 'NO_IMPLEMENTADO',
    "resultado" "ResultadoVerificacion" NOT NULL DEFAULT 'PENDIENTE',
    "evidenciaObservada" TEXT,
    "verificadorId" TEXT,
    "fechaVerificacion" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "impl_evidencias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "impl_cortes" (
    "id" TEXT NOT NULL,
    "proyectoId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "hito" TEXT,

    CONSTRAINT "impl_cortes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "impl_corte_resultados" (
    "id" TEXT NOT NULL,
    "corteId" TEXT NOT NULL,
    "areaId" TEXT NOT NULL,
    "conformidad" DOUBLE PRECISION,
    "decision" "DecisionCertificacion",
    "observaciones" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "impl_corte_resultados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "impl_criterios" (
    "id" TEXT NOT NULL,
    "proyectoId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "dimension" TEXT NOT NULL,
    "descripcion" TEXT,
    "calculo" TEXT,
    "peso" INTEGER NOT NULL,

    CONSTRAINT "impl_criterios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "impl_ajustes_ola" (
    "id" TEXT NOT NULL,
    "proyectoId" TEXT NOT NULL,
    "areaId" TEXT NOT NULL,
    "ola" INTEGER,
    "motivo" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "impl_ajustes_ola_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "impl_fases_proyectoId_codigo_key" ON "impl_fases"("proyectoId", "codigo");

-- CreateIndex
CREATE UNIQUE INDEX "impl_actividades_proyectoId_numero_key" ON "impl_actividades"("proyectoId", "numero");

-- CreateIndex
CREATE INDEX "impl_evidencias_lideraAreaId_idx" ON "impl_evidencias"("lideraAreaId");

-- CreateIndex
CREATE INDEX "impl_evidencias_sistema_idx" ON "impl_evidencias"("sistema");

-- CreateIndex
CREATE UNIQUE INDEX "impl_evidencias_proyectoId_numero_key" ON "impl_evidencias"("proyectoId", "numero");

-- CreateIndex
CREATE UNIQUE INDEX "impl_cortes_proyectoId_numero_key" ON "impl_cortes"("proyectoId", "numero");

-- CreateIndex
CREATE UNIQUE INDEX "impl_corte_resultados_corteId_areaId_key" ON "impl_corte_resultados"("corteId", "areaId");

-- CreateIndex
CREATE UNIQUE INDEX "impl_criterios_proyectoId_codigo_key" ON "impl_criterios"("proyectoId", "codigo");

-- CreateIndex
CREATE UNIQUE INDEX "impl_ajustes_ola_proyectoId_areaId_key" ON "impl_ajustes_ola"("proyectoId", "areaId");

-- CreateIndex
CREATE INDEX "no_conformidades_areaId_idx" ON "no_conformidades"("areaId");

-- AddForeignKey
ALTER TABLE "no_conformidades" ADD CONSTRAINT "no_conformidades_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_fases" ADD CONSTRAINT "impl_fases_proyectoId_fkey" FOREIGN KEY ("proyectoId") REFERENCES "impl_proyectos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_actividades" ADD CONSTRAINT "impl_actividades_proyectoId_fkey" FOREIGN KEY ("proyectoId") REFERENCES "impl_proyectos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_actividades" ADD CONSTRAINT "impl_actividades_faseId_fkey" FOREIGN KEY ("faseId") REFERENCES "impl_fases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_actividades" ADD CONSTRAINT "impl_actividades_lideraAreaId_fkey" FOREIGN KEY ("lideraAreaId") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_actividades" ADD CONSTRAINT "impl_actividades_autorizaAreaId_fkey" FOREIGN KEY ("autorizaAreaId") REFERENCES "areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_evidencias" ADD CONSTRAINT "impl_evidencias_proyectoId_fkey" FOREIGN KEY ("proyectoId") REFERENCES "impl_proyectos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_evidencias" ADD CONSTRAINT "impl_evidencias_lideraAreaId_fkey" FOREIGN KEY ("lideraAreaId") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_evidencias" ADD CONSTRAINT "impl_evidencias_autorizaAreaId_fkey" FOREIGN KEY ("autorizaAreaId") REFERENCES "areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_evidencias" ADD CONSTRAINT "impl_evidencias_actividadId_fkey" FOREIGN KEY ("actividadId") REFERENCES "impl_actividades"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_evidencias" ADD CONSTRAINT "impl_evidencias_verificadorId_fkey" FOREIGN KEY ("verificadorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_cortes" ADD CONSTRAINT "impl_cortes_proyectoId_fkey" FOREIGN KEY ("proyectoId") REFERENCES "impl_proyectos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_corte_resultados" ADD CONSTRAINT "impl_corte_resultados_corteId_fkey" FOREIGN KEY ("corteId") REFERENCES "impl_cortes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_corte_resultados" ADD CONSTRAINT "impl_corte_resultados_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_criterios" ADD CONSTRAINT "impl_criterios_proyectoId_fkey" FOREIGN KEY ("proyectoId") REFERENCES "impl_proyectos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_ajustes_ola" ADD CONSTRAINT "impl_ajustes_ola_proyectoId_fkey" FOREIGN KEY ("proyectoId") REFERENCES "impl_proyectos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impl_ajustes_ola" ADD CONSTRAINT "impl_ajustes_ola_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

