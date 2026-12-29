import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import type { ProyectoImplementacion } from "@/types";
import { TableroTab } from "./TableroTab";
import { PlanTab } from "./PlanTab";
import { EvidenciasTab } from "./EvidenciasTab";
import { CortesTab } from "./CortesTab";
import { PrelacionTab } from "./PrelacionTab";
import { fecha } from "./comun";

const TABS = [
  { id: "tablero", label: "Tablero" },
  { id: "plan", label: "Plan Maestro" },
  { id: "checklist", label: "Checklist documental" },
  { id: "piso", label: "Verificación en piso" },
  { id: "cortes", label: "Cortes bimestrales" },
  { id: "prelacion", label: "Prelación de certificación" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export function ImplementacionPage() {
  const { usuario } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "tablero") as TabId;
  const [proyecto, setProyecto] = useState<ProyectoImplementacion | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargarProyecto = () =>
    apiClient
      .get<ProyectoImplementacion>("/implementacion/proyecto")
      .then((r) => setProyecto(r.data))
      .catch((e) => setError((e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "No se pudo cargar el proyecto de implementación."));
  useEffect(() => { cargarProyecto(); }, []);

  // Permisos por rol (misma matriz que el backend: ADMIN/AUDITOR aprueban, RESPONSABLE_PROCESO edita, LECTURA ve)
  const puedeAprobar = usuario?.rol === "ADMIN" || usuario?.rol === "AUDITOR";
  const puedeEditar = puedeAprobar || usuario?.rol === "RESPONSABLE_PROCESO";

  if (error) return <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">{error}</div>;
  if (!proyecto) return <p className="text-sm text-slate-400">Cargando...</p>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-800">Implementación del sistema de gestión integral</h1>
        <p className="text-sm text-slate-400">{proyecto.nombre} · {proyecto.semanas} semanas desde {fecha(proyecto.fechaInicio)} · {proyecto.normaBase}</p>
      </div>
      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setParams({ tab: t.id })} className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${tab === t.id ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-700"}`}>{t.label}</button>
        ))}
      </div>
      {tab === "tablero" && <TableroTab />}
      {tab === "plan" && <PlanTab proyecto={proyecto} puedeEditar={puedeEditar} />}
      {tab === "checklist" && <EvidenciasTab modo="documental" proyecto={proyecto} puedeEditar={puedeEditar} />}
      {tab === "piso" && <EvidenciasTab modo="piso" proyecto={proyecto} puedeEditar={puedeEditar} />}
      {tab === "cortes" && <CortesTab puedeAprobar={puedeAprobar} />}
      {tab === "prelacion" && <PrelacionTab proyecto={proyecto} puedeAprobar={puedeAprobar} onProyectoCambio={cargarProyecto} />}
    </div>
  );
}
