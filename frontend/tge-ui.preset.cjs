/* Copia de tailwind.preset.cjs de TGEConsulting/TGE-UI (main, commit f3c9040).
   Cuando SGC instale @tge/ui, borra esta copia y usa require("@tge/ui/tailwind.preset.cjs"). */
/* TGE UI · Preset para Tailwind 3.
   tailwind.config.js:  presets: [require("@tge/ui/tailwind.preset.cjs")]
   Requiere importar tokens.css en el CSS global. */
const v = (name) => `var(${name})`;
module.exports = {
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: v("--tge-color-primary"), foreground: v("--tge-color-on-primary"), soft: v("--tge-color-primary-soft") },
        "brand-green": v("--tge-color-brand-green"),
        accent: { DEFAULT: v("--tge-color-accent"), foreground: v("--tge-color-on-accent") },
        client: v("--tge-color-client-accent"),
        success: v("--tge-color-success"),
        warning: v("--tge-color-warning"),
        danger: v("--tge-color-danger"),
        info: v("--tge-color-info"),
        background: v("--tge-color-bg"),
        surface: v("--tge-color-surface"),
        border: v("--tge-color-border"),
        foreground: v("--tge-color-text"),
        muted: v("--tge-color-text-muted"),
      },
      fontFamily: { sans: [v("--tge-font-sans")] },
      borderRadius: { sm: v("--tge-radius-sm"), md: v("--tge-radius-md"), lg: v("--tge-radius-lg"), xl: v("--tge-radius-xl") },
      boxShadow: { sm: v("--tge-shadow-sm"), md: v("--tge-shadow-md"), lg: v("--tge-shadow-lg") },
      minHeight: { touch: v("--tge-touch-min") },
      minWidth: { touch: v("--tge-touch-min") },
    },
  },
};
