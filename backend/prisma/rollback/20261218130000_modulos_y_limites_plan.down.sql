-- Vuelta atrás de 20261218130000_modulos_y_limites_plan. Correr a mano, en una
-- transacción, solo si hay que deshacer esta migración. Deja los paquetes como
-- estaban antes (secciones, descripciones) y quita el límite de usuarios.
BEGIN;

INSERT INTO "paquete_secciones" ("paqueteId", "modulo") VALUES
  ('paq_profesional', 'OBJETIVOS'),
  ('paq_profesional', 'RIESGOS'),
  ('paq_profesional', 'COMUNICACIONES')
ON CONFLICT DO NOTHING;

UPDATE "paquetes" SET "descripcion" = 'Control documental, no conformidades, personas y tareas.'
WHERE "id" = 'paq_basico' AND "descripcion" = 'Control documental, no conformidades, y tareas y alertas.';

UPDATE "paquetes" SET "descripcion" = 'Básico más objetivos, riesgos, auditorías e indicadores.'
WHERE "id" = 'paq_profesional' AND "descripcion" = 'Control documental, no conformidades, auditorías internas, acciones correctivas e indicadores.';

ALTER TABLE "paquetes" DROP CONSTRAINT IF EXISTS "paquetes_limiteUsuarios_check";
ALTER TABLE "paquetes" DROP COLUMN IF EXISTS "limiteUsuarios";

DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261218130000_modulos_y_limites_plan';

COMMIT;
