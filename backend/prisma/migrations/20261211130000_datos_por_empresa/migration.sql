-- Separa los datos por empresa: cada tabla de negocio lleva "empresaId" y los
-- códigos y nombres que eran únicos en todo el sistema pasan a ser únicos por empresa.
-- La matriz de permisos también es por empresa.

-- DropIndex
DROP INDEX "areas_nombre_key";

-- DropIndex
DROP INDEX "categorias_riesgo_nombre_key";

-- DropIndex
DROP INDEX "documentos_codigo_key";

-- DropIndex
DROP INDEX "gestion_cambios_codigo_key";

-- DropIndex
DROP INDEX "no_conformidades_codigo_key";

-- DropIndex
DROP INDEX "permisos_modulo_rolId_modulo_key";

-- DropIndex
DROP INDEX "personas_email_key";

-- DropIndex
DROP INDEX "riesgos_codigo_key";

-- DropIndex
DROP INDEX "tipos_documento_nombre_key";

-- AlterTable
ALTER TABLE "acciones_nc" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "actividades" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "areas" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "auditorias" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "categorias_riesgo" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "checklists" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "documentos" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "documentos_proveedor" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "evaluaciones_proveedor" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "evidencias_lectura" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "gestion_cambios" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "hallazgos" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "indicadores" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "informes_auditoria" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "no_conformidades" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "notificaciones" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "objetivos" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "permisos_modulo" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "personas" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "planes" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "planes_tratamiento_riesgo" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "preguntas_checklist" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "procesos" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "programas_auditoria" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "proveedores" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "puestos" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "registros_indicador" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "riesgos" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "tareas" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "tipos_documento" ADD COLUMN     "empresaId" TEXT;

-- AlterTable
ALTER TABLE "versiones_documento" ADD COLUMN     "empresaId" TEXT;


-- ---------------------------------------------------------------------------
-- Datos existentes: pertenecen a la empresa inicial (la instalación de antes de
-- ser multiempresa). Si hay datos y esa empresa aún no existe, se crea.
-- ---------------------------------------------------------------------------
INSERT INTO "empresas" ("id", "nombre", "paqueteId", "updatedAt")
SELECT 'emp_inicial', 'Productos Lácteos La Quinta', 'paq_integral', CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial')
  AND (EXISTS (SELECT 1 FROM "usuarios") OR EXISTS (SELECT 1 FROM "areas") OR EXISTS (SELECT 1 FROM "permisos_modulo"));

UPDATE "acciones_nc" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "actividades" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "areas" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "auditorias" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "categorias_riesgo" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "checklists" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "documentos" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "documentos_proveedor" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "evaluaciones_proveedor" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "evidencias_lectura" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "gestion_cambios" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "hallazgos" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "indicadores" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "informes_auditoria" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "no_conformidades" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "notificaciones" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "objetivos" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "permisos_modulo" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "personas" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "planes" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "planes_tratamiento_riesgo" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "preguntas_checklist" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "procesos" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "programas_auditoria" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "proveedores" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "puestos" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "registros_indicador" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "riesgos" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "tareas" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "tipos_documento" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;
UPDATE "versiones_documento" SET "empresaId" = 'emp_inicial' WHERE "empresaId" IS NULL;

ALTER TABLE "acciones_nc" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "actividades" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "areas" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "auditorias" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "categorias_riesgo" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "checklists" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "documentos" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "documentos_proveedor" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "evaluaciones_proveedor" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "evidencias_lectura" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "gestion_cambios" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "hallazgos" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "indicadores" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "informes_auditoria" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "no_conformidades" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "notificaciones" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "objetivos" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "permisos_modulo" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "personas" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "planes" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "planes_tratamiento_riesgo" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "preguntas_checklist" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "procesos" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "programas_auditoria" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "proveedores" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "puestos" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "registros_indicador" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "riesgos" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "tareas" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "tipos_documento" ALTER COLUMN "empresaId" SET NOT NULL;
ALTER TABLE "versiones_documento" ALTER COLUMN "empresaId" SET NOT NULL;


-- Sin valor explícito, current_setting falla: ningún registro queda sin empresa.
ALTER TABLE "acciones_nc" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "actividades" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "areas" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "auditorias" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "categorias_riesgo" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "checklists" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "documentos" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "documentos_proveedor" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "evaluaciones_proveedor" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "evidencias_lectura" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "gestion_cambios" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "hallazgos" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "indicadores" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "informes_auditoria" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "no_conformidades" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "notificaciones" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "objetivos" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "permisos_modulo" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "personas" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "planes" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "planes_tratamiento_riesgo" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "preguntas_checklist" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "procesos" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "programas_auditoria" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "proveedores" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "puestos" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "registros_indicador" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "riesgos" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "tareas" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "tipos_documento" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');
ALTER TABLE "versiones_documento" ALTER COLUMN "empresaId" SET DEFAULT current_setting('app.empresa_id');

-- CreateIndex
CREATE INDEX "acciones_nc_empresaId_idx" ON "acciones_nc"("empresaId");

