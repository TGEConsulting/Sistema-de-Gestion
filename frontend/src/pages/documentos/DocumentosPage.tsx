import { useEffect, useRef, useState } from "react";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { DataTable, type Columna } from "@/components/common/DataTable";
import { Badge } from "@/components/common/Badge";
import { Modal } from "@/components/common/Modal";
import { FormField, inputClass } from "@/components/common/FormField";
import { Pagination } from "@/components/common/Pagination";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import { descargarArchivo } from "@/lib/descargas";
import type { Area, Documento, TipoDocumento, Usuario, VersionDocumento } from "@/types";
import { VisorDocumento } from "./VisorDocumento";

const ESTADO_COLOR = {
  BORRADOR: "gris",
  EN_REVISION: "amarillo",
  APROBADO: "verde",
  OBSOLETO: "rojo",
} as const;

function useCatalogos() {
  const [tipos, setTipos] = useState<TipoDocumento[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);

  useEffect(() => {
    apiClient.get<TipoDocumento[]>("/tipos-documento").then((res) => setTipos(res.data));
    apiClient.get<Area[]>("/areas").then((res) => setAreas(res.data));
    apiClient.get<Usuario[]>("/usuarios").then((res) => setUsuarios(res.data));
  }, []);

  return { tipos, areas, usuarios };
}

