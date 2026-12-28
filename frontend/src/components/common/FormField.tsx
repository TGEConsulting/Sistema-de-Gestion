import { Children, cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";

type CampoProps = { id?: string; required?: boolean };

/**
 * Etiqueta + campo. La etiqueta queda enlazada al campo (htmlFor/id), así que
 * al tocar la etiqueta se enfoca el campo y los lectores de pantalla leen su nombre.
 *
 * El id se genera solo y se le pasa al único hijo (input, select, textarea o
 * FileUpload). Si el hijo ya trae su propio id, se respeta. Si el campo es
 * obligatorio (required), se muestra un asterisco.
 */
export function FormField({ label, children }: { label: string; children: ReactNode }) {
  const idGenerado = useId();
  const hijos = Children.toArray(children);
  const unico = hijos.length === 1 && isValidElement<CampoProps>(hijos[0]) ? (hijos[0] as ReactElement<CampoProps>) : null;

  const id = unico?.props.id ?? idGenerado;
  const obligatorio = Boolean(unico?.props.required);
  const campo = unico && !unico.props.id ? cloneElement(unico, { id }) : children;

  return (
    <div>
      <label htmlFor={unico ? id : undefined} className="block text-sm font-medium text-slate-600">
        {label}
        {obligatorio && (
          <span className="ml-0.5 text-red-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <div className="mt-1">{campo}</div>
    </div>
  );
}

export const inputClass =
  "w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";
