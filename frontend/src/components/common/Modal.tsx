import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";

const ENFOCABLES =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

function elementosEnfocables(contenedor: HTMLElement): HTMLElement[] {
  return Array.from(contenedor.querySelectorAll<HTMLElement>(ENFOCABLES)).filter(
    (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true" && el.getClientRects().length > 0
  );
}

/**
 * Ventana emergente accesible:
 * - Se anuncia como diálogo (role="dialog", aria-modal) con su título como nombre.
 * - Se cierra con Esc.
 * - Retiene el foco del teclado dentro de la ventana mientras está abierta (Tab y Shift+Tab dan la vuelta).
 * - Al abrir pone el foco en el primer campo; al cerrar lo devuelve al botón que la abrió.
 */
export function Modal({
  titulo,
  onClose,
  children,
}: {
  titulo: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const tituloId = useId();
  // Guardamos onClose en una ref para que el efecto de foco no se repita en cada render.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    if (panel) {
      const enfocables = elementosEnfocables(panel);
      // El primer enfocable es el botón de cerrar; si hay un campo después, se prefiere ese.
      const primerCampo = enfocables.find((el) => el.dataset.modalCerrar === undefined);
      (primerCampo ?? enfocables[0] ?? panel).focus();
    }
    return () => {
      if (previo && document.contains(previo)) previo.focus();
    };
  }, []);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onCloseRef.current();
      return;
    }
    if (e.key !== "Tab" || !panelRef.current) return;

    const enfocables = elementosEnfocables(panelRef.current);
    if (enfocables.length === 0) {
      e.preventDefault();
      panelRef.current.focus();
      return;
    }
    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];
    const activo = document.activeElement;

    if (e.shiftKey && (activo === primero || !panelRef.current.contains(activo))) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && (activo === ultimo || !panelRef.current.contains(activo))) {
      e.preventDefault();
      primero.focus();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white shadow-xl focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h3 id={tituloId} className="text-base font-semibold text-slate-800">
            {titulo}
          </h3>
          <button
            type="button"
            onClick={onClose}
            data-modal-cerrar=""
            aria-label="Cerrar ventana"
            title="Cerrar (Esc)"
            className="rounded p-1 text-slate-500 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
