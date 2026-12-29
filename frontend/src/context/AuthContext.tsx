import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiClient } from "@/api/client";
import type { UsuarioSesion } from "@/types";

interface AuthContextValue {
  usuario: UsuarioSesion | null;
  cargando: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginConGoogle: (credential: string) => Promise<void>;
  cambiarPassword: (passwordActual: string, passwordNueva: string) => Promise<void>;
  // Para una sesión que el servidor entrega por otra vía (verificación del alta de prueba).
  iniciarSesion: (data: { token: string; usuario: UsuarioSesion }) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("sgc_token");
    const usuarioGuardado = localStorage.getItem("sgc_usuario");
    if (!token || !usuarioGuardado) {
      setCargando(false);
      return;
    }
    setUsuario(JSON.parse(usuarioGuardado));
    // Se refresca desde el servidor: el paquete o las secciones de la empresa pudieron
    // cambiar desde el último inicio de sesión.
    apiClient
      .get<UsuarioSesion>("/auth/me")
      .then(({ data }) => {
        const fresco: UsuarioSesion = {
          id: data.id,
          nombre: data.nombre,
          email: data.email,
          rol: data.rol,
          esSuperadmin: data.esSuperadmin,
          empresa: data.empresa,
          secciones: data.secciones,
          prueba: data.prueba ?? null,
        };
        localStorage.setItem("sgc_usuario", JSON.stringify(fresco));
        setUsuario(fresco);
      })
      .catch(() => {
        // Un 401 ya lo maneja el interceptor (cierra la sesión); otros errores
        // dejan la sesión guardada.
      })
      .finally(() => setCargando(false));
  }, []);

  function guardarSesion(data: { token: string; usuario: UsuarioSesion }) {
    localStorage.setItem("sgc_token", data.token);
    localStorage.setItem("sgc_usuario", JSON.stringify(data.usuario));
    setUsuario(data.usuario);
  }

  async function login(email: string, password: string) {
    const { data } = await apiClient.post("/auth/login", { email, password });
    guardarSesion(data);
  }

  async function loginConGoogle(credential: string) {
    const { data } = await apiClient.post("/auth/google", { credential });
    guardarSesion(data);
  }

  async function cambiarPassword(passwordActual: string, passwordNueva: string) {
    const { data } = await apiClient.post("/auth/cambiar-password", { passwordActual, passwordNueva });
    guardarSesion(data); // sesión nueva: el cambio invalida los tokens anteriores
  }

  function logout() {
    localStorage.removeItem("sgc_token");
    localStorage.removeItem("sgc_usuario");
    setUsuario(null);
  }

  const value = useMemo(
    () => ({ usuario, cargando, login, loginConGoogle, cambiarPassword, iniciarSesion: guardarSesion, logout }),
    [usuario, cargando]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
