import type { ModuloSistema, NivelPermiso, NombreRol } from "@prisma/client";
import { prisma } from "./prisma";

const ORDEN_NIVEL: Record<NivelPermiso, number> = {
  NINGUNO: 0,
  VER: 1,
  EDITAR: 2,
  APROBAR: 3,
};

export async function obtenerNivel(rolNombre: NombreRol, modulo: ModuloSistema): Promise<NivelPermiso> {
  if (rolNombre === "ADMIN") return "APROBAR";

  const permiso = await prisma.permisoModulo.findFirst({
    where: { modulo, rol: { nombre: rolNombre } },
  });
  return permiso?.nivel ?? "NINGUNO";
}

export function cumpleNivel(nivelActual: NivelPermiso, nivelMinimo: NivelPermiso): boolean {
  return ORDEN_NIVEL[nivelActual] >= ORDEN_NIVEL[nivelMinimo];
}

/**
 * Secciones en las que un rol alcanza `nivelMinimo`, de entre las que la empresa tiene
 * habilitadas. Aplica la misma regla que `requirePermiso`, pero para varias secciones
 * con una sola consulta (búsqueda global, tablero, subida de archivos).
 */
export async function seccionesConNivel(
  rolNombre: NombreRol,
  secciones: ModuloSistema[],
  nivelMinimo: NivelPermiso
): Promise<Set<ModuloSistema>> {
  if (rolNombre === "ADMIN") return new Set(secciones);

  const permisos = await prisma.permisoModulo.findMany({
    where: { modulo: { in: secciones }, rol: { nombre: rolNombre } },
    select: { modulo: true, nivel: true },
  });
  return new Set(
    permisos.filter((p) => cumpleNivel(p.nivel, nivelMinimo)).map((p) => p.modulo)
  );
}
