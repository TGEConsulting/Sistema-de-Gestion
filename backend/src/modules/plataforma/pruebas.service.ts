// Prueba gratis desde el lado del superadmin: duración de la prueba, paquete con el
// que empieza una empresa nueva y la lista de altas por cuenta propia.
import { prismaGlobal as prisma } from "../../lib/prisma";
import { DIAS_PRUEBA_POR_DEFECTO, estadoVisibleAlta } from "../../lib/prueba";
import { AppError } from "../../utils/AppError";

/** La fila única de ajustes; si la migración aún no la sembró, se crea con 14 días. */
export async function obtenerAjustes() {
  return prisma.ajustesPlataforma.upsert({
    where: { id: 1 },
    create: { id: 1, diasPrueba: DIAS_PRUEBA_POR_DEFECTO },
    update: {},
  });
}

/** Paquete para una empresa en prueba: el elegido, o el de nivel más alto activo. */
export async function paqueteDePrueba(paquetePruebaId: string | null) {
  if (paquetePruebaId) {
    const elegido = await prisma.paquete.findUnique({ where: { id: paquetePruebaId } });
    if (elegido?.activo) return elegido;
  }
  const masAlto = await prisma.paquete.findFirst({
    where: { activo: true },
    orderBy: [{ nivel: "desc" }, { nombre: "asc" }],
  });
  if (!masAlto) throw new AppError(503, "No hay paquetes activos para la prueba. Escríbenos y te damos acceso.");
  return masAlto;
}

export async function verAjustesPrueba() {
  const ajustes = await obtenerAjustes();
  const paquete = await paqueteDePrueba(ajustes.paquetePruebaId).catch(() => null);
  return {
    diasPrueba: ajustes.diasPrueba,
    // null = "el de nivel más alto"; paqueteEfectivo dice cuál es hoy.
    paquetePruebaId: ajustes.paquetePruebaId,
    paqueteEfectivo: paquete ? { id: paquete.id, nombre: paquete.nombre } : null,
  };
}

export async function actualizarAjustesPrueba(input: { diasPrueba?: number; paquetePruebaId?: string | null }) {
  if (input.paquetePruebaId) {
    const paquete = await prisma.paquete.findUnique({ where: { id: input.paquetePruebaId } });
    if (!paquete) throw AppError.badRequest("El paquete indicado no existe");
    if (!paquete.activo) throw AppError.badRequest("Ese paquete está inactivo");
  }
  await obtenerAjustes();
  await prisma.ajustesPlataforma.update({
    where: { id: 1 },
    data: { diasPrueba: input.diasPrueba, paquetePruebaId: input.paquetePruebaId },
  });
  return verAjustesPrueba();
}

const INCLUIR_ALTA = {
  empresa: { select: { id: true, nombre: true, pruebaTerminaEl: true, suscripcionEstado: true, paquete: { select: { nombre: true } } } },
} as const;

type AltaConEmpresa = Awaited<ReturnType<typeof buscarAlta>>;
function buscarAlta(id: string) {
  return prisma.altaPrueba.findUniqueOrThrow({ where: { id }, include: INCLUIR_ALTA });
}

function serializarAlta(alta: AltaConEmpresa, ahora: Date) {
  return {
    id: alta.id,
    nombre: alta.nombre,
    email: alta.email,
    telefono: alta.telefono,
    empresaNombre: alta.empresaNombre,
    empresa: alta.empresa ? { id: alta.empresa.id, nombre: alta.empresa.nombre, paquete: alta.empresa.paquete.nombre } : null,
    estado: estadoVisibleAlta(alta, alta.empresa, ahora),
    altaEl: alta.createdAt,
    verificadoEl: alta.verificadoEl,
    pruebaIniciaEl: alta.pruebaIniciaEl,
    // La fecha que manda es la de la empresa (el superadmin puede extenderla).
    pruebaTerminaEl: alta.empresa?.pruebaTerminaEl ?? alta.pruebaTerminaEl,
    diasPrueba: alta.diasPrueba,
  };
}

export async function listarAltas() {
  const ahora = new Date();
  const altas = await prisma.altaPrueba.findMany({ include: INCLUIR_ALTA, orderBy: { createdAt: "desc" } });
  return altas.map((alta) => serializarAlta(alta, ahora));
}

/** Cambia la fecha de fin de una prueba ya iniciada (extender o acortar). */
export async function cambiarFinPrueba(id: string, terminaEl: Date) {
  const alta = await prisma.altaPrueba.findUnique({ where: { id } });
  if (!alta) throw AppError.notFound("Alta no encontrada");
  if (alta.estado !== "VERIFICADA" || !alta.empresaId) {
    throw AppError.badRequest("Esta alta aún no verifica su correo: no tiene prueba que cambiar.");
  }
  await prisma.$transaction([
    prisma.empresa.update({ where: { id: alta.empresaId }, data: { pruebaTerminaEl: terminaEl } }),
    prisma.altaPrueba.update({ where: { id }, data: { pruebaTerminaEl: terminaEl } }),
  ]);
  return serializarAlta(await buscarAlta(id), new Date());
}
