import { Prisma, PrismaClient } from "@prisma/client";

function adaptadorNeon() {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { Pool, neonConfig } = require("@neondatabase/serverless");
  const { PrismaNeon } = require("@prisma/adapter-neon");
  neonConfig.webSocketConstructor = require("ws");
  /* eslint-enable @typescript-eslint/no-require-imports */
  return new PrismaNeon(new Pool({ connectionString: process.env.DATABASE_URL }));
}
import { AppError } from "../utils/AppError";
import { empresaActual, fueCreadoEnEstaOperacion, registrarCreado } from "./empresa-contexto";

// ---------------------------------------------------------------------------
// Separación de datos por empresa
// ---------------------------------------------------------------------------
// Toda consulta a una tabla de negocio hecha dentro de un contexto de empresa
// (ver empresa-contexto.ts) se filtra por esa empresa, y todo registro que se crea
// queda sellado con ella. Además se rechaza cualquier referencia (llave foránea o
// `connect`) a un registro de otra empresa. Así ningún servicio tiene que recordar
// filtrar a mano.
//
// Sin contexto (inicio de sesión, cron antes de elegir empresa, semilla, scripts)
// no se filtra: esos caminos usan `prismaGlobal` o fijan la empresa explícitamente.

type Modelo = (typeof Prisma.dmmf.datamodel.models)[number];

const MODELOS = new Map<string, Modelo>(Prisma.dmmf.datamodel.models.map((m) => [m.name, m]));

// Tablas de la plataforma que tienen empresaId pero las administra el superadmin
// para cualquier empresa: no se filtran por la empresa del usuario.
const MODELOS_PLATAFORMA = new Set(["EmpresaSeccion", "AltaPrueba"]);

// Tablas que pertenecen a una empresa: las que tienen columna empresaId.
const MODELOS_EMPRESA = new Set(
  [...MODELOS.values()]
    .filter((m) => !MODELOS_PLATAFORMA.has(m.name))
    .filter((m) => m.fields.some((f) => f.name === "empresaId" && f.kind === "scalar"))
    .map((m) => m.name)
);

const OPERACIONES_CON_WHERE = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "delete",
  "deleteMany",
  "upsert",
]);

function delegado(cliente: PrismaClient, modelo: string) {
  const nombre = modelo.charAt(0).toLowerCase() + modelo.slice(1);
  return (cliente as unknown as Record<string, { count: (args: unknown) => Promise<number> }>)[nombre];
}

type Pendiente = { modelo: string; id: string; campo: string };

/**
 * Prepara `data` de una escritura sobre `modelo`: sella empresaId en lo que se crea
 * (también en creaciones anidadas), impide cambiarlo, y junta las referencias a
 * otras tablas de empresa para validarlas.
 */
function prepararData(
  modelo: string,
  data: Record<string, unknown>,
  empresaId: string,
  esCreacion: boolean,
  pendientes: Pendiente[]
) {
  const info = MODELOS.get(modelo);
  if (!info || !data || typeof data !== "object") return;

  if (MODELOS_EMPRESA.has(modelo)) {
    if (esCreacion) {
      data.empresaId = empresaId;
    } else {
      delete data.empresaId;
    }
    // Una relación `empresa: { connect }` no se permite: la empresa la fija el servidor.
    delete data.empresa;
  }

  for (const campo of info.fields) {
    if (!(campo.name in data)) continue;
    const valor = data[campo.name];

    // Llave foránea escrita como escalar (p. ej. responsableId).
    if (campo.kind === "scalar") {
      const relacion = info.fields.find(
        (f) => f.kind === "object" && f.relationFromFields?.length === 1 && f.relationFromFields[0] === campo.name
      );
      if (relacion && MODELOS_EMPRESA.has(relacion.type) && relacion.type !== "Empresa") {
        if (typeof valor === "string") pendientes.push({ modelo: relacion.type, id: valor, campo: campo.name });
      }
      continue;
    }

    if (campo.kind !== "object" || !MODELOS_EMPRESA.has(campo.type) || !valor || typeof valor !== "object") {
      continue;
    }
    const destino = campo.type;
    const op = valor as Record<string, unknown>;
    const lista = <T>(v: T | T[]) => (Array.isArray(v) ? v : [v]);

    if (op.create) for (const d of lista(op.create)) prepararData(destino, d as Record<string, unknown>, empresaId, true, pendientes);
    if (op.createMany && typeof op.createMany === "object") {
      for (const d of lista((op.createMany as { data: unknown }).data)) {
        prepararData(destino, d as Record<string, unknown>, empresaId, true, pendientes);
      }
    }
    if (op.connectOrCreate) {
      for (const c of lista(op.connectOrCreate) as Record<string, Record<string, unknown>>[]) {
        c.where = { ...c.where, empresaId };
        prepararData(destino, c.create, empresaId, true, pendientes);
      }
    }
    if (op.connect) {
      for (const c of lista(op.connect) as Record<string, unknown>[]) {
        if (typeof c.id === "string") pendientes.push({ modelo: destino, id: c.id, campo: campo.name });
        else c.empresaId = empresaId;
      }
    }
    if (op.update) {
      for (const u of lista(op.update) as Record<string, unknown>[]) {
        const datos = ("data" in u ? u.data : u) as Record<string, unknown>;
        prepararData(destino, datos, empresaId, false, pendientes);
      }
    }
    if (op.upsert) {
      for (const u of lista(op.upsert) as Record<string, Record<string, unknown>>[]) {
        prepararData(destino, u.create, empresaId, true, pendientes);
        prepararData(destino, u.update, empresaId, false, pendientes);
      }
    }
  }
}

