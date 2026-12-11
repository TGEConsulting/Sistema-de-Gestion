import { AsyncLocalStorage } from "node:async_hooks";

// Empresa a la que pertenece la operación en curso. La fija el middleware de
// autenticación para cada request (y el cron para cada empresa que recorre); el
// cliente de Prisma la lee para filtrar y sellar todas las consultas.
interface Contexto {
  empresaId: string;
  // Registros creados en esta misma operación. Pertenecen a la empresa del contexto
  // aunque todavía no sean visibles fuera de su transacción.
  creados: Set<string>;
}

const contexto = new AsyncLocalStorage<Contexto>();

// Para un usuario sin empresa: no coincide con ningún registro, así que no ve nada
// y no puede crear nada (falla la llave foránea).
export const SIN_EMPRESA = "__sin_empresa__";

export function conEmpresa<T>(empresaId: string, fn: () => T): T {
  return contexto.run({ empresaId, creados: new Set() }, fn);
}

export function empresaActual(): string | null {
  return contexto.getStore()?.empresaId ?? null;
}

export function registrarCreado(id: unknown) {
  if (typeof id === "string") contexto.getStore()?.creados.add(id);
}

export function fueCreadoEnEstaOperacion(id: string): boolean {
  return contexto.getStore()?.creados.has(id) ?? false;
}
