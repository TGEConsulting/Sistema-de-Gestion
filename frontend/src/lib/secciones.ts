import type { ModuloSistema } from "@/types";

// Secciones que un paquete puede habilitar, en el orden en que se muestran.
export const SECCIONES: { valor: ModuloSistema; etiqueta: string }[] = [
  { valor: "DOCUMENTOS", etiqueta: "Documentos" },
  { valor: "OBJETIVOS", etiqueta: "Objetivos y planes" },
  { valor: "RIESGOS", etiqueta: "Riesgos" },
  { valor: "NO_CONFORMIDADES", etiqueta: "No conformidades" },
  { valor: "AUDITORIAS", etiqueta: "Auditorías" },
  { valor: "INDICADORES", etiqueta: "Indicadores" },
  { valor: "PERSONAS", etiqueta: "Personas y roles" },
  { valor: "PROVEEDORES", etiqueta: "Proveedores" },
  { valor: "COMUNICACIONES", etiqueta: "Tareas y alertas" },
  { valor: "GESTION_CAMBIOS", etiqueta: "Gestión de cambios" },
  { valor: "REQUISITOS", etiqueta: "Requisitos legales y de cliente" },
  { valor: "MATRIZ_COMUNICACION", etiqueta: "Matriz de comunicación" },
  { valor: "IMPLEMENTACION", etiqueta: "Implementación 10 meses" },
];

export function etiquetaSeccion(modulo: ModuloSistema): string {
  return SECCIONES.find((s) => s.valor === modulo)?.etiqueta ?? modulo;
}

/** Mensaje del servidor si lo hay; si no, el genérico. */
export function mensajeApi(err: unknown, porDefecto: string): string {
  const data = (err as { response?: { data?: { error?: string } } }).response?.data;
  return data?.error ?? porDefecto;
}
