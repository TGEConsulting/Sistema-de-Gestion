import { useEffect, useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { Modal } from "@/components/common/Modal";
import { SECCIONES, etiquetaSeccion, mensajeApi } from "@/lib/secciones";
import { PruebasPlataforma } from "./PruebasPlataforma";
import { etiquetaEstadoSuscripcion, formatoPrecio, leerPrecio, precioATexto } from "@/lib/precios";
import type { EmpresaPlataforma, EstadoEmpresa, ModuloSistema, Paquete } from "@/types";

type Pestana = "empresas" | "paquetes" | "pruebas";

const CAMPO =
  "w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";
const BOTON_PRINCIPAL =
  "rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60";
const BOTON_SECUNDARIO =
  "rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800";

export function PlataformaPage() {
  const { usuario } = useAuth();
  const [pestana, setPestana] = useState<Pestana>("empresas");
  const [empresas, setEmpresas] = useState<EmpresaPlataforma[]>([]);
  const [paquetes, setPaquetes] = useState<Paquete[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editandoEmpresa, setEditandoEmpresa] = useState<EmpresaPlataforma | "nueva" | null>(null);
  const [editandoPaquete, setEditandoPaquete] = useState<Paquete | "nuevo" | null>(null);

  async function cargar() {
    try {
      const [resEmpresas, resPaquetes] = await Promise.all([
        apiClient.get<EmpresaPlataforma[]>("/plataforma/empresas"),
        apiClient.get<Paquete[]>("/plataforma/paquetes"),
      ]);
      setEmpresas(resEmpresas.data);
      setPaquetes(resPaquetes.data);
      setError(null);
    } catch (err) {
      setError(mensajeApi(err, "No se pudieron cargar las empresas y los paquetes."));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    if (usuario?.esSuperadmin) cargar();
  }, [usuario?.esSuperadmin]);

  if (!usuario?.esSuperadmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Plataforma</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Empresas suscritas y los paquetes que definen qué secciones tiene cada una y cuánto cuestan.
        </p>
      </div>

      <div className="flex gap-1 border-b border-slate-200 dark:border-slate-700" role="tablist">
        {(
          [
            ["empresas", `Empresas (${empresas.length})`],
            ["paquetes", `Paquetes (${paquetes.length})`],
            ["pruebas", "Pruebas gratis"],
          ] as const
        ).map(([valor, etiqueta]) => (
          <button
            key={valor}
            role="tab"
            aria-selected={pestana === valor}
            onClick={() => setPestana(valor)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${
              pestana === valor
                ? "border-brand-600 text-brand-700 dark:text-brand-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            {etiqueta}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {cargando ? (
        <p className="text-sm text-slate-400">Cargando...</p>
      ) : pestana === "empresas" ? (
        <TablaEmpresas
          empresas={empresas}
          onNueva={() => setEditandoEmpresa("nueva")}
          onEditar={setEditandoEmpresa}
          hayPaquetes={paquetes.some((p) => p.activo)}
        />
      ) : pestana === "pruebas" ? (
        <PruebasPlataforma paquetes={paquetes} />
      ) : (
        <ListaPaquetes
          paquetes={paquetes}
          onNuevo={() => setEditandoPaquete("nuevo")}
          onEditar={setEditandoPaquete}
        />
      )}

      {editandoEmpresa && (
        <FormularioEmpresa
          empresa={editandoEmpresa === "nueva" ? null : editandoEmpresa}
          paquetes={paquetes}
          onCerrar={() => setEditandoEmpresa(null)}
          onGuardado={() => {
            setEditandoEmpresa(null);
            cargar();
          }}
        />
      )}
      {editandoPaquete && (
        <FormularioPaquete
          paquete={editandoPaquete === "nuevo" ? null : editandoPaquete}
          onCerrar={() => setEditandoPaquete(null)}
          onGuardado={() => {
            setEditandoPaquete(null);
            cargar();
          }}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Empresas
// ---------------------------------------------------------------------------

function TablaEmpresas({
  empresas,
  onNueva,
  onEditar,
  hayPaquetes,
}: {
  empresas: EmpresaPlataforma[];
  onNueva: () => void;
  onEditar: (empresa: EmpresaPlataforma) => void;
  hayPaquetes: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button onClick={onNueva} disabled={!hayPaquetes} className={BOTON_PRINCIPAL}>
          Agregar empresa
        </button>
      </div>
      {empresas.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-600">
          Aún no hay empresas. Agrega la primera y asígnale un paquete.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700">
            <thead className="bg-slate-50 text-left text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <tr>
                <th className="px-4 py-2 font-medium">Empresa</th>
                <th className="px-4 py-2 font-medium">Paquete</th>
                <th className="px-4 py-2 font-medium">Secciones</th>
                <th className="px-4 py-2 font-medium">Usuarios</th>
                <th className="px-4 py-2 font-medium">Estado</th>
                <th className="px-4 py-2 font-medium">Pago</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-700 dark:bg-slate-900">
              {empresas.map((empresa) => {
                const ajustada =
                  empresa.secciones.length !== empresa.seccionesPaquete.length ||
                  empresa.secciones.some((s) => !empresa.seccionesPaquete.includes(s));
                return (
                  <tr key={empresa.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800 dark:text-slate-100">{empresa.nombre}</p>
                      {empresa.razonSocial && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">{empresa.razonSocial}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{empresa.paquete.nombre}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {empresa.secciones.length} de {SECCIONES.length}
                      {ajustada && (
                        <span className="ml-2 text-xs text-amber-700 dark:text-amber-400">ajustadas</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{empresa.usuarios}</td>
                    <td className="px-4 py-3">
                      <EstadoEtiqueta estado={empresa.estado} />
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {etiquetaEstadoSuscripcion(empresa.suscripcion?.estado)}
                      {empresa.suscripcion?.periodo && (
                        <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">
                          {empresa.suscripcion.periodo === "MENSUAL" ? "mensual" : "anual"}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => onEditar(empresa)} className={BOTON_SECUNDARIO}>
                        Editar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function EstadoEtiqueta({ estado }: { estado: EstadoEmpresa }) {
  return estado === "ACTIVA" ? (
    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
      Activa
    </span>
  ) : (
    <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-300">
      Suspendida
    </span>
  );
}

function FormularioEmpresa({
  empresa,
  paquetes,
  onCerrar,
  onGuardado,
}: {
  empresa: EmpresaPlataforma | null;
  paquetes: Paquete[];
  onCerrar: () => void;
  onGuardado: () => void;
}) {
  const disponibles = paquetes.filter((p) => p.activo || p.id === empresa?.paquete.id);
  const [nombre, setNombre] = useState(empresa?.nombre ?? "");
  const [razonSocial, setRazonSocial] = useState(empresa?.razonSocial ?? "");
  const [paqueteId, setPaqueteId] = useState(empresa?.paquete.id ?? disponibles[0]?.id ?? "");
  const [estado, setEstado] = useState<EstadoEmpresa>(empresa?.estado ?? "ACTIVA");
  const [secciones, setSecciones] = useState<ModuloSistema[]>(
    empresa?.secciones ?? disponibles[0]?.secciones ?? []
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const seccionesPaquete = paquetes.find((p) => p.id === paqueteId)?.secciones ?? [];

  function cambiarPaquete(id: string) {
    setPaqueteId(id);
    // Al cambiar de paquete la empresa toma sus secciones; los ajustes se rehacen a mano.
    setSecciones(paquetes.find((p) => p.id === id)?.secciones ?? []);
  }

  function alternar(modulo: ModuloSistema) {
    setSecciones((prev) => (prev.includes(modulo) ? prev.filter((m) => m !== modulo) : [...prev, modulo]));
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      if (empresa) {
        await apiClient.put(`/plataforma/empresas/${empresa.id}`, {
          nombre,
          razonSocial: razonSocial || null,
          paqueteId,
          estado,
          secciones,
        });
      } else {
        const { data } = await apiClient.post<EmpresaPlataforma>("/plataforma/empresas", {
          nombre,
          razonSocial: razonSocial || undefined,
          paqueteId,
        });
        const iguales =
          secciones.length === seccionesPaquete.length && secciones.every((s) => seccionesPaquete.includes(s));
        if (!iguales) {
          await apiClient.put(`/plataforma/empresas/${data.id}`, { secciones });
        }
      }
      onGuardado();
    } catch (err) {
      setError(mensajeApi(err, "No se pudo guardar la empresa."));
      setGuardando(false);
    }
  }

  return (
    <Modal titulo={empresa ? `Editar ${empresa.nombre}` : "Agregar empresa"} onClose={onCerrar}>
      <form onSubmit={guardar} className="space-y-4">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Nombre comercial</span>
          <input required minLength={2} value={nombre} onChange={(e) => setNombre(e.target.value)} className={CAMPO} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Razón social (opcional)</span>
          <input value={razonSocial} onChange={(e) => setRazonSocial(e.target.value)} className={CAMPO} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Paquete</span>
            <select value={paqueteId} onChange={(e) => cambiarPaquete(e.target.value)} className={CAMPO}>
              {disponibles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </label>
          {empresa && (
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">Estado</span>
              <select value={estado} onChange={(e) => setEstado(e.target.value as EstadoEmpresa)} className={CAMPO}>
                <option value="ACTIVA">Activa</option>
                <option value="SUSPENDIDA">Suspendida</option>
              </select>
            </label>
          )}
        </div>
        {estado === "SUSPENDIDA" && empresa?.estado === "ACTIVA" && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            Al guardar, los {empresa.usuarios} usuarios de esta empresa no podrán entrar hasta que la reactives.
          </p>
        )}

        <fieldset>
          <legend className="mb-1 text-sm font-medium text-slate-700">Secciones habilitadas</legend>
          <p className="mb-2 text-xs text-slate-500">
            Vienen del paquete. Marca o desmarca para ajustar solo esta empresa.
          </p>
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {SECCIONES.map(({ valor, etiqueta }) => {
              const marcada = secciones.includes(valor);
              const delPaquete = seccionesPaquete.includes(valor);
              const nota = marcada && !delPaquete ? "extra" : !marcada && delPaquete ? "quitada" : null;
              return (
                <label key={valor} className="flex items-center gap-2 rounded px-1 py-1 text-sm text-slate-700 hover:bg-slate-50">
                  <input type="checkbox" checked={marcada} onChange={() => alternar(valor)} />
                  {etiqueta}
                  {nota && <span className="text-xs text-amber-700">{nota}</span>}
                </label>
              );
            })}
          </div>
        </fieldset>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCerrar} className={BOTON_SECUNDARIO}>
            Cancelar
          </button>
          <button type="submit" disabled={guardando || !paqueteId} className={BOTON_PRINCIPAL}>
            {guardando ? "Guardando..." : empresa ? "Guardar cambios" : "Agregar empresa"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Paquetes
// ---------------------------------------------------------------------------

function ListaPaquetes({
  paquetes,
  onNuevo,
  onEditar,
}: {
  paquetes: Paquete[];
  onNuevo: () => void;
  onEditar: (paquete: Paquete) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button onClick={onNuevo} className={BOTON_PRINCIPAL}>
          Crear paquete
        </button>
      </div>
      {paquetes.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-600">
          No hay paquetes. Crea uno y elige qué secciones incluye.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-900">
          {paquetes.map((paquete) => (
            <li key={paquete.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
              <div className="w-16 shrink-0 text-xs text-slate-500 dark:text-slate-400">Nivel {paquete.nivel}</div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  {paquete.nombre}
                  {!paquete.activo && (
                    <span className="ml-2 text-xs font-normal text-slate-500">inactivo</span>
                  )}
                </p>
                {paquete.descripcion && (
                  <p className="text-sm text-slate-500 dark:text-slate-400">{paquete.descripcion}</p>
                )}
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                  {paquete.secciones.length === 0
                    ? "Sin secciones"
                    : paquete.secciones.map(etiquetaSeccion).join(", ")}
                </p>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                  <span className="font-medium">Mensual:</span> {formatoPrecio(paquete.precioMensual)}
                  <span className="mx-2 text-slate-300 dark:text-slate-600">·</span>
                  <span className="font-medium">Anual:</span> {formatoPrecio(paquete.precioAnual)}
                  {(paquete.precioMensual !== null || paquete.precioAnual !== null) && (
                    <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">MXN más IVA</span>
                  )}
                </p>
                {paquete.notaPrecio && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{paquete.notaPrecio}</p>
                )}
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {paquete.limiteUsuarios === null
                    ? "Usuarios ilimitados"
                    : `Hasta ${paquete.limiteUsuarios} usuarios activos por empresa`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  {paquete.empresas} {paquete.empresas === 1 ? "empresa" : "empresas"}
                </span>
                <button onClick={() => onEditar(paquete)} className={BOTON_SECUNDARIO}>
                  Editar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FormularioPaquete({
  paquete,
  onCerrar,
  onGuardado,
}: {
  paquete: Paquete | null;
  onCerrar: () => void;
  onGuardado: () => void;
}) {
  const [nombre, setNombre] = useState(paquete?.nombre ?? "");
  const [descripcion, setDescripcion] = useState(paquete?.descripcion ?? "");
  const [nivel, setNivel] = useState(paquete?.nivel ?? 1);
  const [activo, setActivo] = useState(paquete?.activo ?? true);
  const [secciones, setSecciones] = useState<ModuloSistema[]>(paquete?.secciones ?? []);
  const [precioMensual, setPrecioMensual] = useState(precioATexto(paquete?.precioMensual));
  const [precioAnual, setPrecioAnual] = useState(precioATexto(paquete?.precioAnual));
  const [notaPrecio, setNotaPrecio] = useState(paquete?.notaPrecio ?? "");
  const [limiteUsuarios, setLimiteUsuarios] = useState(
    paquete?.limiteUsuarios === null || paquete?.limiteUsuarios === undefined ? "" : String(paquete.limiteUsuarios)
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function alternar(modulo: ModuloSistema) {
    setSecciones((prev) => (prev.includes(modulo) ? prev.filter((m) => m !== modulo) : [...prev, modulo]));
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const mensual = leerPrecio(precioMensual);
    const anual = leerPrecio(precioAnual);
    if (Number.isNaN(mensual) || Number.isNaN(anual) || (mensual ?? 0) < 0 || (anual ?? 0) < 0) {
      setError("Escribe los precios como número, por ejemplo 29800, o déjalos vacíos.");
      return;
    }
    const limiteTexto = limiteUsuarios.trim();
    const limite = limiteTexto === "" ? null : Number(limiteTexto);
    if (limite !== null && (!Number.isInteger(limite) || limite < 1)) {
      setError("Escribe el límite de usuarios como número entero, por ejemplo 10, o déjalo vacío para sin límite.");
      return;
    }
    setGuardando(true);
    setError(null);
    const datos = {
      nombre,
      descripcion: descripcion || (paquete ? null : undefined),
      nivel,
      secciones,
      precioMensual: mensual,
      precioAnual: anual,
      notaPrecio: notaPrecio.trim() || null,
      limiteUsuarios: limite,
    };
    try {
      if (paquete) {
        await apiClient.put(`/plataforma/paquetes/${paquete.id}`, { ...datos, activo });
      } else {
        await apiClient.post("/plataforma/paquetes", datos);
      }
      onGuardado();
    } catch (err) {
      setError(mensajeApi(err, "No se pudo guardar el paquete."));
      setGuardando(false);
    }
  }

  async function eliminar() {
    if (!paquete || !window.confirm(`¿Eliminar el paquete ${paquete.nombre}? No se puede deshacer.`)) return;
    setGuardando(true);
    try {
      await apiClient.delete(`/plataforma/paquetes/${paquete.id}`);
      onGuardado();
    } catch (err) {
      setError(mensajeApi(err, "No se pudo eliminar el paquete."));
      setGuardando(false);
    }
  }

  return (
    <Modal titulo={paquete ? `Editar paquete ${paquete.nombre}` : "Crear paquete"} onClose={onCerrar}>
      <form onSubmit={guardar} className="space-y-4">
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Nombre</span>
            <input required minLength={2} value={nombre} onChange={(e) => setNombre(e.target.value)} className={CAMPO} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Nivel</span>
            <input
              type="number"
              min={1}
              max={99}
              required
              value={nivel}
              onChange={(e) => setNivel(Number(e.target.value))}
              className={CAMPO}
            />
          </label>
        </div>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Descripción (opcional)</span>
          <input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className={CAMPO} />
        </label>

        <fieldset>
          <legend className="mb-1 text-sm font-medium text-slate-700">Precio (pesos mexicanos, más IVA)</legend>
          <p className="mb-2 text-xs text-slate-500">
            Déjalo vacío para que aparezca como &quot;Por definir&quot;.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="mb-1 block text-slate-700">Mensual</span>
              <input
                inputMode="decimal"
                placeholder="Por definir"
                value={precioMensual}
                onChange={(e) => setPrecioMensual(e.target.value)}
                className={CAMPO}
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-slate-700">Anual</span>
              <input
                inputMode="decimal"
                placeholder="Por definir"
                value={precioAnual}
                onChange={(e) => setPrecioAnual(e.target.value)}
                className={CAMPO}
              />
            </label>
          </div>
          <label className="mt-3 block text-sm">
            <span className="mb-1 block text-slate-700">Nota del precio (opcional)</span>
            <input
              maxLength={160}
              placeholder="Por ejemplo: incluye hasta 25 usuarios"
              value={notaPrecio}
              onChange={(e) => setNotaPrecio(e.target.value)}
              className={CAMPO}
            />
          </label>
          <label className="mt-3 block text-sm">
            <span className="mb-1 block text-slate-700">Límite de usuarios activos por empresa</span>
            <input
              inputMode="numeric"
              placeholder="Sin límite"
              value={limiteUsuarios}
              onChange={(e) => setLimiteUsuarios(e.target.value)}
              className={CAMPO}
            />
          </label>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">Secciones que incluye</legend>
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {SECCIONES.map(({ valor, etiqueta }) => (
              <label key={valor} className="flex items-center gap-2 rounded px-1 py-1 text-sm text-slate-700 hover:bg-slate-50">
                <input type="checkbox" checked={secciones.includes(valor)} onChange={() => alternar(valor)} />
                {etiqueta}
              </label>
            ))}
          </div>
        </fieldset>

        {paquete && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
            Disponible para empresas nuevas
          </label>
        )}
        {paquete && paquete.empresas > 0 && (
          <p className="text-xs text-slate-500">
            Los cambios de secciones aplican de inmediato a las {paquete.empresas} empresas con este paquete.
          </p>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex items-center justify-between gap-2">
          {paquete ? (
            <button
              type="button"
              onClick={eliminar}
              disabled={guardando || paquete.empresas > 0}
              title={paquete.empresas > 0 ? "Tiene empresas asignadas" : undefined}
              className="text-sm text-red-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
            >
              Eliminar paquete
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onCerrar} className={BOTON_SECUNDARIO}>
              Cancelar
            </button>
            <button type="submit" disabled={guardando} className={BOTON_PRINCIPAL}>
              {guardando ? "Guardando..." : paquete ? "Guardar cambios" : "Crear paquete"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
