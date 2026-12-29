import type { EstadoEmpresa, ModuloSistema } from "@prisma/client";
import { pruebaVencida } from "./prueba";

// Las "secciones" que un paquete habilita son los módulos del sistema. Este es el
// orden canónico: se usa para listar, validar y devolver siempre en el mismo orden.
export const MODULOS_SISTEMA: ModuloSistema[] = [
  "DOCUMENTOS",
  "OBJETIVOS",
  "RIESGOS",
  "NO_CONFORMIDADES",
  "AUDITORIAS",
  "INDICADORES",
  "PERSONAS",
  "PROVEEDORES",
  "COMUNICACIONES",
  "GESTION_CAMBIOS",
  "REQUISITOS",
  "MATRIZ_COMUNICACION",
  "IMPLEMENTACION",
];

export interface AjusteSeccion {
  modulo: ModuloSistema;
  habilitada: boolean;
}

/** Secciones efectivas de una empresa: las de su paquete, más o menos sus ajustes. */
export function resolverSecciones(
  delPaquete: ModuloSistema[],
  ajustes: AjusteSeccion[]
): ModuloSistema[] {
  const habilitadas = new Set(delPaquete);
  for (const ajuste of ajustes) {
    if (ajuste.habilitada) habilitadas.add(ajuste.modulo);
    else habilitadas.delete(ajuste.modulo);
  }
  return MODULOS_SISTEMA.filter((modulo) => habilitadas.has(modulo));
}

/** Ajustes que hay que guardar para que la empresa quede exactamente con `deseadas`. */
export function calcularAjustes(
  delPaquete: ModuloSistema[],
  deseadas: ModuloSistema[]
): AjusteSeccion[] {
  return MODULOS_SISTEMA.filter(
    (modulo) => delPaquete.includes(modulo) !== deseadas.includes(modulo)
  ).map((modulo) => ({ modulo, habilitada: deseadas.includes(modulo) }));
}

// Campos del usuario que deciden a qué secciones entra. Se usa como `select` de Prisma
// en el middleware de autenticación y al emitir la sesión.
export const ACCESO_SELECT = {
  esSuperadmin: true,
  empresaId: true,
  empresa: {
    select: {
      id: true,
      nombre: true,
      estado: true,
      pruebaTerminaEl: true,
      suscripcionEstado: true,
      paquete: { select: { secciones: { select: { modulo: true } } } },
      ajustes: { select: { modulo: true, habilitada: true } },
    },
  },
} as const;

export interface AccesoUsuario {
  esSuperadmin: boolean;
  empresaId: string | null;
  empresa: {
    id: string;
    nombre: string;
    estado: EstadoEmpresa;
    // Prueba gratis: opcionales para que los datos armados a mano (pruebas) no cambien.
    pruebaTerminaEl?: Date | null;
    suscripcionEstado?: string | null;
    paquete: { secciones: { modulo: ModuloSistema }[] };
    ajustes: AjusteSeccion[];
  } | null;
}

/**
 * Secciones a las que entra un usuario. El superadmin entra a todas; un usuario sin
 * empresa, de una empresa suspendida o cuya prueba gratis terminó sin pagar, a ninguna.
 */
export function seccionesDeAcceso(usuario: AccesoUsuario): ModuloSistema[] {
  if (usuario.esSuperadmin) return [...MODULOS_SISTEMA];
  if (!usuario.empresa || usuario.empresa.estado !== "ACTIVA") return [];
  if (pruebaVencida(usuario.empresa)) return [];
  return resolverSecciones(
    usuario.empresa.paquete.secciones.map((s) => s.modulo),
    usuario.empresa.ajustes
  );
}

export function empresaSuspendida(usuario: AccesoUsuario): boolean {
  return !usuario.esSuperadmin && usuario.empresa?.estado === "SUSPENDIDA";
}

/** La empresa del usuario terminó su prueba gratis sin pagar. Nunca aplica al superadmin. */
export function pruebaDeEmpresaVencida(usuario: AccesoUsuario): boolean {
  return !usuario.esSuperadmin && Boolean(usuario.empresa && pruebaVencida(usuario.empresa));
}
