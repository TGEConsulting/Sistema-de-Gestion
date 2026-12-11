import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export function ProtectedRoute() {
  const { usuario, cargando } = useAuth();
  const { pathname } = useLocation();

  if (cargando) {
    return <div className="flex h-screen items-center justify-center text-slate-500">Cargando...</div>;
  }

  if (!usuario) {
    // Sin sesión: la raíz muestra la landing pública; cualquier otra ruta pide login.
    return <Navigate to={pathname === "/" ? "/inicio" : "/login"} replace />;
  }

  return <Outlet />;
}
