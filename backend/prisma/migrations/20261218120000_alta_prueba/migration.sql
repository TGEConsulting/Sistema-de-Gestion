-- Alta por cuenta propia con prueba gratis. Agrega tablas y una columna vacía: no
-- cambia el acceso de ninguna empresa existente (sin fecha de prueba = sin límite).
-- Va después de las 3 migraciones de precios y Stripe (20261213...).

-- CreateEnum
CREATE TYPE "EstadoAltaPrueba" AS ENUM ('PENDIENTE_VERIFICACION', 'VERIFICADA');

-- AlterTable
ALTER TABLE "empresas" ADD COLUMN     "pruebaTerminaEl" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "altas_prueba" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "empresaNombre" TEXT NOT NULL,
    "estado" "EstadoAltaPrueba" NOT NULL DEFAULT 'PENDIENTE_VERIFICACION',
    "tokenHash" TEXT,
    "tokenVenceEl" TIMESTAMP(3),
    "verificadoEl" TIMESTAMP(3),
    "pruebaIniciaEl" TIMESTAMP(3),
    "pruebaTerminaEl" TIMESTAMP(3),
    "diasPrueba" INTEGER,
    "empresaId" TEXT,
    "usuarioId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "altas_prueba_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ajustes_plataforma" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "diasPrueba" INTEGER NOT NULL DEFAULT 14,
    "paquetePruebaId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ajustes_plataforma_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "altas_prueba_email_key" ON "altas_prueba"("email");

-- CreateIndex
CREATE UNIQUE INDEX "altas_prueba_tokenHash_key" ON "altas_prueba"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "altas_prueba_usuarioId_key" ON "altas_prueba"("usuarioId");

-- CreateIndex
CREATE INDEX "altas_prueba_empresaId_idx" ON "altas_prueba"("empresaId");

-- AddForeignKey
ALTER TABLE "altas_prueba" ADD CONSTRAINT "altas_prueba_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "altas_prueba" ADD CONSTRAINT "altas_prueba_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ajustes_plataforma" ADD CONSTRAINT "ajustes_plataforma_paquetePruebaId_fkey" FOREIGN KEY ("paquetePruebaId") REFERENCES "paquetes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Fila única de ajustes con la prueba de 14 días.
INSERT INTO "ajustes_plataforma" ("id", "diasPrueba", "updatedAt") VALUES (1, 14, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
