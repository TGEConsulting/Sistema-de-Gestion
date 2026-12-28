import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
// Sin filtro de empresa: el alta ocurre antes de que exista la empresa.
import { prismaGlobal as prisma } from "../../lib/prisma";
import { conEmpresa } from "../../lib/empresa-contexto";
import { sembrarDatosBase } from "../../lib/empresa-inicial";
import { correoConfigurado, enviarCorreoCuentaExistente, enviarCorreoVerificacion } from "../../lib/email";
import { HORAS_ENLACE_VERIFICACION, sumarDias } from "../../lib/prueba";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { sesionDeUsuario } from "../auth/auth.service";
import { obtenerAjustes, paqueteDePrueba } from "../plataforma/pruebas.service";
import type { SolicitarPruebaInput, VerificarInput } from "./registro.validators";

const SALT_ROUNDS = 10;
const ENLACE_INVALIDO = "El enlace no es válido o ya venció. Vuelve a pedir tu prueba gratis.";

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

/** Si el alta en línea está disponible (hay con qué mandar el correo) y cuántos días dura. */
export async function disponibilidad() {
  const ajustes = await obtenerAjustes();
  return { disponible: correoConfigurado(), diasPrueba: ajustes.diasPrueba };
}

/**
 * Paso 1: guarda el alta y manda el enlace de verificación. La respuesta es la misma
 * exista o no el correo, para no revelar qué correos tienen cuenta.
 */
export async function solicitarPrueba(input: SolicitarPruebaInput) {
  if (input.sitioWeb) return; // bot: se responde igual y no se hace nada
  if (!correoConfigurado()) {
    throw new AppError(503, "El alta en línea todavía no está disponible. Escríbenos y te damos acceso.");
  }

  const email = input.email;
  const yaTieneCuenta = await prisma.usuario.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  const altaPrevia = await prisma.altaPrueba.findUnique({ where: { email } });
  if (yaTieneCuenta || altaPrevia?.estado === "VERIFICADA") {
    // Una prueba por correo. Se avisa al dueño del correo, no en pantalla.
    await enviarCorreoCuentaExistente({ email }).catch((err) =>
      console.error("[registro] no se pudo avisar de cuenta existente", err)
    );
    return;
  }

  const empresaRepetida = await prisma.empresa.findFirst({
    where: { nombre: { equals: input.empresa, mode: "insensitive" } },
    select: { id: true },
  });
  if (empresaRepetida) {
    throw AppError.conflict(
      "Ya hay una empresa registrada con ese nombre. Escribe el nombre completo de tu empresa, o pide acceso a su administrador si ya la usan."
    );
  }

  const ajustes = await obtenerAjustes();
  const token = crypto.randomBytes(32).toString("base64url");
  const datos = {
    nombre: input.nombre,
    telefono: input.telefono,
    empresaNombre: input.empresa,
    tokenHash: hashToken(token),
    tokenVenceEl: new Date(Date.now() + HORAS_ENLACE_VERIFICACION * 3_600_000),
  };
  // Si ya había pedido la prueba sin verificar, se actualizan sus datos y el enlace
  // anterior deja de servir.
  await prisma.altaPrueba.upsert({ where: { email }, create: { email, ...datos }, update: datos });

  try {
    await enviarCorreoVerificacion({
      email,
      nombre: input.nombre,
      // El token va después de # para que no quede en los registros del servidor web.
      enlace: `${env.appUrl}/registro/verificar#token=${token}`,
      diasPrueba: ajustes.diasPrueba,
      horasVigencia: HORAS_ENLACE_VERIFICACION,
    });
  } catch (err) {
    console.error("[registro] no se pudo enviar el correo de verificación", err);
    throw new AppError(
      502,
      "No pudimos enviar el correo de verificación. Revisa que esté bien escrito o intenta de nuevo en unos minutos."
    );
  }
}

