import { Link, Navigate, Outlet } from "react-router-dom";
import { IconoSGC } from "@/components/common/LogoSGC";
import { useAuth } from "@/context/AuthContext";
import { useDarkMode } from "@/hooks/useDarkMode";

const BOTON =
  "rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";

// Panel de quien administra la plataforma (empresas, paquetes y pruebas gratis). Va aparte
// de la app que usan las empresas: no comparte su menú, su buscador ni sus avisos.
export function SuperadminLayout() {
  const { usuario, logout } = useAuth();
  const { oscuro, toggle } = useDarkMode();

  if (!usuario?.esSuperadmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900 sm:px-6">
        <div className="flex items-center gap-2">
          <IconoSGC className="h-9 w-9" />
          <div>
            <p className="text-lg font-bold leading-tight text-brand-800 dark:text-brand-400">
              Panel de superadmin
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Gestión SGC · {usuario.nombre}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggle}
            title={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            aria-label={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            className={BOTON}
          >
            {oscuro ? "☀️" : "🌙"}
          </button>
          {usuario.empresa && (
            <Link to="/" className={BOTON}>
              Ir a la app
            </Link>
          )}
          <button onClick={logout} className={BOTON}>
            Cerrar sesión
          </button>
        </div>
      </header>
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
