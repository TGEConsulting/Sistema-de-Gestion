import axios from "axios";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:4000/api",
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("sgc_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Contraseña inicial pendiente: todo lo demás responde 403 hasta cambiarla.
    if (error.response?.status === 403 && error.response?.data?.details?.code === "PASSWORD_CHANGE_REQUIRED") {
      if (window.location.pathname !== "/cambiar-password") window.location.href = "/cambiar-password";
    }
    // La prueba gratis terminó mientras la persona usaba la app: se recarga en
    // Suscripción, donde la app explica qué sigue.
    if (error.response?.status === 403 && error.response.data?.details?.codigo === "PRUEBA_VENCIDA") {
      if (window.location.pathname !== "/suscripcion") {
        window.location.href = "/suscripcion";
      }
    }
    if (error.response?.status === 401) {
      localStorage.removeItem("sgc_token");
      localStorage.removeItem("sgc_usuario");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);
