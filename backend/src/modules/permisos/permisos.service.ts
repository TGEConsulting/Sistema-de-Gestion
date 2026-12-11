import type { ModuloSistema, NivelPermiso } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { MODULOS_SISTEMA as MODULOS } from "../../lib/secciones";
import { empresaActual } from "../../lib/empresa-contexto";
import { AppError } from "../../utils/AppError";

function empresaDelRequest(): string {
  const empresaId = empresaActual();
  if (!empresaId) throw AppError.unauthorized();
  return empresaId;
}

export async function obtenerMatriz() {
  const roles = await prisma.rol.findMany({
    // Rol es global; su matriz es por empresa, así que se filtra la relación aquí
    // (el filtro automático no alcanza a las relaciones incluidas).
    include: { permisosModulo: { where: { empresaId: empresaDelRequest() } } },
    orderBy: { nombre: "asc" },
  });

  return roles.map((rol) => ({
    rolId: rol.id,
    rol: rol.nombre,
    permisos: MODULOS.map((modulo) => {
      const existente = rol.permisosModulo.find((p) => p.modulo === modulo);
      return { modulo, nivel: existente?.nivel ?? ("NINGUNO" as NivelPermiso) };
    }),
  }));
}

export async function actualizarMatriz(
  permisos: Array<{ rolId: string; modulo: ModuloSistema; nivel: NivelPermiso }>
) {
  await prisma.$transaction(
    permisos.map((permiso) =>
      prisma.permisoModulo.upsert({
        where: {
          empresaId_rolId_modulo: { empresaId: empresaDelRequest(), rolId: permiso.rolId, modulo: permiso.modulo },
        },
        update: { nivel: permiso.nivel },
        create: permiso,
      })
    )
  );
  return obtenerMatriz();
}
