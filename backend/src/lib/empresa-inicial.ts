import type { ModuloSistema, NivelPermiso, NombreRol } from "@prisma/client";
import { prisma } from "./prisma";
import { MODULOS_SISTEMA } from "./secciones";

// Lo que una empresa nueva necesita para empezar a trabajar: la matriz de permisos
// por rol y los catálogos básicos. Se ejecuta dentro del contexto de esa empresa
// (conEmpresa), así que todo queda sellado con su empresaId.

const APROBAR_AUDITOR = new Set<ModuloSistema>([
  "AUDITORIAS",
  "NO_CONFORMIDADES",
  "DOCUMENTOS",
  "GESTION_CAMBIOS",
  "REQUISITOS",
  "MATRIZ_COMUNICACION",
  "IMPLEMENTACION",
]);
const EDITAR_AUDITOR = new Set<ModuloSistema>(["PROVEEDORES"]);
const EDITAR_RESPONSABLE = new Set<ModuloSistema>([
  "DOCUMENTOS",
  "OBJETIVOS",
  "RIESGOS",
  "NO_CONFORMIDADES",
  "INDICADORES",
  "PROVEEDORES",
  "GESTION_CAMBIOS",
  "REQUISITOS",
  "MATRIZ_COMUNICACION",
  "IMPLEMENTACION",
]);

export function nivelPorDefecto(rol: NombreRol, modulo: ModuloSistema): NivelPermiso {
  switch (rol) {
    case "ADMIN":
      return "APROBAR";
    case "AUDITOR":
      return APROBAR_AUDITOR.has(modulo) ? "APROBAR" : EDITAR_AUDITOR.has(modulo) ? "EDITAR" : "VER";
    case "RESPONSABLE_PROCESO":
      return EDITAR_RESPONSABLE.has(modulo) ? "EDITAR" : "VER";
    default:
      return "VER";
  }
}

export const TIPOS_DOCUMENTO_BASE = ["Política", "Procedimiento", "Instructivo", "Formato", "Registro", "Manual"];
export const CATEGORIAS_RIESGO_BASE = ["Operativo", "Inocuidad", "Calidad", "Legal", "Financiero"];

export async function sembrarDatosBase() {
  const roles = await prisma.rol.findMany();
  await prisma.permisoModulo.createMany({
    data: roles.flatMap((rol) =>
      MODULOS_SISTEMA.map((modulo) => ({ rolId: rol.id, modulo, nivel: nivelPorDefecto(rol.nombre, modulo) }))
    ),
    skipDuplicates: true,
  });
  await prisma.tipoDocumento.createMany({
    data: TIPOS_DOCUMENTO_BASE.map((nombre) => ({ nombre })),
    skipDuplicates: true,
  });
  await prisma.categoriaRiesgo.createMany({
    data: CATEGORIAS_RIESGO_BASE.map((nombre) => ({ nombre })),
    skipDuplicates: true,
  });
}
