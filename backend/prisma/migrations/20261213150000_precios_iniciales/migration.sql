-- Precios iniciales de los tres paquetes de partida (MXN, más IVA), aprobados por
-- TGE Consulting el 13 de diciembre de 2026. Solo se cargan donde el precio sigue
-- vacío, para no pisar lo que el superadmin ya haya capturado. Después se editan
-- desde Plataforma > Paquetes.
UPDATE "paquetes" SET "precioMensual" = 1990.00, "precioAnual" = 19900.00
WHERE "id" = 'paq_basico' AND "precioMensual" IS NULL AND "precioAnual" IS NULL;

UPDATE "paquetes" SET "precioMensual" = 3490.00, "precioAnual" = 34900.00
WHERE "id" = 'paq_profesional' AND "precioMensual" IS NULL AND "precioAnual" IS NULL;

UPDATE "paquetes" SET "precioMensual" = 5490.00, "precioAnual" = 54900.00
WHERE "id" = 'paq_integral' AND "precioMensual" IS NULL AND "precioAnual" IS NULL;
