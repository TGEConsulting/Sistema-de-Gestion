import type { EstadoEmpresa, ModuloSistema, PeriodoCobro, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { conEmpresa } from "../../lib/empresa-contexto";
import { sembrarDatosBase } from "../../lib/empresa-inicial";
import { AppError } from "../../utils/AppError";
import {
  MODULOS_SISTEMA,
  calcularAjustes,
  resolverSecciones,
  type AjusteSeccion,
} from "../../lib/secciones";
import type {
  ActualizarEmpresaInput,
  ActualizarPaqueteInput,
  CrearEmpresaInput,
  CrearPaqueteInput,
} from "./plataforma.validators";

function enOrden(secciones: ModuloSistema[]): ModuloSistema[] {
  return MODULOS_SISTEMA.filter((modulo) => secciones.includes(modulo));
}

// ---------------------------------------------------------------------------
// Paquetes
// ---------------------------------------------------------------------------

const INCLUIR_PAQUETE = {
  secciones: { select: { modulo: true } },
  _count: { select: { empresas: true } },
} as const;

/** Prisma devuelve los DECIMAL como objeto; la API los entrega como número o null. */
export function precioANumero(valor: Prisma.Decimal | null): number | null {
  return valor === null ? null : Number(valor);
}

type PaqueteConPrecio = {
  id: string;
  nombre: string;
  descripcion: string | null;
  nivel: number;
  activo: boolean;
  precioMensual: Prisma.Decimal | null;
  precioAnual: Prisma.Decimal | null;
  notaPrecio: string | null;
  limiteUsuarios?: number | null;
  secciones: { modulo: ModuloSistema }[];
};

function serializarPaquete(paquete: PaqueteConPrecio & { _count: { empresas: number } }) {
  return {
    ...serializarPaquetePublico(paquete),
    activo: paquete.activo,
    empresas: paquete._count.empresas,
  };
}

// Lo que cualquiera puede ver de un paquete en la página pública: nombre, secciones
// y precios. No incluye cuántas empresas lo tienen.
function serializarPaquetePublico(paquete: PaqueteConPrecio) {
  return {
    id: paquete.id,
    nombre: paquete.nombre,
    descripcion: paquete.descripcion,
    nivel: paquete.nivel,
    secciones: enOrden(paquete.secciones.map((s) => s.modulo)),
    precioMensual: precioANumero(paquete.precioMensual),
    precioAnual: precioANumero(paquete.precioAnual),
    notaPrecio: paquete.notaPrecio,
    limiteUsuarios: paquete.limiteUsuarios ?? null,
  };
}

/** Paquetes disponibles para empresas nuevas, con sus precios, para la página pública. */
export async function listarPaquetesPublicos() {
  const paquetes = await prisma.paquete.findMany({
    where: { activo: true },
    include: { secciones: { select: { modulo: true } } },
    orderBy: [{ nivel: "asc" }, { nombre: "asc" }],
  });
  return paquetes.map(serializarPaquetePublico);
}

export async function listarPaquetes() {
  const paquetes = await prisma.paquete.findMany({
    include: INCLUIR_PAQUETE,
    orderBy: [{ nivel: "asc" }, { nombre: "asc" }],
  });
  return paquetes.map(serializarPaquete);
}

async function validarNombrePaquete(nombre: string, excluirId?: string) {
  const existente = await prisma.paquete.findFirst({
    where: { nombre: { equals: nombre, mode: "insensitive" }, NOT: excluirId ? { id: excluirId } : undefined },
  });
  if (existente) throw AppError.conflict("Ya existe un paquete con ese nombre");
}

export async function crearPaquete(input: CrearPaqueteInput) {
  await validarNombrePaquete(input.nombre);
  const paquete = await prisma.paquete.create({
    data: {
      nombre: input.nombre,
      descripcion: input.descripcion || null,
      nivel: input.nivel,
      precioMensual: input.precioMensual ?? null,
      precioAnual: input.precioAnual ?? null,
      notaPrecio: input.notaPrecio ?? null,
      limiteUsuarios: input.limiteUsuarios ?? null,
      secciones: { create: input.secciones.map((modulo) => ({ modulo })) },
    },
    include: INCLUIR_PAQUETE,
  });
  return serializarPaquete(paquete);
}

export async function actualizarPaquete(id: string, input: ActualizarPaqueteInput) {
  const actual = await prisma.paquete.findUnique({ where: { id } });
  if (!actual) throw AppError.notFound("Paquete no encontrado");
  if (input.nombre) await validarNombrePaquete(input.nombre, id);

  const secciones = input.secciones;
  const paquete = await prisma.$transaction(async (tx) => {
    if (secciones) {
      await tx.paqueteSeccion.deleteMany({ where: { paqueteId: id } });
      await tx.paqueteSeccion.createMany({
        data: secciones.map((modulo) => ({ paqueteId: id, modulo })),
      });
    }
    return tx.paquete.update({
      where: { id },
      data: {
        nombre: input.nombre,
        descripcion: input.descripcion === undefined ? undefined : input.descripcion || null,
        nivel: input.nivel,
        activo: input.activo,
        // undefined deja el precio como está; null lo regresa a "por definir".
        precioMensual: input.precioMensual,
        precioAnual: input.precioAnual,
        notaPrecio: input.notaPrecio,
        // undefined deja el límite como está; null lo quita.
        limiteUsuarios: input.limiteUsuarios,
      },
      include: INCLUIR_PAQUETE,
    });
  });
  return serializarPaquete(paquete);
}

export async function eliminarPaquete(id: string) {
  const paquete = await prisma.paquete.findUnique({
    where: { id },
    include: { _count: { select: { empresas: true } } },
  });
  if (!paquete) throw AppError.notFound("Paquete no encontrado");
  if (paquete._count.empresas > 0) {
    throw AppError.conflict(
      "No se puede eliminar un paquete que tiene empresas asignadas. Cambia primero el paquete de esas empresas."
    );
  }
  await prisma.paquete.delete({ where: { id } });
}

// ---------------------------------------------------------------------------
// Empresas
// ---------------------------------------------------------------------------

const INCLUIR_EMPRESA = {
  paquete: { select: { id: true, nombre: true, secciones: { select: { modulo: true } } } },
  ajustes: { select: { modulo: true, habilitada: true } },
  _count: { select: { usuarios: true } },
} as const;

function serializarEmpresa(empresa: {
  id: string;
  nombre: string;
  razonSocial: string | null;
  estado: EstadoEmpresa;
  createdAt: Date;
  suscripcionEstado: string | null;
  suscripcionPeriodo: PeriodoCobro | null;
  suscripcionVenceEl: Date | null;
  suscripcionCancelaAlFinal: boolean;
  paquete: { id: string; nombre: string; secciones: { modulo: ModuloSistema }[] };
  ajustes: AjusteSeccion[];
  _count: { usuarios: number };
}) {
  const seccionesPaquete = enOrden(empresa.paquete.secciones.map((s) => s.modulo));
  return {
    id: empresa.id,
    nombre: empresa.nombre,
    razonSocial: empresa.razonSocial,
    estado: empresa.estado,
    paquete: { id: empresa.paquete.id, nombre: empresa.paquete.nombre },
    seccionesPaquete,
    secciones: resolverSecciones(seccionesPaquete, empresa.ajustes),
    usuarios: empresa._count.usuarios,
    createdAt: empresa.createdAt,
    // Cobro con Stripe: solo lectura aquí, lo mantiene el webhook.
    suscripcion: {
      estado: empresa.suscripcionEstado,
      periodo: empresa.suscripcionPeriodo,
      venceEl: empresa.suscripcionVenceEl,
      cancelaAlFinal: empresa.suscripcionCancelaAlFinal,
    },
  };
}

export async function listarEmpresas() {
  const empresas = await prisma.empresa.findMany({
    include: INCLUIR_EMPRESA,
    orderBy: { nombre: "asc" },
  });
  return empresas.map(serializarEmpresa);
}

async function validarNombreEmpresa(nombre: string, excluirId?: string) {
  const existente = await prisma.empresa.findFirst({
    where: { nombre: { equals: nombre, mode: "insensitive" }, NOT: excluirId ? { id: excluirId } : undefined },
  });
  if (existente) throw AppError.conflict("Ya existe una empresa con ese nombre");
}

async function obtenerSeccionesDePaquete(paqueteId: string) {
  const paquete = await prisma.paquete.findUnique({
    where: { id: paqueteId },
    include: { secciones: { select: { modulo: true } } },
  });
  if (!paquete) throw AppError.badRequest("El paquete indicado no existe");
  return { paquete, secciones: paquete.secciones.map((s) => s.modulo) };
}

export async function crearEmpresa(input: CrearEmpresaInput) {
  await validarNombreEmpresa(input.nombre);
  const { paquete } = await obtenerSeccionesDePaquete(input.paqueteId);
  if (!paquete.activo) throw AppError.badRequest("Ese paquete está inactivo y no admite empresas nuevas");

  const empresa = await prisma.empresa.create({
    data: {
      nombre: input.nombre,
      razonSocial: input.razonSocial || null,
      paqueteId: input.paqueteId,
    },
    include: INCLUIR_EMPRESA,
  });
  // Matriz de permisos y catálogos básicos, sellados con la empresa nueva.
  await conEmpresa(empresa.id, sembrarDatosBase);
  return serializarEmpresa(empresa);
}

export async function actualizarEmpresa(id: string, input: ActualizarEmpresaInput) {
  const actual = await prisma.empresa.findUnique({ where: { id } });
  if (!actual) throw AppError.notFound("Empresa no encontrada");
  if (input.nombre) await validarNombreEmpresa(input.nombre, id);

  const paqueteId = input.paqueteId ?? actual.paqueteId;
  const { secciones: seccionesPaquete } = await obtenerSeccionesDePaquete(paqueteId);
  const ajustes = input.secciones ? calcularAjustes(seccionesPaquete, input.secciones) : null;

  const empresa = await prisma.$transaction(async (tx) => {
    if (ajustes) {
      await tx.empresaSeccion.deleteMany({ where: { empresaId: id } });
      await tx.empresaSeccion.createMany({
        data: ajustes.map((ajuste) => ({ empresaId: id, ...ajuste })),
      });
    }
    return tx.empresa.update({
      where: { id },
      data: {
        nombre: input.nombre,
        razonSocial: input.razonSocial === undefined ? undefined : input.razonSocial || null,
        paqueteId: input.paqueteId,
        estado: input.estado,
      },
      include: INCLUIR_EMPRESA,
    });
  });
  return serializarEmpresa(empresa);
}
