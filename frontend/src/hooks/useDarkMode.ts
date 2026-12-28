import { useEffect, useLayoutEffect, useState } from "react";

function leerPreferenciaInicial(): boolean {
  const guardada = localStorage.getItem("sgc_tema");
  if (guardada) return guardada === "oscuro";
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

/**
 * Modo oscuro de las páginas públicas (inicio y login), que sí lo tienen completo.
 */
export function useDarkMode() {
  const [oscuro, setOscuro] = useState(leerPreferenciaInicial);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", oscuro);
    localStorage.setItem("sgc_tema", oscuro ? "oscuro" : "claro");
  }, [oscuro]);

  return { oscuro, toggle: () => setOscuro((v) => !v) };
}

/**
 * Dentro de la app (todo lo que va con menú lateral) el modo oscuro está apagado:
 * tablas, tarjetas y ventanas no tienen colores oscuros y se veían blancas sobre
 * fondo oscuro. Se vuelve a encender cuando la app use las variables de color
 * de TGE UI con modo claro y oscuro.
 *
 * Al salir de la app (por ejemplo al cerrar sesión) se respeta otra vez la
 * preferencia guardada para las páginas públicas.
 */
export function useForzarModoClaro() {
  useLayoutEffect(() => {
    document.documentElement.classList.remove("dark");
    return () => {
      document.documentElement.classList.toggle("dark", leerPreferenciaInicial());
    };
  }, []);
}
