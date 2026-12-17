/**
 * Colores de TGE UI para lo que no puede leer variables CSS (gráficas de recharts,
 * SVG con fill fijo). Valores de src/styles/tge-ui/tokens.css (modo claro).
 * En pantallas usa siempre las clases de Tailwind (bg-primary, text-muted...).
 */
export const COLORES_TGE = {
  primario: "#003A71", // --tge-color-primary
  verdeMarca: "#0A9643", // --tge-color-brand-green
  textoSutil: "#64748B", // --tge-color-text-subtle
} as const;
