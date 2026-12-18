-- Módulos y límites de usuarios de los paquetes según el plan de ventas, elegidos
-- por TGE Consulting el 18 de diciembre de 2026. Después se editan desde
-- Plataforma > Paquetes.

-- Límite de usuarios activos por empresa. NULL es "sin límite".
ALTER TABLE "paquetes" ADD COLUMN "limiteUsuarios" INTEGER;

UPDATE "paquetes" SET "limiteUsuarios" = 10 WHERE "id" = 'paq_basico';
UPDATE "paquetes" SET "limiteUsuarios" = 25 WHERE "id" = 'paq_profesional';
-- Integral: usuarios ilimitados (se queda en NULL).

-- Básico: control documental y no conformidades. Personas y roles se queda porque
-- ahí se dan de alta los usuarios del paquete. Sale Tareas y alertas.
DELETE FROM "paquete_secciones"
WHERE "paqueteId" = 'paq_basico' AND "modulo" IN ('COMUNICACIONES');

-- Profesional: Básico más auditorías internas, acciones correctivas (dentro de No
-- conformidades) e indicadores. Salen Objetivos, Riesgos y Tareas y alertas.
DELETE FROM "paquete_secciones"
WHERE "paqueteId" = 'paq_profesional' AND "modulo" IN ('OBJETIVOS', 'RIESGOS', 'COMUNICACIONES');

-- Integral: todas las secciones, sin cambios.

-- Descripciones nuevas, solo donde sigue la del inicio, para no pisar lo que el
-- superadmin ya haya escrito.
UPDATE "paquetes" SET "descripcion" = 'Control documental y no conformidades.'
WHERE "id" = 'paq_basico' AND "descripcion" = 'Control documental, no conformidades, personas y tareas.';

UPDATE "paquetes" SET "descripcion" = 'Básico más auditorías internas, acciones correctivas e indicadores.'
WHERE "id" = 'paq_profesional' AND "descripcion" = 'Básico más objetivos, riesgos, auditorías e indicadores.';
