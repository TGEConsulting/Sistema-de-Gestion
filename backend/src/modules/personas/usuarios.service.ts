import bcrypt from "bcryptjs";
import { prisma, prismaGlobal } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { enviarCorreoBienvenida } from "../../lib/email";
import { verificarCupoUsuarios } from "../../lib/limite-usuarios";
import type {
  ActualizarUsuarioInput,
  CrearUsuarioInput,
} from "./usuarios.validators";

const SALT_ROUNDS = 10;

function serializar(usuario: {
  id: string;
  nombre: string;
  email: string;
  activo: boolean;
  ultimoLogin: Date | null;
  personaId: string | null;
  rol: { nombre: string };
}) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    activo: usuario.activo,
    ultimoLogin: usuario.ultimoLogin,
    personaId: usuario.personaId,
    rol: usuario.rol.nombre,
  };
}

export async function listarUsuarios() {
  const usuarios = await prisma.usuario.findMany({
    where: { deletedAt: null },
    include: { rol: true },
    orderBy: { nombre: "asc" },
  });
  return usuarios.map(serializar);
}

export async function obtenerUsuario(id: string) {
  const usuario = await prisma.usuario.findFirst({
    where: { id, deletedAt: null },
    include: { rol: true },
  });
  if (!usuario) throw AppError.notFound("Usuario no encontrado");
  return serializar(usuario);
}

export async function crearUsuario(input: CrearUsuarioInput, empresaId: string | null) {
  // El usuario nuevo queda en la empresa de quien lo da de alta.
  if (!empresaId) {
    throw AppError.badRequest(
      "Tu usuario no pertenece a una empresa. Los usuarios se dan de alta desde la cuenta de su empresa."
    );
  }
  // El correo es único en toda la plataforma (con él se inicia sesión), no solo en la empresa.
  const existente = await prismaGlobal.usuario.findUnique({ where: { email: input.email } });
  if (existente) throw AppError.conflict("Ya existe un usuario con ese email");

  const rol = await prisma.rol.findUnique({ where: { nombre: input.rol } });
  if (!rol) throw AppError.badRequest("Rol inválido");

  await verificarCupoUsuarios(empresaId);

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const usuario = await prisma.usuario.create({
    data: {
      nombre: input.nombre,
      email: input.email,
      passwordHash,
      debeCambiarPassword: true,
      rolId: rol.id,
      personaId: input.personaId,
      empresaId,
    },
    include: { rol: true },
  });

  // Best-effort: si el correo falla (o Resend no está configurado) el usuario
  // igual queda creado; el admin puede comunicarle la clave por otro medio.
  try {
    await enviarCorreoBienvenida({
      email: usuario.email,
      nombre: usuario.nombre,
      password: input.password,
      rol: usuario.rol.nombre,
    });
  } catch (err) {
    console.error("No se pudo enviar el correo de bienvenida:", err);
  }

  return serializar(usuario);
}

export async function actualizarUsuario(id: string, input: ActualizarUsuarioInput) {
  const actual = await obtenerUsuario(id);

  // Reactivar a alguien ocupa un lugar del límite de usuarios del paquete.
  if (input.activo === true && !actual.activo) {
    const fila = await prismaGlobal.usuario.findUnique({ where: { id }, select: { empresaId: true } });
    if (fila?.empresaId) await verificarCupoUsuarios(fila.empresaId);
  }

  let rolId: string | undefined;
  if (input.rol) {
    const rol = await prisma.rol.findUnique({ where: { nombre: input.rol } });
    if (!rol) throw AppError.badRequest("Rol inválido");
    rolId = rol.id;
  }

  const usuario = await prisma.usuario.update({
    where: { id },
    data: {
      nombre: input.nombre,
      personaId: input.personaId,
      activo: input.activo,
      ...(rolId ? { rolId } : {}),
      // Al desactivar un usuario se revocan de inmediato sus tokens ya emitidos.
      ...(input.activo === false ? { tokenVersion: { increment: 1 } } : {}),
    },
    include: { rol: true },
  });

  return serializar(usuario);
}

export async function cambiarPassword(id: string, password: string) {
  await obtenerUsuario(id);
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  // Cambiar la contraseña invalida cualquier sesión abierta con la anterior.
  await prisma.usuario.update({
    where: { id },
    // Contraseña asignada por un administrador: el usuario debe cambiarla en su siguiente ingreso.
    data: { passwordHash, tokenVersion: { increment: 1 }, debeCambiarPassword: true },
  });
}

export async function eliminarUsuario(id: string) {
  await obtenerUsuario(id);
  await prisma.usuario.update({
    where: { id },
    data: { deletedAt: new Date(), activo: false, tokenVersion: { increment: 1 } },
  });
}