function NuevoDocumentoForm({
  tipos,
  areas,
  usuarios,
  onCreado,
  onCancelar,
}: {
  tipos: TipoDocumento[];
  areas: Area[];
  usuarios: Usuario[];
  onCreado: () => void;
  onCancelar: () => void;
}) {
  const [form, setForm] = useState({
    codigo: "",
    titulo: "",
    tipoDocumentoId: "",
    areaId: "",
    responsableId: "",
    proximaRevision: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await apiClient.post("/documentos", {
        ...form,
        proximaRevision: form.proximaRevision || undefined,
      });
      onCreado();
    } catch {
      setError("No se pudo crear el documento. Verifica los datos.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <FormField label="Código">
        <input
          required
          className={inputClass}
          value={form.codigo}
          onChange={(e) => setForm({ ...form, codigo: e.target.value })}
        />
      </FormField>
      <FormField label="Título">
        <input
          required
          className={inputClass}
          value={form.titulo}
          onChange={(e) => setForm({ ...form, titulo: e.target.value })}
        />
      </FormField>
      <FormField label="Tipo de documento">
        <select
          required
          className={inputClass}
          value={form.tipoDocumentoId}
          onChange={(e) => setForm({ ...form, tipoDocumentoId: e.target.value })}
        >
          <option value="">Selecciona...</option>
          {tipos.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Área">
        <select
          required
          className={inputClass}
          value={form.areaId}
          onChange={(e) => setForm({ ...form, areaId: e.target.value })}
        >
          <option value="">Selecciona...</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nombre}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Responsable">
        <select
          required
          className={inputClass}
          value={form.responsableId}
          onChange={(e) => setForm({ ...form, responsableId: e.target.value })}
        >
          <option value="">Selecciona...</option>
          {usuarios.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nombre}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Próxima revisión (opcional)">
        <input
          type="date"
          className={inputClass}
          value={form.proximaRevision}
          onChange={(e) => setForm({ ...form, proximaRevision: e.target.value })}
        />
      </FormField>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancelar} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600">
          Cancelar
        </button>
        <button
          type="submit"
          disabled={enviando}
          className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {enviando ? "Creando..." : "Crear documento"}
        </button>
      </div>
    </form>
  );
}

function formatoTamano(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Archivos de la versión vigente, según el permiso del rol en DOCUMENTOS:
 *  - VER (todos): consulta en popup (PDF) — no se entrega el original editable.
 *  - EDITAR/APROBAR (ADMIN, AUDITOR, RESPONSABLE_PROCESO): además descarga del original y carga de archivos.
 * El backend aplica las mismas reglas en cada endpoint.
 */
function ArchivosDocumento({
  documento,
  version,
  puedeEditar,
  onCambio,
}: {
  documento: Documento;
  version: VersionDocumento | null | undefined;
  puedeEditar: boolean;
  onCambio: () => void;
}) {
  const [verPopup, setVerPopup] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const originalRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);

  const archivos = version?.archivos ?? [];
  const original = archivos.find((a) => a.tipo === "ORIGINAL");
  const pdf = archivos.find((a) => a.tipo === "PDF");
  const visible = pdf ?? (original && /^(application\/pdf|image\/)/.test(original.mime) ? original : undefined);

  async function subir() {
    const fOriginal = originalRef.current?.files?.[0];
    const fPdf = pdfRef.current?.files?.[0];
    if (!fOriginal && !fPdf) {
      setMensaje("Selecciona el original y/o el PDF de consulta");
      return;
    }
    const form = new FormData();
    if (fOriginal) form.append("original", fOriginal);
    if (fPdf) form.append("pdf", fPdf);
    setSubiendo(true);
    setMensaje(null);
    try {
      await apiClient.post(`/documentos/${documento.id}/archivo`, form, { headers: { "Content-Type": "multipart/form-data" } });
      if (originalRef.current) originalRef.current.value = "";
      if (pdfRef.current) pdfRef.current.value = "";
      setMensaje("Archivos guardados");
      onCambio();
    } catch (e) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setMensaje(msg ?? "No se pudo cargar el archivo");
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm">
          <p className="font-semibold text-slate-600">Archivo de la versión vigente{version ? ` (v${version.numeroVersion})` : ""}</p>
          {archivos.length === 0 ? (
            <p className="text-slate-400">Aún no se ha cargado el archivo de este documento.</p>
          ) : (
            <ul className="mt-1 space-y-0.5 text-xs text-slate-500">
              {pdf && <li>Vista de consulta: {pdf.nombre} · {formatoTamano(pdf.tamano)}</li>}
              {original && <li>Original: {original.nombre} · {formatoTamano(original.tamano)}{puedeEditar ? "" : " (solo con permiso de edición)"}</li>}
            </ul>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {visible && (
            <button onClick={() => setVerPopup(true)} className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700">
              Ver documento
            </button>
          )}
          {puedeEditar && original && (
            <button
              onClick={() => descargarArchivo(`/documentos/${documento.id}/archivo/descargar`, {}, original.nombre)}
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              Descargar original
            </button>
          )}
        </div>
      </div>

      {puedeEditar && (
        <div className="mt-3 grid gap-2 border-t border-slate-200 pt-3 text-xs text-slate-600 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="block">
            <span className="font-medium">Original (xlsx, docx, pdf…)</span>
            <input ref={originalRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.webp" className="mt-1 block w-full text-xs" />
          </label>
          <label className="block">
            <span className="font-medium">PDF de consulta (popup)</span>
            <input ref={pdfRef} type="file" accept="application/pdf" className="mt-1 block w-full text-xs" />
          </label>
          <button disabled={subiendo} onClick={subir} className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            {subiendo ? "Cargando…" : "Cargar"}
          </button>
          {mensaje && <p className="sm:col-span-3">{mensaje}</p>}
        </div>
      )}

      {verPopup && (
        <VisorDocumento
          titulo={`${documento.codigo} — ${documento.titulo}`}
          endpoint={`/documentos/${documento.id}/archivo/ver`}
          onClose={() => setVerPopup(false)}
        />
      )}
    </div>
  );
}

function DetalleDocumento({ documentoId, onCerrar, onCambio }: { documentoId: string; onCerrar: () => void; onCambio: () => void }) {
  const { usuario } = useAuth();
  // Misma matriz que el backend (DOCUMENTOS): ADMIN/AUDITOR aprueban, RESPONSABLE_PROCESO edita, LECTURA solo ve.
  const puedeAprobar = usuario?.rol === "ADMIN" || usuario?.rol === "AUDITOR";
  const puedeEditar = puedeAprobar || usuario?.rol === "RESPONSABLE_PROCESO";
  const [documento, setDocumento] = useState<Documento | null>(null);
  const [accionando, setAccionando] = useState(false);

  function recargar() {
    apiClient.get<Documento>(`/documentos/${documentoId}`).then((res) => setDocumento(res.data));
  }

  useEffect(recargar, [documentoId]);

  async function ejecutar(accion: () => Promise<unknown>) {
    setAccionando(true);
    try {
      await accion();
      recargar();
      onCambio();
    } catch {
      // el usuario puede reintentar; se podría mostrar un toast aquí
    } finally {
      setAccionando(false);
    }
  }

  if (!documento) return <p className="text-sm text-slate-400">Cargando...</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">{documento.codigo}</p>
          <h4 className="text-lg font-semibold text-slate-800">{documento.titulo}</h4>
        </div>
        <Badge color={ESTADO_COLOR[documento.estado]}>{documento.estado}</Badge>
      </div>

      <div className="flex flex-wrap gap-2">
        {puedeEditar && documento.estado === "BORRADOR" && (
          <button
            disabled={accionando}
            onClick={() => ejecutar(() => apiClient.post(`/documentos/${documentoId}/enviar-revision`))}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          >
            Enviar a revisión
          </button>
        )}
        {puedeAprobar && documento.estado === "EN_REVISION" && (
          <button
            disabled={accionando}
            onClick={() => ejecutar(() => apiClient.post(`/documentos/${documentoId}/aprobar`))}
            className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Aprobar
          </button>
        )}
        {documento.estado === "APROBADO" && (
          <>
            {puedeEditar && (
              <>
                <button
                  disabled={accionando}
                  onClick={() =>
                    ejecutar(() => apiClient.post(`/documentos/${documentoId}/versiones`, {}))
                  }
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Nueva versión
                </button>
                <button
                  disabled={accionando}
                  onClick={() => ejecutar(() => apiClient.post(`/documentos/${documentoId}/obsoleto`))}
                  className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                >
                  Marcar obsoleto
                </button>
              </>
            )}
            <button
              disabled={accionando}
              onClick={() =>
                ejecutar(() => apiClient.post(`/documentos/${documentoId}/evidencias-lectura`, {}))
              }
              className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
            >
              Registrar mi lectura
            </button>
          </>
        )}
      </div>

      <ArchivosDocumento
        documento={documento}
        version={(documento.versionVigente as VersionDocumento | null | undefined) ?? documento.versiones?.[documento.versiones.length - 1]}
        puedeEditar={puedeEditar}
        onCambio={() => { recargar(); onCambio(); }}
      />

      <div>
        <h5 className="mb-2 text-sm font-semibold text-slate-600">Historial de versiones</h5>
        <div className="overflow-hidden rounded-md border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-1.5 text-left font-medium text-slate-500">#</th>
                <th className="px-3 py-1.5 text-left font-medium text-slate-500">Estado</th>
                <th className="px-3 py-1.5 text-left font-medium text-slate-500">Creado por</th>
                <th className="px-3 py-1.5 text-left font-medium text-slate-500">Aprobado por</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {documento.versiones?.map((v) => (
                <tr key={v.id}>
                  <td className="px-3 py-1.5">{v.numeroVersion}</td>
                  <td className="px-3 py-1.5">
                    <Badge color={ESTADO_COLOR[v.estado]}>{v.estado}</Badge>
                  </td>
                  <td className="px-3 py-1.5">{v.creadoPor.nombre}</td>
                  <td className="px-3 py-1.5">{v.aprobadoPor?.nombre ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={onCerrar} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600">
          Cerrar
        </button>
      </div>
    </div>
  );
}

export function DocumentosPage() {
  const { usuario } = useAuth();
  const puedeEditar = usuario?.rol === "ADMIN" || usuario?.rol === "AUDITOR" || usuario?.rol === "RESPONSABLE_PROCESO";
  const { tipos, areas, usuarios } = useCatalogos();
  const [filtros, setFiltros] = useState({ tipoDocumentoId: "", areaId: "", estado: "", q: "" });
  const [mostrarForm, setMostrarForm] = useState(false);
  const [documentoSeleccionado, setDocumentoSeleccionado] = useState<string | null>(null);
  const [visor, setVisor] = useState<{ id: string; titulo: string } | null>(null);

  const {
    items: documentos,
    pagination,
    setPage,
    cargando,
    recargar: recargarLista,
  } = usePaginatedList<Documento>("/documentos", filtros);

  const columnas: Columna<Documento>[] = [
    { encabezado: "Código", render: (d) => d.codigo },
    { encabezado: "Título", render: (d) => d.titulo },
    { encabezado: "Tipo", render: (d) => d.tipoDocumento?.nombre ?? "—" },
    { encabezado: "Área", render: (d) => d.area?.nombre ?? "—" },
    { encabezado: "Responsable", render: (d) => d.responsable?.nombre ?? "—" },
    {
      encabezado: "Estado",
      render: (d) => <Badge color={ESTADO_COLOR[d.estado]}>{d.estado}</Badge>,
    },
    {
      encabezado: "Archivo",
      render: (d) => {
        const tipos = d.versionVigente?.archivos?.map((a) => a.tipo) ?? [];
        if (tipos.length === 0) return <span className="text-xs text-slate-300">—</span>;
        return (
          <button
            onClick={() => setVisor({ id: d.id, titulo: `${d.codigo} — ${d.titulo}` })}
            title={tipos.includes("PDF") ? "Ver PDF de consulta" : "Ver archivo"}
            className="text-xs font-medium text-brand-600 hover:underline"
          >
            📄 Ver
          </button>
        );
      },
    },
    {
      encabezado: "",
      render: (d) => (
        <button onClick={() => setDocumentoSeleccionado(d.id)} className="text-sm font-medium text-brand-600 hover:underline">
          Detalle
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-800">Gestión Documental</h1>
        <div className="flex gap-2">
          <button
            onClick={() => descargarArchivo("/documentos/export", filtros, "documentos.xlsx")}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
          >
            Exportar a Excel
          </button>
          <button
            onClick={() => descargarArchivo("/documentos/lista-maestra/export", {}, "PR-IMS-01-F01 Lista Maestra.xlsx")}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
            title="Lista Maestra con cláusulas, evidencias, gerencias L/P/A, carpeta y estado"
          >
            Lista Maestra
          </button>
          {puedeEditar && (
            <button
              onClick={() => setMostrarForm(true)}
              className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
            >
              + Nuevo documento
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <select
          className={`${inputClass} w-auto`}
          value={filtros.tipoDocumentoId}
          onChange={(e) => setFiltros({ ...filtros, tipoDocumentoId: e.target.value })}
        >
          <option value="">Todos los tipos</option>
          {tipos.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </select>
        <select
          className={`${inputClass} w-auto`}
          value={filtros.areaId}
          onChange={(e) => setFiltros({ ...filtros, areaId: e.target.value })}
        >
          <option value="">Todas las áreas</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nombre}
            </option>
          ))}
        </select>
        <select
          className={`${inputClass} w-auto`}
          value={filtros.estado}
          onChange={(e) => setFiltros({ ...filtros, estado: e.target.value })}
        >
          <option value="">Todos los estados</option>
          {Object.keys(ESTADO_COLOR).map((estado) => (
            <option key={estado} value={estado}>
              {estado}
            </option>
          ))}
        </select>
        <input
          placeholder="Buscar por código o título..."
          className={`${inputClass} w-64`}
          value={filtros.q}
          onChange={(e) => setFiltros({ ...filtros, q: e.target.value })}
        />
      </div>

      {cargando ? (
        <p className="text-sm text-slate-400">Cargando documentos...</p>
      ) : (
        <>
          <DataTable columnas={columnas} filas={documentos} vacio="No hay documentos registrados." />
          {pagination && <Pagination meta={pagination} onPageChange={setPage} />}
        </>
      )}

      {mostrarForm && (
        <Modal titulo="Nuevo documento" onClose={() => setMostrarForm(false)}>
          <NuevoDocumentoForm
            tipos={tipos}
            areas={areas}
            usuarios={usuarios}
            onCreado={() => {
              setMostrarForm(false);
              recargarLista();
            }}
            onCancelar={() => setMostrarForm(false)}
          />
        </Modal>
      )}

      {documentoSeleccionado && (
        <Modal titulo="Detalle del documento" onClose={() => setDocumentoSeleccionado(null)}>
          <DetalleDocumento
            documentoId={documentoSeleccionado}
            onCerrar={() => setDocumentoSeleccionado(null)}
            onCambio={recargarLista}
          />
        </Modal>
      )}

      {visor && (
        <VisorDocumento titulo={visor.titulo} endpoint={`/documentos/${visor.id}/archivo/ver`} onClose={() => setVisor(null)} />
      )}
    </div>
  );
}
