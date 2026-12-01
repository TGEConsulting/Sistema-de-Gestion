import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { DashboardLayout } from "@/layout/DashboardLayout";
import { Login } from "@/pages/Login";
import { CambiarPasswordPage } from "@/pages/CambiarPasswordPage";
import { Dashboard } from "@/pages/Dashboard";
import { DocumentosPage } from "@/pages/documentos/DocumentosPage";
import { ObjetivosPage } from "@/pages/objetivos/ObjetivosPage";
import { RiesgosPage } from "@/pages/riesgos/RiesgosPage";
import { NoConformidadesPage } from "@/pages/noconformidades/NoConformidadesPage";
import { AuditoriasPage } from "@/pages/auditorias/AuditoriasPage";
import { IndicadoresPage } from "@/pages/indicadores/IndicadoresPage";
import { PersonasPage } from "@/pages/personas/PersonasPage";
import { ProveedoresPage } from "@/pages/proveedores/ProveedoresPage";
import { ComunicacionesPage } from "@/pages/comunicaciones/ComunicacionesPage";
import { PermisosPage } from "@/pages/permisos/PermisosPage";
import { CambiosPage } from "@/pages/cambios/CambiosPage";
import { RequisitosPage } from "@/pages/requisitos/RequisitosPage";
import { MatrizComunicacionPage } from "@/pages/matriz-comunicacion/MatrizComunicacionPage";
import { ImplementacionPage } from "@/pages/implementacion/ImplementacionPage";
import { PaqueteEsquemaPage } from "@/pages/documentos/PaqueteEsquemaPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/cambiar-password" element={<CambiarPasswordPage />} />
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/documentos" element={<DocumentosPage />} />
          <Route path="/objetivos" element={<ObjetivosPage />} />
          <Route path="/riesgos" element={<RiesgosPage />} />
          <Route path="/no-conformidades" element={<NoConformidadesPage />} />
          <Route path="/auditorias" element={<AuditoriasPage />} />
          <Route path="/indicadores" element={<IndicadoresPage />} />
          <Route path="/personas" element={<PersonasPage />} />
          <Route path="/proveedores" element={<ProveedoresPage />} />
          <Route path="/comunicaciones" element={<ComunicacionesPage />} />
          <Route path="/cambios" element={<CambiosPage />} />
          <Route path="/requisitos" element={<RequisitosPage />} />
          <Route path="/matriz-comunicacion" element={<MatrizComunicacionPage />} />
          <Route path="/implementacion" element={<ImplementacionPage />} />
          <Route path="/paquete-esquema" element={<PaqueteEsquemaPage />} />
          <Route path="/permisos" element={<PermisosPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
