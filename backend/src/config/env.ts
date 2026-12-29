import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno requerida: ${name}`);
  }
  return value;
}

export const env = {
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "8h",
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",

  // Opcionales: la app funciona sin ellas, pero las features asociadas
  // (login con Google, subida de archivos) responden con un error claro
  // en vez de fallar al arrancar, para no bloquear el resto del desarrollo
  // mientras se consiguen las credenciales.
  googleClientId: process.env.GOOGLE_CLIENT_ID,

  gcsProjectId: process.env.GCS_PROJECT_ID,
  gcsBucket: process.env.GCS_BUCKET,
  gcsCredentialsJson: process.env.GCS_CREDENTIALS_JSON,

  cronSecret: process.env.CRON_SECRET,

  resendApiKey: process.env.RESEND_API_KEY,
  resendFromEmail: process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev",
  appUrl: process.env.APP_URL ?? "http://localhost:5173",

  // Cobro con Stripe. Sin STRIPE_SECRET_KEY la app funciona igual y los botones de
  // pago responden que el cobro no está configurado. Por ahora solo se aceptan
  // llaves de modo de prueba (sk_test_ / rk_test_); una llave de modo real se
  // rechaza mientras STRIPE_PERMITIR_MODO_REAL no sea "true".
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  // Opcional: id de una tasa de impuesto de Stripe (txr_...) para sumar el IVA a
  // cada cobro. Los precios de los paquetes se capturan sin IVA.
  stripeIvaTaxRateId: process.env.STRIPE_IVA_TAX_RATE_ID,
  stripePermitirModoReal: process.env.STRIPE_PERMITIR_MODO_REAL === "true",

  isVercel: process.env.VERCEL === "1",
};