async function altaPendiente(token: string) {
  const alta = await prisma.altaPrueba.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!alta || alta.estado !== "PENDIENTE_VERIFICACION" || !alta.tokenVenceEl || alta.tokenVenceEl <= new Date()) {
    throw AppError.badRequest(ENLACE_INVALIDO);
  }
  return alta;
}

/** Paso 2a: la página del enlace muestra a quién corresponde antes de pedir la contraseña. */
export async function consultarToken(token: string) {
  const alta = await altaPendiente(token);
  const ajustes = await obtenerAjustes();
  return { nombre: alta.nombre, email: alta.email, empresa: alta.empresaNombre, diasPrueba: ajustes.diasPrueba };
}

/** Si el nombre se ocupó entre la solicitud y la verificación, se le agrega un número. */
async function nombreEmpresaLibre(tx: Prisma.TransactionClient, nombre: string): Promise<string> {
  for (let intento = 1; intento <= 20; intento++) {
    const candidato = intento === 1 ? nombre : `${nombre} (${intento})`;
    const existe = await tx.empresa.findFirst({
      where: { nombre: { equals: candidato, mode: "insensitive" } },
      select: { id: true },
    });
    if (!existe) return candidato;
  }
  throw AppError.conflict("Ya hay una empresa registrada con ese nombre. Escríbenos y te damos acceso.");
}

/**
 * Paso 2b: el correo quedó verificado. Crea la empresa en prueba con su usuario ADMIN
 * y devuelve la sesión para entrar directo.
 */
export async function verificar(input: VerificarInput) {
  const alta = await altaPendiente(input.token);
  const ajustes = await obtenerAjustes();
  const paquete = await paqueteDePrueba(ajustes.paquetePruebaId);
  const rolAdmin = await prisma.rol.findUnique({ where: { nombre: "ADMIN" } });
  if (!rolAdmin) throw new AppError(500, "Falta el rol ADMIN en la base de datos");
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const ahora = new Date();
  const terminaEl = sumarDias(ahora, ajustes.diasPrueba);

  const { empresaId, usuarioId } = await prisma.$transaction(async (tx) => {
    // Reclama el enlace: si se abre dos veces a la vez, solo una verificación gana.
    const { count } = await tx.altaPrueba.updateMany({
      where: { id: alta.id, estado: "PENDIENTE_VERIFICACION", tokenHash: alta.tokenHash },
      data: {
        estado: "VERIFICADA",
        tokenHash: null,
        tokenVenceEl: null,
        verificadoEl: ahora,
        pruebaIniciaEl: ahora,
        pruebaTerminaEl: terminaEl,
        diasPrueba: ajustes.diasPrueba,
      },
    });
    if (count !== 1) throw AppError.badRequest(ENLACE_INVALIDO);

    const cuenta = await tx.usuario.findFirst({
      where: { email: { equals: alta.email, mode: "insensitive" } },
      select: { id: true },
    });
    if (cuenta) throw AppError.conflict("Ya existe una cuenta con este correo. Inicia sesión.");

    const empresa = await tx.empresa.create({
      data: {
        nombre: await nombreEmpresaLibre(tx, alta.empresaNombre),
        paqueteId: paquete.id,
        pruebaTerminaEl: terminaEl,
      },
    });
    const usuario = await tx.usuario.create({
      data: {
        email: alta.email,
        passwordHash,
        nombre: alta.nombre,
        rolId: rolAdmin.id,
        empresaId: empresa.id,
      },
    });
    await tx.altaPrueba.update({ where: { id: alta.id }, data: { empresaId: empresa.id, usuarioId: usuario.id } });
    return { empresaId: empresa.id, usuarioId: usuario.id };
  });

  // Matriz de permisos y catálogos básicos, sellados con la empresa nueva (igual que
  // cuando el superadmin crea una empresa).
  await conEmpresa(empresaId, sembrarDatosBase);
  return sesionDeUsuario(usuarioId);
}
