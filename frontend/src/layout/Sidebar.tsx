import { NavLink } from "react-router-dom";
import { IconoSGC } from "@/components/common/LogoSGC";
import { useAuth } from "@/context/AuthContext";
import type { ModuloSistema } from "@/types";

interface ItemMenu {
  path: string;
  label: string;
  icon: string;
  end?: boolean;
  // Sección del paquete que debe estar habilitada para mostrar el enlace.
  seccion?: ModuloSistema;
}

const MODULOS: ItemMenu[] = [
  { path: "/", label: "Dashboard", icon: "📊", end: true },
  { path: "/documentos", label: "Documentos", icon: "📄", seccion: "DOCUMENTOS" },
  { path: "/objetivos", label: "Objetivos y Planes", icon: "🎯", seccion: "OBJETIVOS" },
  { path: "/riesgos", label: "Riesgos", icon: "⚠️", seccion: "RIESGOS" },
  { path: "/no-conformidades", label: "No Conformidades", icon: "🛠️", seccion: "NO_CONFORMIDADES" },
  { path: "/auditorias", label: "Auditorías", icon: "🔍", seccion: "AUDITORIAS" },
  { path: "/indicadores", label: "Indicadores", icon: "📈", seccion: "INDICADORES" },
  { path: "/personas", label: "Personas y Roles", icon: "👥", seccion: "PERSONAS" },
  { path: "/proveedores", label: "Proveedores", icon: "🚚", seccion: "PROVEEDORES" },
  { path: "/comunicaciones", label: "Tareas y Alertas", icon: "🔔", seccion: "COMUNICACIONES" },
  { path: "/cambios", label: "Gestión de Cambios", icon: "🔄", seccion: "GESTION_CAMBIOS" },
  { path: "/requisitos", label: "Requisitos legales y cliente", icon: "⚖️", seccion: "REQUISITOS" },
  { path: "/matriz-comunicacion", label: "Matriz de comunicación", icon: "🔗", seccion: "MATRIZ_COMUNICACION" },
  { path: "/paquete-esquema", label: "Paquete por esquema", icon: "🗂️", seccion: "DOCUMENTOS" },
  { path: "/implementacion", label: "Implementación 10 meses", icon: "🚀", seccion: "IMPLEMENTACION" },
];

const MODULO_PERMISOS: ItemMenu = { path: "/permisos", label: "Permisos", icon: "🔐" };
const MODULO_SUSCRIPCION: ItemMenu = { path: "/suscripcion", label: "Suscripción", icon: "💳" };

function Contenido({ onNavegar }: { onNavegar?: () => void }) {
  const { usuario } = useAuth();
  // Sin la lista (sesión anterior a la versión multiempresa) se muestran todas mientras
  // se refresca; el servidor bloquea de todas formas las secciones no habilitadas.
  const secciones = usuario?.secciones;
  const pruebaVencida = Boolean(usuario?.prueba?.vencida && !usuario.esSuperadmin);
  // Con la prueba vencida solo queda Suscripción (para el ADMIN).
  const modulos: ItemMenu[] = pruebaVencida
    ? []
    : MODULOS.filter((m) => !m.seccion || !secciones || secciones.includes(m.seccion));
  if (usuario?.rol === "ADMIN" && !pruebaVencida) modulos.push(MODULO_PERMISOS);
  if (usuario?.rol === "ADMIN" && usuario.empresa) modulos.push(MODULO_SUSCRIPCION);

  return (
    <>
      <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5 dark:border-slate-700">
        <IconoSGC className="h-9 w-9" />
        <div className="min-w-0">
          <p className="text-lg font-bold leading-tight text-brand-800 dark:text-brand-400">Gestión SGC</p>
          {usuario?.empresa && (
            <p className="truncate text-xs text-slate-500 dark:text-slate-400" title={usuario.empresa.nombre}>
              {usuario.empresa.nombre}
            </p>
          )}
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {modulos.map((modulo) => (
          <NavLink
            key={modulo.path}
            to={modulo.path}
            end={modulo.end}
            onClick={onNavegar}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-brand-50 text-brand-700 dark:bg-brand-700/20 dark:text-brand-500"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              }`
            }
          >
            <span>{modulo.icon}</span>
            {modulo.label}
          </NavLink>
        ))}
      </nav>
      {usuario?.prueba && !usuario.esSuperadmin && (
        <AvisoPrueba
          diasRestantes={usuario.prueba.diasRestantes}
          vencida={usuario.prueba.vencida}
          puedeContratar={usuario.rol === "ADMIN"}
          onNavegar={onNavegar}
        />
      )}
    </>
  );
}

// Recordatorio de la prueba gratis al pie del menú.
function AvisoPrueba({
  diasRestantes,
  vencida,
  puedeContratar,
  onNavegar,
}: {
  diasRestantes: number;
  vencida: boolean;
  puedeContratar: boolean;
  onNavegar?: () => void;
}) {
  const texto = vencida
    ? "Tu prueba gratis terminó."
    : diasRestantes === 1
      ? "Te queda 1 día de prueba gratis."
      : `Te quedan ${diasRestantes} días de prueba gratis.`;
  return (
    <div className="m-3 rounded-md border border-brand-100 bg-brand-50 p-3 text-xs text-brand-800 dark:border-brand-700/40 dark:bg-brand-700/20 dark:text-brand-100">
      <p className="font-medium">{texto}</p>
      {puedeContratar && (
        <NavLink to="/suscripcion" onClick={onNavegar} className="mt-1 inline-block font-semibold underline">
          Elegir paquete
        </NavLink>
      )}
    </div>
  );
}

export function Sidebar({ abierta, onCerrar }: { abierta: boolean; onCerrar: () => void }) {
  return (
    <>
      {/* Desktop: fija en la columna izquierda */}
      <aside className="hidden w-64 flex-shrink-0 border-r border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 md:flex md:flex-col">
        <Contenido />
      </aside>

      {/* Móvil: drawer superpuesto */}
      {abierta && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={onCerrar} />
          <aside className="relative flex h-full w-64 flex-col bg-white dark:bg-slate-900">
            <Contenido onNavegar={onCerrar} />
          </aside>
        </div>
      )}
    </>
  );
}
