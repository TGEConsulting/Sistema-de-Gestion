-- Cobro de suscripciones con Stripe. Solo agrega columnas vacías: no crea nada en
-- Stripe ni cambia el acceso de ninguna empresa.

-- CreateEnum
CREATE TYPE "PeriodoCobro" AS ENUM ('MENSUAL', 'ANUAL');

-- AlterTable
ALTER TABLE "paquetes" ADD COLUMN     "stripeProductId" TEXT;

-- AlterTable
ALTER TABLE "empresas" ADD COLUMN     "stripeCustomerId" TEXT,
ADD COLUMN     "stripeSubscriptionId" TEXT,
ADD COLUMN     "suscripcionEstado" TEXT,
ADD COLUMN     "suscripcionPeriodo" "PeriodoCobro",
ADD COLUMN     "suscripcionVenceEl" TIMESTAMP(3),
ADD COLUMN     "suscripcionCancelaAlFinal" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE UNIQUE INDEX "paquetes_stripeProductId_key" ON "paquetes"("stripeProductId");

-- CreateIndex
CREATE UNIQUE INDEX "empresas_stripeCustomerId_key" ON "empresas"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "empresas_stripeSubscriptionId_key" ON "empresas"("stripeSubscriptionId");
