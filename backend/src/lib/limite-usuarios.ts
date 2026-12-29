import { prismaGlobal } from "./prisma";
import { AppError } from "../utils/AppError";

// Límite de usuarios por paquete. Cuentan los usuarios activos y no eliminados de la
// empresa; un usuario desactivado libera su lugar. null en el paquete es "sin límite".

/** true si la empresa todavía puede tener un usuario activo más. */
export function hayCupo(limite: number | null, activos: number): boolean {
  return limite === null || activos < limite;
}

export function mensajeSinCupo(limite: number): string {
  return `Tu paquete incluye hasta ${limite} usuarios activos. Desactiva a alguien o cambia de paquete para agregar más.`;
}

/** Lanza un error 409 si la empresa ya llegó al límite de usuarios de su paquete. */
export async function verificarCupoUsuarios(empresaId: string): Promise<void> {
  const empresa = await prismaGlobal.empresa.findUnique({
    where: { id: empresaId },
    select: { paquete: { select: { limiteUsuarios: true } } },
  });
  const limite = empresa?.paquete.limiteUsuarios ?? null;
  if (limite === null) return;
  const activos = await prismaGlobal.usuario.count({
    where: { empresaId, activo: true, deletedAt: null },
  });
  if (!hayCupo(limite, activos)) throw AppError.conflict(mensajeSinCupo(limite));
}
