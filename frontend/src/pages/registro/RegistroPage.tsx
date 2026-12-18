import { useEffect, useId, useState, type FormEvent } from "react";
import { apiClient } from "@/api/client";
import { mensajeApi } from "@/lib/secciones";
import { BOTON_REGISTRO, CAMPO_REGISTRO, ETIQUETA_REGISTRO, MarcoRegistro } from "./MarcoRegistro";

// Alta por cuenta propia: nombre, empresa, correo y teléfono. El correo se verifica con
// un enlace antes de crear la cuenta (ver VerificarCorreoPage).
export function RegistroPage() {
  const id = useId();
  const [diasPrueba, setDiasPrueba] = useState<number | null>(null);
  const [disponible, setDisponible] = useState(true);
  const [form, setForm] = useState({ nombre: "", empresa: "", email: "", telefono: "", sitioWeb: "" });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviadoA, setEnviadoA] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ disponible: boolean; diasPrueba: number }>("/registro/disponible")
      .then(({ data }) => {
        setDisponible(data.disponible);
        setDiasPrueba(data.diasPrueba);
      })
      .catch(() => setDiasPrueba(null));
  }, []);

  function cambiar(campo: keyof typeof form, valor: string) {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await apiClient.post("/registro/prueba", form);
      setEnviadoA(form.email.trim().toLowerCase());
    } catch (err) {
      setError(mensajeApi(err, "No pudimos registrar tu solicitud. Intenta de nuevo."));
    } finally {
      setEnviando(false);
    }
  }

  const dias = diasPrueba ?? 14;

  if (enviadoA) {
    return (
      <MarcoRegistro titulo="Revisa tu correo">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Te enviamos un enlace a <strong>{enviadoA}</strong>. Ábrelo para confirmar tu correo y crear tu contraseña.
          Vale 24 horas.
        </p>
        <p className="mt-3 text-sm text-slate-500">
          Si no lo ves en unos minutos, busca en la carpeta de spam o{" "}
          <button type="button" className="font-medium text-brand-600 hover:underline" onClick={() => setEnviadoA(null)}>
            vuelve a enviarlo
          </button>
          .
        </p>
      </MarcoRegistro>
    );
  }

  return (
    <MarcoRegistro titulo="Prueba gratis" subtitulo={`${dias} días con todas las secciones, sin tarjeta.`}>
      {!disponible && (
        <p className="mb-4 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
          El alta en línea todavía no está disponible. Escríbenos y te damos acceso.
        </p>
      )}
      <form onSubmit={enviar} className="space-y-4">
        <div>
          <label htmlFor={`${id}-nombre`} className={ETIQUETA_REGISTRO}>Tu nombre</label>
          <input id={`${id}-nombre`} required autoComplete="name" value={form.nombre}
            onChange={(e) => cambiar("nombre", e.target.value)} className={CAMPO_REGISTRO} />
        </div>
        <div>
          <label htmlFor={`${id}-empresa`} className={ETIQUETA_REGISTRO}>Empresa</label>
          <input id={`${id}-empresa`} required autoComplete="organization" value={form.empresa}
            onChange={(e) => cambiar("empresa", e.target.value)} className={CAMPO_REGISTRO} />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className={ETIQUETA_REGISTRO}>Correo de trabajo</label>
          <input id={`${id}-email`} type="email" required autoComplete="email" value={form.email}
            onChange={(e) => cambiar("email", e.target.value)} className={CAMPO_REGISTRO} />
        </div>
        <div>
          <label htmlFor={`${id}-telefono`} className={ETIQUETA_REGISTRO}>Teléfono (10 dígitos)</label>
          <input id={`${id}-telefono`} type="tel" required autoComplete="tel" inputMode="tel" value={form.telefono}
            onChange={(e) => cambiar("telefono", e.target.value)} className={CAMPO_REGISTRO} />
        </div>
        {/* Campo trampa para bots: oculto para las personas. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor={`${id}-web`}>Sitio web</label>
          <input id={`${id}-web`} tabIndex={-1} autoComplete="off" value={form.sitioWeb}
            onChange={(e) => cambiar("sitioWeb", e.target.value)} />
        </div>

        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

        <button type="submit" disabled={enviando || !disponible} className={BOTON_REGISTRO}>
          {enviando ? "Enviando..." : "Empezar prueba gratis"}
        </button>
        <p className="text-xs text-slate-500">
          Te enviaremos un enlace para confirmar tu correo. Al terminar la prueba eliges un paquete para seguir.
        </p>
      </form>
    </MarcoRegistro>
  );
}