async function validarReferencias(cliente: PrismaClient, empresaId: string, pendientes: Pendiente[]) {
  for (const p of pendientes) {
    // Lo creado en esta misma operación (p. ej. dentro de la transacción en curso) ya
    // es de esta empresa, y aún no se ve desde fuera de la transacción.
    if (fueCreadoEnEstaOperacion(p.id)) continue;
    const encontrados = await delegado(cliente, p.modelo).count({ where: { id: p.id, empresaId } });
    if (encontrados === 0) {
      throw AppError.badRequest(`La referencia en "${p.campo}" no existe en tu empresa`);
    }
  }
}

function crearCliente() {
  const base = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    // Solo para scripts y semillas desde entornos sin salida TCP al puerto 5432
    // (p. ej. el contenedor de trabajo): Neon por WebSocket. En la app no se usa.
    ...(process.env.PRISMA_ADAPTER === "neon-ws" ? { adapter: adaptadorNeon() } : {}),
  });

  const conEmpresa = base.$extends({
    name: "datos-por-empresa",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const empresaId = empresaActual();
          if (!empresaId || !MODELOS_EMPRESA.has(model)) return query(args);

          const a = (args ?? {}) as Record<string, unknown>;
          const pendientes: Pendiente[] = [];

          if (OPERACIONES_CON_WHERE.has(operation)) {
            a.where = { ...(a.where as object | undefined), empresaId };
          }

          switch (operation) {
            case "create":
              prepararData(model, a.data as Record<string, unknown>, empresaId, true, pendientes);
              break;
            case "createMany":
            case "createManyAndReturn":
              for (const d of Array.isArray(a.data) ? a.data : [a.data]) {
                prepararData(model, d as Record<string, unknown>, empresaId, true, pendientes);
              }
              break;
            case "update":
            case "updateMany":
              prepararData(model, a.data as Record<string, unknown>, empresaId, false, pendientes);
              break;
            case "upsert":
              prepararData(model, a.create as Record<string, unknown>, empresaId, true, pendientes);
              prepararData(model, a.update as Record<string, unknown>, empresaId, false, pendientes);
              break;
          }

          await validarReferencias(base, empresaId, pendientes);
          const resultado = await query(a as typeof args);
          if (operation === "create" || operation === "upsert") {
            registrarCreado((resultado as { id?: unknown } | null)?.id);
          } else if (operation === "createManyAndReturn" && Array.isArray(resultado)) {
            for (const r of resultado) registrarCreado((r as { id?: unknown }).id);
          }
          return resultado;
        },
      },
    },
  });

  return { base, conEmpresa };
}

// Evita crear múltiples instancias del cliente en desarrollo (hot-reload de tsx watch).
const globalForPrisma = global as unknown as { clientes?: ReturnType<typeof crearCliente> };
const clientes = globalForPrisma.clientes ?? crearCliente();
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.clientes = clientes;
}

/** Cliente para el código de la app: filtra por la empresa del contexto. */
export const prisma = clientes.conEmpresa;

/**
 * Cliente sin filtro de empresa. Solo para lo que por diseño cruza empresas:
 * inicio de sesión, unicidad global del correo, cron y administración de la plataforma.
 */
export const prismaGlobal = clientes.base;

export { MODELOS_EMPRESA };
