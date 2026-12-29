import { useEffect, useState } from "react";
import { apiClient } from "@/api/client";

/**
 * Popup de consulta de un documento. El archivo se pide con el token de sesión
 * (responseType blob) y se muestra en un iframe; nunca se expone una URL pública.
 * Solo muestra la vista de consulta (PDF/imagen); la descarga del original es otro
 * endpoint con permiso EDITAR.
 */
export function VisorDocumento({ titulo, endpoint, onClose }: { titulo: string; endpoint: string; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelado = false;
    apiClient
      .get(endpoint, { responseType: "blob" })
      .then((res) => {
        if (cancelado) return;
        objectUrl = URL.createObjectURL(res.data as Blob);
        setUrl(objectUrl);
      })
      .catch(async (e: { response?: { data?: Blob; status?: number } }) => {
        if (cancelado) return;
        let msg = "No se pudo abrir el documento";
        try {
          const texto = await e.response?.data?.text();
          msg = (texto && (JSON.parse(texto) as { message?: string }).message) || msg;
        } catch {
          /* respuesta sin JSON */
        }
        setError(msg);
      });
    return () => {
      cancelado = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [endpoint]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-3 sm:p-6" onClick={onClose}>
      <div className="flex h-full w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
          <h3 className="truncate text-sm font-semibold text-slate-800">{titulo}</h3>
          <div className="ml-3 flex items-center gap-3">
            {url && (
              <button onClick={() => window.open(url, "_blank", "noopener")} className="text-xs text-brand-600 hover:underline" title="Si el visor no se muestra (p. ej. en móvil), ábrelo en una pestaña">
                Abrir en pestaña
              </button>
            )}
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600" aria-label="Cerrar">
              ✕
            </button>
          </div>
        </div>
        <div className="flex-1 bg-slate-100">
          {error ? (
            <p className="p-6 text-sm text-slate-500">{error}</p>
          ) : url ? (
            <iframe title={titulo} src={url} className="h-full w-full border-0" />
          ) : (
            <p className="p-6 text-sm text-slate-400">Cargando documento…</p>
          )}
        </div>
      </div>
    </div>
  );
}
