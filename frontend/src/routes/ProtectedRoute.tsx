import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export function ProtectedRoute() {
  const { usuario, cargando } = useAuth();
  const { pathname } = useLocation();

  if (cargando) {
    return <div className="flex h-screen items-center justify-center text-slate-500">Cargando...</div>;
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  // Contraseña inicial pendiente: solo se puede ir a la pantalla de cambio.
  if (usuario.debeCambiarPassword && pathname !== "/cambiar-password") {
    return <Navigate to="/cambiar-password" replace />;
  }

  return <Outlet />;
}
