import tgeUiPreset from "./tge-ui.preset.cjs";

/** @type {import('tailwindcss').Config} */
export default {
  // Preset de TGE UI: colores por función (primary, accent, success, surface, muted...),
  // radios, sombras y letra Inter, todo desde las variables de src/styles/tge-ui/tokens.css.
  presets: [tgeUiPreset],
  // SGC sigue con la clase "dark" en <html> (el preset usa data-theme="dark").
  // Dentro de la app el modo oscuro está apagado; ver hooks/useDarkMode.ts.
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Escala "brand" sobre el azul TGE (#003A71 en el 600, el tono de los botones),
        // para que las pantallas actuales cambien al color de la marca sin tocarlas una por una.
        // 50 = --tge-color-primary-soft, 600 = --tge-color-primary, 700 = --tge-color-primary-hover,
        // 300 = azul de modo oscuro. Las pantallas nuevas deben usar las clases del preset
        // (bg-primary, text-muted, etc.).
        brand: {
          50: "#E6EEF7",
          100: "#CCDCEE",
          200: "#A3C8EE",
          300: "#7FB2E5",
          400: "#5A9AD9",
          500: "#1F5F9E",
          600: "#003A71",
          700: "#002C57",
          800: "#00264A",
          900: "#001A33",
        },
      },
    },
  },
  plugins: [],
};
