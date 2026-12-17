-- Precios por escrito en cada paquete (pesos mexicanos, sin IVA).
-- Quedan vacíos: la app muestra "Precio por definir" hasta que el superadmin
-- capture los montos desde Plataforma > Paquetes.

-- AlterTable
ALTER TABLE "paquetes" ADD COLUMN     "precioMensual" DECIMAL(12,2),
ADD COLUMN     "precioAnual" DECIMAL(12,2),
ADD COLUMN     "notaPrecio" TEXT;

-- Un precio no puede ser negativo.
ALTER TABLE "paquetes" ADD CONSTRAINT "paquetes_precioMensual_check" CHECK ("precioMensual" IS NULL OR "precioMensual" >= 0);
ALTER TABLE "paquetes" ADD CONSTRAINT "paquetes_precioAnual_check" CHECK ("precioAnual" IS NULL OR "precioAnual" >= 0);