-- CreateIndex
CREATE INDEX "actividades_empresaId_idx" ON "actividades"("empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "areas_empresaId_nombre_key" ON "areas"("empresaId", "nombre");

-- CreateIndex
CREATE INDEX "auditorias_empresaId_idx" ON "auditorias"("empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_riesgo_empresaId_nombre_key" ON "categorias_riesgo"("empresaId", "nombre");

-- CreateIndex
CREATE INDEX "checklists_empresaId_idx" ON "checklists"("empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "documentos_empresaId_codigo_key" ON "documentos"("empresaId", "codigo");

-- CreateIndex
CREATE INDEX "documentos_proveedor_empresaId_idx" ON "documentos_proveedor"("empresaId");

-- CreateIndex
CREATE INDEX "evaluaciones_proveedor_empresaId_idx" ON "evaluaciones_proveedor"("empresaId");

-- CreateIndex
CREATE INDEX "evidencias_lectura_empresaId_idx" ON "evidencias_lectura"("empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "gestion_cambios_empresaId_codigo_key" ON "gestion_cambios"("empresaId", "codigo");

-- CreateIndex
CREATE INDEX "hallazgos_empresaId_idx" ON "hallazgos"("empresaId");

-- CreateIndex
CREATE INDEX "indicadores_empresaId_idx" ON "indicadores"("empresaId");

-- CreateIndex
CREATE INDEX "informes_auditoria_empresaId_idx" ON "informes_auditoria"("empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "no_conformidades_empresaId_codigo_key" ON "no_conformidades"("empresaId", "codigo");

-- CreateIndex
CREATE INDEX "notificaciones_empresaId_idx" ON "notificaciones"("empresaId");

-- CreateIndex
CREATE INDEX "objetivos_empresaId_idx" ON "objetivos"("empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "permisos_modulo_empresaId_rolId_modulo_key" ON "permisos_modulo"("empresaId", "rolId", "modulo");

-- CreateIndex
CREATE UNIQUE INDEX "personas_empresaId_email_key" ON "personas"("empresaId", "email");

-- CreateIndex
CREATE INDEX "planes_empresaId_idx" ON "planes"("empresaId");

-- CreateIndex
CREATE INDEX "planes_tratamiento_riesgo_empresaId_idx" ON "planes_tratamiento_riesgo"("empresaId");

-- CreateIndex
CREATE INDEX "preguntas_checklist_empresaId_idx" ON "preguntas_checklist"("empresaId");

-- CreateIndex
CREATE INDEX "procesos_empresaId_idx" ON "procesos"("empresaId");

-- CreateIndex
CREATE INDEX "programas_auditoria_empresaId_idx" ON "programas_auditoria"("empresaId");

-- CreateIndex
CREATE INDEX "proveedores_empresaId_idx" ON "proveedores"("empresaId");

-- CreateIndex
CREATE INDEX "puestos_empresaId_idx" ON "puestos"("empresaId");

-- CreateIndex
CREATE INDEX "registros_indicador_empresaId_idx" ON "registros_indicador"("empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "riesgos_empresaId_codigo_key" ON "riesgos"("empresaId", "codigo");

-- CreateIndex
CREATE INDEX "tareas_empresaId_idx" ON "tareas"("empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_documento_empresaId_nombre_key" ON "tipos_documento"("empresaId", "nombre");

-- CreateIndex
CREATE INDEX "versiones_documento_empresaId_idx" ON "versiones_documento"("empresaId");

-- AddForeignKey
ALTER TABLE "areas" ADD CONSTRAINT "areas_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "puestos" ADD CONSTRAINT "puestos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "permisos_modulo" ADD CONSTRAINT "permisos_modulo_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personas" ADD CONSTRAINT "personas_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_documento" ADD CONSTRAINT "tipos_documento_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "versiones_documento" ADD CONSTRAINT "versiones_documento_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidencias_lectura" ADD CONSTRAINT "evidencias_lectura_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "objetivos" ADD CONSTRAINT "objetivos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planes" ADD CONSTRAINT "planes_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividades" ADD CONSTRAINT "actividades_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "procesos" ADD CONSTRAINT "procesos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categorias_riesgo" ADD CONSTRAINT "categorias_riesgo_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "riesgos" ADD CONSTRAINT "riesgos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planes_tratamiento_riesgo" ADD CONSTRAINT "planes_tratamiento_riesgo_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "no_conformidades" ADD CONSTRAINT "no_conformidades_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acciones_nc" ADD CONSTRAINT "acciones_nc_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gestion_cambios" ADD CONSTRAINT "gestion_cambios_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programas_auditoria" ADD CONSTRAINT "programas_auditoria_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auditorias" ADD CONSTRAINT "auditorias_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklists" ADD CONSTRAINT "checklists_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preguntas_checklist" ADD CONSTRAINT "preguntas_checklist_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hallazgos" ADD CONSTRAINT "hallazgos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "informes_auditoria" ADD CONSTRAINT "informes_auditoria_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "indicadores" ADD CONSTRAINT "indicadores_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_indicador" ADD CONSTRAINT "registros_indicador_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proveedores" ADD CONSTRAINT "proveedores_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evaluaciones_proveedor" ADD CONSTRAINT "evaluaciones_proveedor_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documentos_proveedor" ADD CONSTRAINT "documentos_proveedor_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tareas" ADD CONSTRAINT "tareas_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

