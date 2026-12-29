// Reglas de la prueba gratis. Funciones puras para poder probarlas sin base de datos.

/** Días de prueba por defecto y límites que acepta el superadmin. */
export const DIAS_PRUEBA_POR_DEFECTO = 14;
export const DIAS_PRUEBA_MIN = 1;
export const DIAS_PRUEBA_MAX = 90;

/** Horas que dura el enlace de verificación del correo. */
export const HORAS_ENLACE_VERIFICACION = 24;

// Estados de Stripe con los que la empresa ya pagó (o está en su periodo de gracia por
// un cobro fallido) y deja de depender de la prueba.
const ESTADOS_PAGADOS = new Set(["active", "trialing", "past_due"]);

export interface EmpresaConPrueba {
  pruebaTerminaEl?: Date | null;
  suscripcionEstado?: string | null;
}

export function tieneSuscripcionPagada(empresa: EmpresaConPrueba): boolean {
  return Boolean(empresa.suscripcionEstado && ESTADOS_PAGADOS.has(empresa.suscripcionEstado));
}

/**
 * La prueba terminó y no hay suscripción pagada. Una empresa sin fecha de prueba
 * (creada por el superadmin) nunca vence por esta regla.
 */
export function pruebaVencida(empresa: EmpresaConPrueba, ahora: Date = new Date()): boolean {
  if (!empresa.pruebaTerminaEl) return false;
  if (tieneSuscripcionPagada(empresa)) return false;
  return empresa.pruebaTerminaEl.getTime() <= ahora.getTime();
}

/** Lo que la sesión le dice al frontend de la prueba; null si la empresa no está en prueba. */
export function resumenPrueba(empresa: EmpresaConPrueba | null | undefined, ahora: Date = new Date()) {
  if (!empresa?.pruebaTerminaEl || tieneSuscripcionPagada(empresa)) return null;
  const restanteMs = empresa.pruebaTerminaEl.getTime() - ahora.getTime();
  return {
    terminaEl: empresa.pruebaTerminaEl.toISOString(),
    vencida: restanteMs <= 0,
    diasRestantes: Math.max(0, Math.ceil(restanteMs / 86_400_000)),
  };
}

export function sumarDias(desde: Date, dias: number): Date {
  return new Date(desde.getTime() + dias * 86_400_000);
}

export type EstadoVisibleAlta =
  | "SIN_VERIFICAR"
  | "ENLACE_VENCIDO"
  | "EN_PRUEBA"
  | "PRUEBA_VENCIDA"
  | "SUSCRITA";

/** Estado que ve el superadmin, calculado con la fecha actual y el cobro de la empresa. */
export function estadoVisibleAlta(
  alta: {
    estado: "PENDIENTE_VERIFICACION" | "VERIFICADA";
    tokenVenceEl: Date | null;
    pruebaTerminaEl: Date | null;
  },
  empresa: EmpresaConPrueba | null,
  ahora: Date = new Date()
): EstadoVisibleAlta {
  if (alta.estado === "PENDIENTE_VERIFICACION") {
    return alta.tokenVenceEl && alta.tokenVenceEl.getTime() > ahora.getTime() ? "SIN_VERIFICAR" : "ENLACE_VENCIDO";
  }
  if (empresa && tieneSuscripcionPagada(empresa)) return "SUSCRITA";
  const fin = empresa?.pruebaTerminaEl ?? alta.pruebaTerminaEl;
  return fin && fin.getTime() <= ahora.getTime() ? "PRUEBA_VENCIDA" : "EN_PRUEBA";
}

/** Deja solo dígitos y un + inicial; null si no parece un teléfono (10 a 15 dígitos). */
export function normalizarTelefono(valor: string): string | null {
  const limpio = valor.trim().replace(/[\s\-().]/g, "");
  if (!/^\+?\d{10,15}$/.test(limpio)) return null;
  return limpio;
}
