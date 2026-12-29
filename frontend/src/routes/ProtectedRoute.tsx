import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

function PruebaTerminada() {
  const { logout } = useAuth();
  return (
    <div className="flex h-screen items-center justify-center bg-slate-50 px-4">
      <div className="max-w-sm rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-slate-800">Terminó la prueba gratis</h1>
        <p className="mt-2 text-sm text-slate-600">
          La prueba de tu empresa terminó. Pide al administrador de tu empresa que contrate un paquete para
          seguir usando la app. Tus datos se conservan.
        </p>
        <button onClick={logout} className="mt-5 rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}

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

  // Prueba gratis terminada sin pagar: el ADMIN solo ve Suscripción para contratar; el
  // resto del equipo ve un aviso. El servidor bloquea lo demás de todas formas.
  if (usuario.prueba?.vencida && !usuario.esSuperadmin) {
    if (usuario.rol !== "ADMIN") return <PruebaTerminada />;
    if (pathname !== "/suscripcion") return <Navigate to="/suscripcion" replace />;
  }

  // Contraseña inicial pendiente: solo se puede ir a la pantalla de cambio.
  if (usuario.debeCambiarPassword && pathname !== "/cambiar-password") {
    return <Navigate to="/cambiar-password" replace />;
  }

  return <Outlet />;
}
