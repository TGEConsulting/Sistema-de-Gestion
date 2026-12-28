import { Resend } from "resend";
import { env } from "../config/env";

let cliente: Resend | null = null;
function obtenerCliente(): Resend | null {
  if (!env.resendApiKey) return null;
  if (!cliente) cliente = new Resend(env.resendApiKey);
  return cliente;
}

const NOMBRES_ROL: Record<string, string> = {
  ADMIN: "Administrador",
  AUDITOR: "Auditor",
  RESPONSABLE_PROCESO: "Responsable de proceso",
  LECTURA: "Solo lectura",
};

// Envía el correo de bienvenida con las credenciales de acceso. Si Resend no está
// configurado (falta RESEND_API_KEY) no hace nada: crear el usuario nunca debe
// fallar por un problema de correo, el admin igual puede comunicarle la clave a mano.
export async function enviarCorreoBienvenida(datos: {
  email: string;
  nombre: string;
  password: string;
  rol: string;
}): Promise<void> {
  const resend = obtenerCliente();
  if (!resend) return;

  const rolLegible = NOMBRES_ROL[datos.rol] ?? datos.rol;

  await resend.emails.send({
    from: env.resendFromEmail,
    to: datos.email,
    subject: "Tu cuenta en Gestión SGC",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #0b4c8c;">¡Bienvenido/a a Gestión SGC!</h2>
        <p>Hola ${datos.nombre},</p>
        <p>Se creó tu cuenta con rol <strong>${rolLegible}</strong>. Podés iniciar sesión con:</p>
        <ul>
          <li><strong>Email:</strong> ${datos.email}</li>
          <li><strong>Contraseña temporal:</strong> ${datos.password}</li>
        </ul>
        <p>Te recomendamos cambiar tu contraseña después de tu primer ingreso.</p>
        <p>
          <a href="${env.appUrl}/login" style="display: inline-block; background: #1ca3e0; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none;">
            Ingresar al sistema
          </a>
        </p>
        <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">
          Si no esperabas este correo, podés ignorarlo.
        </p>
      </div>
    `,
  });
}

// ---------------------------------------------------------------------------
// Alta por cuenta propia (prueba gratis)
// ---------------------------------------------------------------------------

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Hay con qué mandar correos. Sin esto, el alta por cuenta propia no se ofrece. */
export function correoConfigurado(): boolean {
  return Boolean(env.resendApiKey);
}

function boton(url: string, texto: string): string {
  return `<a href="${url}" style="display: inline-block; background: #003A71; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none;">${texto}</a>`;
}

/**
 * Enlace para verificar el correo y empezar la prueba. A diferencia del correo de
 * bienvenida, aquí un fallo sí importa: sin el correo la persona no puede entrar, así
 * que el error se propaga para avisarle.
 */
export async function enviarCorreoVerificacion(datos: {
  email: string;
  nombre: string;
  enlace: string;
  diasPrueba: number;
  horasVigencia: number;
}): Promise<void> {
  const resend = obtenerCliente();
  if (!resend) throw new Error("Resend no está configurado");
  const { error } = await resend.emails.send({
    from: env.resendFromEmail,
    to: datos.email,
    subject: "Confirma tu correo para empezar tu prueba de SGC System",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #003A71;">Confirma tu correo</h2>
        <p>Hola ${escaparHtml(datos.nombre)},</p>
        <p>Para activar tu prueba gratis de ${datos.diasPrueba} días en SGC System, abre este enlace y crea tu contraseña:</p>
        <p>${boton(datos.enlace, "Confirmar correo")}</p>
        <p>El enlace vale ${datos.horasVigencia} horas y solo funciona una vez.</p>
        <p style="color: #64748b; font-size: 12px; margin-top: 24px;">
          Si tú no pediste esta prueba, ignora este correo: no se creará ninguna cuenta.
        </p>
      </div>
    `,
  });
  if (error) throw new Error(`Resend rechazó el correo: ${error.message}`);
}

/**
 * Alguien pidió una prueba con un correo que ya tiene cuenta. No se dice en pantalla
 * (para no revelar qué correos existen); se le avisa al dueño del correo.
 */
export async function enviarCorreoCuentaExistente(datos: { email: string }): Promise<void> {
  const resend = obtenerCliente();
  if (!resend) return;
  await resend.emails.send({
    from: env.resendFromEmail,
    to: datos.email,
    subject: "Ya tienes una cuenta en SGC System",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #003A71;">Ya tienes una cuenta</h2>
        <p>Recibimos una solicitud de prueba gratis con este correo, pero ya tiene una cuenta en SGC System.</p>
        <p>${boton(`${env.appUrl}/login`, "Iniciar sesión")}</p>
        <p style="color: #64748b; font-size: 12px; margin-top: 24px;">
          Si no fuiste tú, ignora este correo. Tu cuenta no cambió.
        </p>
      </div>
    `,
  });
}
