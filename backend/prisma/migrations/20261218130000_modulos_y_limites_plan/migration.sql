-- Módulos y límites de usuarios de los paquetes según el plan de ventas, elegidos
-- por TGE Consulting el 18 de diciembre de 2026 (Tareas y alertas se queda solo en
-- Básico, decisión del 20 de diciembre). Después se editan desde
-- Plataforma > Paquetes.
--
-- Va después de 20261218120000_alta_prueba (PR #5); no depende de ella.
-- Tablas chicas (paquetes, paquete_secciones): sin bloqueos largos.
-- Vuelta atrás: prisma/rollback/20261218130000_modulos_y_limites_plan.down.sql

-- Límite de usuarios activos por empresa. NULL es "sin límite".
ALTER TABLE "paquetes" ADD COLUMN "limiteUsuarios" INTEGER;
ALTER TABLE "paquetes" ADD CONSTRAINT "paquetes_limiteUsuarios_check" CHECK ("limiteUsuarios" IS NULL OR "limiteUsuarios" >= 1);

UPDATE "paquetes" SET "limiteUsuarios" = 10 WHERE "id" = 'paq_basico';
UPDATE "paquetes" SET "limiteUsuarios" = 25 WHERE "id" = 'paq_profesional';
-- Integral: usuarios ilimitados (se queda en NULL).

-- Básico: control documental, no conformidades, personas y roles (ahí se dan de
-- alta los usuarios del paquete) y tareas y alertas. Sin cambios de secciones.

-- Profesional: control documental, no conformidades, personas y roles, auditorías
-- internas, acciones correctivas (dentro de No conformidades) e indicadores. Salen
-- Objetivos, Riesgos y Tareas y alertas (Tareas y alertas queda solo en Básico).
DELETE FROM "paquete_secciones"
WHERE "paqueteId" = 'paq_profesional' AND "modulo" IN ('OBJETIVOS', 'RIESGOS', 'COMUNICACIONES');

-- Integral: todas las secciones, sin cambios.

-- Descripciones nuevas, solo donde sigue la del inicio, para no pisar lo que el
-- superadmin ya haya escrito.
UPDATE "paquetes" SET "descripcion" = 'Control documental, no conformidades, y tareas y alertas.'
WHERE "id" = 'paq_basico' AND "descripcion" = 'Control documental, no conformidades, personas y tareas.';

UPDATE "paquetes" SET "descripcion" = 'Control documental, no conformidades, auditorías internas, acciones correctivas e indicadores.'
WHERE "id" = 'paq_profesional' AND "descripcion" = 'Básico más objetivos, riesgos, auditorías e indicadores.';
