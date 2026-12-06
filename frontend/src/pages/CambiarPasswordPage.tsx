import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import logoLaQuinta from "@/assets/logo-la-quinta.png";

const inputClass =
  "mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

/**
 * Cambio de contraseña por el propio usuario. Es obligatorio en el primer ingreso
 * (contraseña inicial asignada por el administrador o la semilla) y está disponible
 * después desde el menú de usuario.
 */
export function CambiarPasswordPage() {
  const { usuario, cambiarPassword, logout } = useAuth();
  const navigate = useNavigate();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const obligatorio = Boolean(usuario?.debeCambiarPassword);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (nueva !== confirmar) {
      setError("La confirmación no coincide con la contraseña nueva");
      return;
    }
    if (nueva.length < 10 || !/[A-Za-z]/.test(nueva) || !/\d/.test(nueva)) {
      setError("La contraseña nueva debe tener al menos 10 caracteres e incluir letras y números");
      return;
    }
    setEnviando(true);
    try {
      await cambiarPassword(actual, nueva);
      navigate("/", { replace: true });
    } catch (err) {
      const msg = (err as { response?: { data?: { error?: string; details?: unknown } } })?.response?.data;
      setError(msg?.error ?? "No se pudo cambiar la contraseña");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 dark:bg-slate-950">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <img src={logoLaQuinta} alt="La Quinta" className="mx-auto w-24" />
        <h1 className="mt-3 text-center text-xl font-bold text-brand-800 dark:text-brand-400">
          {obligatorio ? "Crea tu contraseña" : "Cambiar contraseña"}
        </h1>
        <p className="mt-1 text-center text-sm text-slate-500">
          {obligatorio
            ? "Tu contraseña inicial fue asignada por el administrador. Para continuar debes definir una propia."
            : usuario?.email}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300">Contraseña actual</label>
            <input type="password" required autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300">Contraseña nueva</label>
            <input type="password" required autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} className={inputClass} />
            <p className="mt-1 text-xs text-slate-400">Mínimo 10 caracteres, con letras y números.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300">Confirmar contraseña nueva</label>
            <input type="password" required autoComplete="new-password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} className={inputClass} />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button type="submit" disabled={enviando} className="w-full rounded-md bg-brand-600 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
            {enviando ? "Guardando..." : "Guardar contraseña"}
          </button>
        </form>

        <div className="mt-4 flex justify-between text-xs">
          {!obligatorio && (
            <button onClick={() => navigate(-1)} className="text-slate-500 hover:underline">
              Volver
            </button>
          )}
          <button onClick={() => { logout(); navigate("/login", { replace: true }); }} className="ml-auto text-slate-500 hover:underline">
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
