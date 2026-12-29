-- Separa por empresa las tablas de los módulos de la Norma Integrada (requisitos,
-- matriz de comunicación, implementación 10 meses y archivos de documentos), con el
-- mismo patrón de 20261211130000_datos_por_empresa. Lo ya cargado pasa a 'emp_inicial'
-- (Productos Lácteos La Quinta) cuando esa empresa existe.
-- También habilita las tres secciones nuevas en el paquete Integral.

ALTER TABLE "archivos_documento" ADD COLUMN "empresaId" TEXT;
ALTER TABLE "requisitos" ADD COLUMN "empresaId" TEXT;
ALTER TABLE "comunicacion_interfaces" ADD COLUMN "empresaId" TEXT;
ALTER TABLE "impl_proyectos" ADD COLUMN "empresaId" TEXT;
ALTER TABLE "impl_fases" ADD COLUMN "empresaId" TEXT;
ALTER TABLE "impl_actividades" ADD COLUMN "empresaId" TEXT;
ALTER TABLE "impl_evidencias" ADD COLUMN "empresaId" TEXT;
ALTER TABLE "impl_cortes" ADD COLUMN "empresaId" TEXT;
ALTER TABLE "impl_corte_resultados" ADD COLUMN "empresaId" TEXT;
ALTER TABLE "impl_criterios" ADD COLUMN "empresaId" TEXT;
ALTER TABLE "impl_ajustes_ola" ADD COLUMN "empresaId" TEXT;

-- Datos previos: pertenecen a la empresa inicial (si existe).
UPDATE "archivos_documento" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL AND EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');
UPDATE "requisitos" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL AND EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');
UPDATE "comunicacion_interfaces" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL AND EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');
UPDATE "impl_proyectos" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL AND EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');
UPDATE "impl_fases" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL AND EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');
UPDATE "impl_actividades" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL AND EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');
UPDATE "impl_evidencias" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL AND EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');
UPDATE "impl_cortes" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL AND EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');
UPDATE "impl_corte_resultados" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL AND EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');
UPDATE "impl_criterios" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL AND EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');
UPDATE "impl_ajustes_ola" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL AND EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');

ALTER TABLE "archivos_documento" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "requisitos" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "comunicacion_interfaces" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "impl_proyectos" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "impl_fases" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "impl_actividades" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "impl_evidencias" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "impl_cortes" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "impl_corte_resultados" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "impl_criterios" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "impl_ajustes_ola" ALTER COLUMN "empresaId" SET NOT NULL;

ALTER TABLE "archivos_documento" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "requisitos" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "comunicacion_interfaces" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "impl_proyectos" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "impl_fases" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "impl_actividades" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "impl_evidencias" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "impl_cortes" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "impl_corte_resultados" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "impl_criterios" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "impl_ajustes_ola" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');

CREATE INDEX "archivos_documento_empresaId_idx" ON "archivos_documento"("empresaId");
CREATE INDEX "requisitos_empresaId_idx" ON "requisitos"("empresaId");
CREATE INDEX "comunicacion_interfaces_empresaId_idx" ON "comunicacion_interfaces"("empresaId");
CREATE INDEX "impl_proyectos_empresaId_idx" ON "impl_proyectos"("empresaId");
CREATE INDEX "impl_fases_empresaId_idx" ON "impl_fases"("empresaId");
CREATE INDEX "impl_actividades_empresaId_idx" ON "impl_actividades"("empresaId");
CREATE INDEX "impl_evidencias_empresaId_idx" ON "impl_evidencias"("empresaId");
CREATE INDEX "impl_cortes_empresaId_idx" ON "impl_cortes"("empresaId");
CREATE INDEX "impl_corte_resultados_empresaId_idx" ON "impl_corte_resultados"("empresaId");
CREATE INDEX "impl_criterios_empresaId_idx" ON "impl_criterios"("empresaId");
CREATE INDEX "impl_ajustes_ola_empresaId_idx" ON "impl_ajustes_ola"("empresaId");

ALTER TABLE "archivos_documento" ADD CONSTRAINT "archivos_documento_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "requisitos" ADD CONSTRAINT "requisitos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "comunicacion_interfaces" ADD CONSTRAINT "comunicacion_interfaces_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "impl_proyectos" ADD CONSTRAINT "impl_proyectos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "impl_fases" ADD CONSTRAINT "impl_fases_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "impl_actividades" ADD CONSTRAINT "impl_actividades_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "impl_evidencias" ADD CONSTRAINT "impl_evidencias_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "impl_cortes" ADD CONSTRAINT "impl_cortes_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "impl_corte_resultados" ADD CONSTRAINT "impl_corte_resultados_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "impl_criterios" ADD CONSTRAINT "impl_criterios_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "impl_ajustes_ola" ADD CONSTRAINT "impl_ajustes_ola_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Secciones nuevas en el paquete Integral (el superadmin puede ajustarlas por empresa).
INSERT INTO "paquete_secciones" ("paqueteId", "modulo")
SELECT 'paq_integral', m::"ModuloSistema"
FROM unnest(ARRAY['REQUISITOS', 'MATRIZ_COMUNICACION', 'IMPLEMENTACION']) AS m
WHERE EXISTS (SELECT 1 FROM "paquetes" WHERE "id" = 'paq_integral')
ON CONFLICT DO NOTHING;
