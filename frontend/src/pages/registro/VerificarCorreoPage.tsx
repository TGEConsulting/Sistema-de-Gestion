import { useEffect, useId, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { mensajeApi } from "@/lib/secciones";
import type { UsuarioSesion } from "@/types";
import { BOTON_REGISTRO, CAMPO_REGISTRO, ETIQUETA_REGISTRO, MarcoRegistro } from "./MarcoRegistro";

interface DatosAlta {
  nombre: string;
  email: string;
  empresa: string;
  diasPrueba: number;
}

// El token llega después de # en el enlace del correo (no viaja al servidor web).
function leerToken(): string {
  return new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
}

export function VerificarCorreoPage() {
  const id = useId();
  const navigate = useNavigate();
  const { iniciarSesion } = useAuth();
  const [token] = useState(leerToken);
  const [alta, setAlta] = useState<DatosAlta | null>(null);
  const [errorEnlace, setErrorEnlace] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!token) {
      setErrorEnlace("Este enlace está incompleto. Ábrelo tal como llegó en el correo.");
      return;
    }
    apiClient
      .post<DatosAlta>("/registro/consultar", { token })
      .then(({ data }) => setAlta(data))
      .catch((err) => setErrorEnlace(mensajeApi(err, "El enlace no es válido o ya venció.")));
  }, [token]);

  async function crearCuenta(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirmacion) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setEnviando(true);
    try {
      const { data } = await apiClient.post<{ token: string; usuario: UsuarioSesion }>("/registro/verificar", {
        token,
        password,
      });
      // Quita el token de la barra de direcciones antes de entrar.
      window.history.replaceState(null, "", window.location.pathname);
      iniciarSesion(data);
      navigate("/", { replace: true });
    } catch (err) {
      setError(mensajeApi(err, "No pudimos crear tu cuenta. Intenta de nuevo."));
      setEnviando(false);
    }
  }

  if (errorEnlace) {
    return (
      <MarcoRegistro titulo="Enlace no válido">
        <p className="text-sm text-slate-600 dark:text-slate-300">{errorEnlace}</p>
        <Link to="/registro" className={`${BOTON_REGISTRO} mt-4 block text-center`}>
          Pedir un enlace nuevo
        </Link>
      </MarcoRegistro>
    );
  }

  if (!alta) {
    return (
      <MarcoRegistro titulo="Confirmando tu correo">
        <p className="text-center text-sm text-slate-500">Cargando...</p>
      </MarcoRegistro>
    );
  }

  return (
    <MarcoRegistro titulo="Correo confirmado" subtitulo={`Crea tu contraseña para empezar tus ${alta.diasPrueba} días de prueba.`}>
      <dl className="mb-4 space-y-1 rounded-md bg-slate-50 p-3 text-sm dark:bg-slate-800">
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Correo</dt><dd className="truncate font-medium">{alta.email}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Empresa</dt><dd className="truncate font-medium">{alta.empresa}</dd></div>
      </dl>
      <form onSubmit={crearCuenta} className="space-y-4">
        <div>
          <label htmlFor={`${id}-pass`} className={ETIQUETA_REGISTRO}>Contraseña (mínimo 8 caracteres)</label>
          <input id={`${id}-pass`} type="password" required minLength={8} autoComplete="new-password"
            value={password} onChange={(e) => setPassword(e.target.value)} className={CAMPO_REGISTRO} />
        </div>
        <div>
          <label htmlFor={`${id}-pass2`} className={ETIQUETA_REGISTRO}>Repite la contraseña</label>
          <input id={`${id}-pass2`} type="password" required minLength={8} autoComplete="new-password"
            value={confirmacion} onChange={(e) => setConfirmacion(e.target.value)} className={CAMPO_REGISTRO} />
        </div>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <button type="submit" disabled={enviando} className={BOTON_REGISTRO}>
          {enviando ? "Creando tu cuenta..." : "Entrar a SGC System"}
        </button>
      </form>
    </MarcoRegistro>
  );
}
