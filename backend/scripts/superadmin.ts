// Da o quita el acceso de superadmin a un usuario que ya existe.
//   npm run superadmin -- correo@empresa.com            (dar)
//   npm run superadmin -- correo@empresa.com --quitar   (quitar)
// Actúa sobre la base de datos de DATABASE_URL.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const email = args.find((a) => !a.startsWith("--"));
  const quitar = args.includes("--quitar");
  if (!email) {
    console.error("Uso: npm run superadmin -- correo@empresa.com [--quitar]");
    process.exit(1);
  }

  const usuario = await prisma.usuario.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, deletedAt: null },
  });
  if (!usuario) {
    console.error(`No existe un usuario con el correo ${email}`);
    process.exit(1);
  }

  await prisma.usuario.update({
    where: { id: usuario.id },
    // Subir tokenVersion cierra sus sesiones abiertas para que el cambio aplique ya.
    data: { esSuperadmin: !quitar, tokenVersion: { increment: 1 } },
  });
  console.log(`${usuario.email}: superadmin ${quitar ? "quitado" : "asignado"}. Debe iniciar sesión de nuevo.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
