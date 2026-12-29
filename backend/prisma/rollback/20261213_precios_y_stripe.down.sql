-- Vuelta atrás de las 3 migraciones del PR #2, en orden inverso:
-- 20261213150000_precios_iniciales, 20261213140000_stripe_suscripciones,
-- 20261213120000_precios_paquetes. Correr a mano solo si hay que deshacerlas, y
-- antes deshacer las migraciones posteriores. Borra precios capturados y los
-- vínculos con Stripe (modo de prueba): respaldar antes.
BEGIN;

-- 20261213140000_stripe_suscripciones
DROP INDEX IF EXISTS "empresas_stripeSubscriptionId_key";
DROP INDEX IF EXISTS "empresas_stripeCustomerId_key";
DROP INDEX IF EXISTS "paquetes_stripeProductId_key";
ALTER TABLE "empresas"
  DROP COLUMN IF EXISTS "stripeCustomerId",
  DROP COLUMN IF EXISTS "stripeSubscriptionId",
  DROP COLUMN IF EXISTS "suscripcionEstado",
  DROP COLUMN IF EXISTS "suscripcionPeriodo",
  DROP COLUMN IF EXISTS "suscripcionVenceEl",
  DROP COLUMN IF EXISTS "suscripcionCancelaAlFinal";
ALTER TABLE "paquetes" DROP COLUMN IF EXISTS "stripeProductId";
DROP TYPE IF EXISTS "PeriodoCobro";

-- 20261213120000_precios_paquetes (20261213150000_precios_iniciales solo llenó estas columnas)
ALTER TABLE "paquetes" DROP CONSTRAINT IF EXISTS "paquetes_precioMensual_check";
ALTER TABLE "paquetes" DROP CONSTRAINT IF EXISTS "paquetes_precioAnual_check";
ALTER TABLE "paquetes"
  DROP COLUMN IF EXISTS "precioMensual",
  DROP COLUMN IF EXISTS "precioAnual",
  DROP COLUMN IF EXISTS "notaPrecio";

DELETE FROM "_prisma_migrations" WHERE "migration_name" IN (
  '20261213150000_precios_iniciales',
  '20261213140000_stripe_suscripciones',
  '20261213120000_precios_paquetes'
);

COMMIT;
