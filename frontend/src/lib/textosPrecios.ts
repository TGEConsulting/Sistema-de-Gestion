// Textos de la página de precios. Vienen del documento "Textos de la página de
// precios de las apps de enero" (plan de ventas de TGE Consulting, 17 dic 2026),
// sección SGC System, y de lo que ese documento dice que va igual en todas las apps.
//
// Los MONTOS no viven aquí: se leen de la base (GET /api/paquetes) y los edita el
// superadmin en Plataforma > Paquetes. Este archivo solo tiene textos.

export const NOMBRE_PRODUCTO = "Gestión SGC";

export const ENCABEZADO =
  "Tu sistema ISO 9001 sin carpetas ni Excel, listo para la transición a la edición 2026.";

export const SUBTITULO =
  "Documentos, no conformidades, auditorías internas y acciones correctivas en un solo lugar, " +
  "configurado por un auditor líder ISO con 16 años en plantas de alimentos e industria.";

export const NOTA_PRECIOS = "Precios en pesos mexicanos, más IVA.";

export const BOTON_PRINCIPAL = "Probar 30 días gratis";
export const BOTON_PRINCIPAL_DETALLE = "Sin tarjeta. Cancela cuando quieras.";
export const BOTON_SECUNDARIO = "Hablar con un asesor";

export const BANDA_OFERTA =
  "Precio fundador: los primeros 10 clientes que paguen el año completo tienen 30% menos el primer año.";

export const GARANTIA = "Si en tu primer mes pagado no te sirve, te devolvemos tu pago.";

export const PIE = "Hecho por TGE Consulting. Calidad • Inocuidad • Mejora Continua.";

export const POR_QUE_TITULO = `Por qué ${NOMBRE_PRODUCTO}`;
export const POR_QUE =
  "Precio plano en pesos con usuarios incluidos, mientras otras herramientas de calidad cobran en " +
  "dólares. Y lo configura alguien que audita sistemas como el tuyo.";

export const PREGUNTAS_FRECUENTES: { pregunta: string; respuesta: string }[] = [
  {
    pregunta: "¿Me ayuda con la transición a ISO 9001:2026?",
    respuesta:
      "Sí. Te regalamos una lista de verificación de la transición, y en el sistema llevas los " +
      "documentos y registros de tu transición.",
  },
  {
    pregunta: "¿Quién puede ver qué?",
    respuesta:
      "Cada usuario tiene su rol (administrador, auditor, responsable de proceso o solo lectura) y " +
      "ve solo lo que le toca.",
  },
  {
    pregunta: "¿Puedo subir mis documentos actuales?",
    respuesta: "Sí, desde el primer día de la prueba.",
  },
  {
    pregunta: "¿Y si mi empresa tiene varias normas?",
    respuesta: "El paquete Integral maneja ISO 9001, 22000, 14001 y 45001 juntas.",
  },
];

// A dónde llevan los dos botones. La app todavía no tiene alta de empresas por su
// cuenta ni periodo de prueba en el cobro, así que por ahora ambos abren un correo
// a ventas. PENDIENTE: confirmar el correo y el destino de "Probar 30 días gratis".
export const CORREO_VENTAS = "tge.consulting@outlook.com";

export function enlaceCorreo(asunto: string): string {
  return `mailto:${CORREO_VENTAS}?subject=${encodeURIComponent(asunto)}`;
}

// ---------------------------------------------------------------------------
// PENDIENTE: módulos y usuarios por paquete.
//
// Edgar aún no confirma qué módulos lleva cada paquete. Mientras
// MODULOS_POR_PAQUETE_CONFIRMADOS sea false, la página muestra en "Incluye" las
// secciones que cada paquete tiene hoy en la base (las que de verdad se habilitan).
// Al confirmarlo, pon true y la página mostrará estos textos en su lugar.
//
// Propuesta del plan de ventas (13 dic). Difiere de lo que hoy hay en la base:
// - Básico: la base también incluye Personas y roles, y Tareas y alertas.
// - Profesional: la base también incluye Objetivos y planes, y Riesgos.
// - Integral: la base no maneja varias normas por separado.
// - Los límites de usuarios no existen en la app; hoy no se aplican.
// ---------------------------------------------------------------------------
export const MODULOS_POR_PAQUETE_CONFIRMADOS = false;

export const INCLUYE_PROPUESTO: Record<string, string> = {
  Básico: "Control documental y no conformidades. Hasta 10 usuarios.",
  Profesional: "Básico más auditorías internas, acciones correctivas e indicadores. Hasta 25 usuarios.",
  Integral: "Todo, para varias normas (ISO 9001, 22000, 14001 y 45001). Usuarios ilimitados.",
};
