-- Empresas, paquetes y secciones (plataforma multiempresa).

-- CreateEnum
CREATE TYPE "EstadoEmpresa" AS ENUM ('ACTIVA', 'SUSPENDIDA');

-- AlterTable
ALTER TABLE "usuarios" ADD COLUMN     "empresaId" TEXT,
ADD COLUMN     "esSuperadmin" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "paquetes" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "nivel" INTEGER NOT NULL DEFAULT 1,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "paquetes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paquete_secciones" (
    "paqueteId" TEXT NOT NULL,
    "modulo" "ModuloSistema" NOT NULL,

    CONSTRAINT "paquete_secciones_pkey" PRIMARY KEY ("paqueteId","modulo")
);

-- CreateTable
CREATE TABLE "empresas" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "razonSocial" TEXT,
    "estado" "EstadoEmpresa" NOT NULL DEFAULT 'ACTIVA',
    "paqueteId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "empresas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "empresa_secciones" (
    "empresaId" TEXT NOT NULL,
    "modulo" "ModuloSistema" NOT NULL,
    "habilitada" BOOLEAN NOT NULL,

    CONSTRAINT "empresa_secciones_pkey" PRIMARY KEY ("empresaId","modulo")
);

-- CreateIndex
CREATE UNIQUE INDEX "paquetes_nombre_key" ON "paquetes"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "empresas_nombre_key" ON "empresas"("nombre");

-- CreateIndex
CREATE INDEX "usuarios_empresaId_idx" ON "usuarios"("empresaId");

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paquete_secciones" ADD CONSTRAINT "paquete_secciones_paqueteId_fkey" FOREIGN KEY ("paqueteId") REFERENCES "paquetes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "empresas" ADD CONSTRAINT "empresas_paqueteId_fkey" FOREIGN KEY ("paqueteId") REFERENCES "paquetes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "empresa_secciones" ADD CONSTRAINT "empresa_secciones_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------
-- Datos iniciales
-- ---------------------------------------------------------------------------
-- Tres paquetes de partida. El superadmin puede renombrarlos, cambiar sus
-- secciones o crear otros desde la pantalla de Plataforma.
INSERT INTO "paquetes" ("id", "nombre", "descripcion", "nivel", "updatedAt") VALUES
  ('paq_basico', 'Básico', 'Control documental, no conformidades, personas y tareas.', 1, CURRENT_TIMESTAMP),
  ('paq_profesional', 'Profesional', 'Básico más objetivos, riesgos, auditorías e indicadores.', 2, CURRENT_TIMESTAMP),
  ('paq_integral', 'Integral', 'Todas las secciones del sistema.', 3, CURRENT_TIMESTAMP);

INSERT INTO "paquete_secciones" ("paqueteId", "modulo") VALUES
  ('paq_basico', 'DOCUMENTOS'),
  ('paq_basico', 'NO_CONFORMIDADES'),
  ('paq_basico', 'PERSONAS'),
  ('paq_basico', 'COMUNICACIONES'),
  ('paq_profesional', 'DOCUMENTOS'),
  ('paq_profesional', 'OBJETIVOS'),
  ('paq_profesional', 'RIESGOS'),
  ('paq_profesional', 'NO_CONFORMIDADES'),
  ('paq_profesional', 'AUDITORIAS'),
  ('paq_profesional', 'INDICADORES'),
  ('paq_profesional', 'PERSONAS'),
  ('paq_profesional', 'COMUNICACIONES'),
  ('paq_integral', 'DOCUMENTOS'),
  ('paq_integral', 'OBJETIVOS'),
  ('paq_integral', 'RIESGOS'),
  ('paq_integral', 'NO_CONFORMIDADES'),
  ('paq_integral', 'AUDITORIAS'),
  ('paq_integral', 'INDICADORES'),
  ('paq_integral', 'PERSONAS'),
  ('paq_integral', 'PROVEEDORES'),
  ('paq_integral', 'COMUNICACIONES'),
  ('paq_integral', 'GESTION_CAMBIOS');

-- Si la base ya tiene usuarios (la instalación que había antes de ser multiempresa),
-- se agrupan en una primera empresa con el paquete Integral para que nadie pierda
-- acceso. En una base vacía no se crea nada.
INSERT INTO "empresas" ("id", "nombre", "paqueteId", "updatedAt")
SELECT 'emp_inicial', 'Productos Lácteos La Quinta', 'paq_integral', CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "usuarios");

UPDATE "usuarios" SET "empresaId" = 'emp_inicial'
WHERE EXISTS (SELECT 1 FROM "empresas" WHERE "id" = 'emp_inicial');
