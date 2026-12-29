export type NombreRol = "ADMIN" | "AUDITOR" | "RESPONSABLE_PROCESO" | "LECTURA";

export type ModuloSistema =
  | "DOCUMENTOS"
  | "OBJETIVOS"
  | "RIESGOS"
  | "NO_CONFORMIDADES"
  | "AUDITORIAS"
  | "INDICADORES"
  | "PERSONAS"
  | "PROVEEDORES"
  | "COMUNICACIONES"
  | "GESTION_CAMBIOS"
  | "REQUISITOS"
  | "MATRIZ_COMUNICACION"
  | "IMPLEMENTACION";

export type NivelPermiso = "NINGUNO" | "VER" | "EDITAR" | "APROBAR";

export interface PermisoModuloItem {
  modulo: ModuloSistema;
  nivel: NivelPermiso;
}

export interface FilaPermisosRol {
  rolId: string;
  rol: NombreRol;
  permisos: PermisoModuloItem[];
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  pagination: PaginationMeta;
}

export interface UsuarioSesion {
  id: string;
  nombre: string;
  email: string;
  rol: NombreRol;
  /** Contraseña inicial pendiente de cambio: la app solo permite cambiarla hasta que lo haga. */
  debeCambiarPassword?: boolean;
  // Opcionales: una sesión guardada antes de la versión multiempresa no los trae
  // hasta que se refresca con /auth/me.
  esSuperadmin?: boolean;
  empresa?: { id: string; nombre: string } | null;
  secciones?: ModuloSistema[];
  // Prueba gratis de la empresa; null si no está en prueba (o ya pagó).
  prueba?: PruebaSesion | null;
}

export interface PruebaSesion {
  terminaEl: string;
  vencida: boolean;
  diasRestantes: number;
}

export type EstadoAltaPrueba = "SIN_VERIFICAR" | "ENLACE_VENCIDO" | "EN_PRUEBA" | "PRUEBA_VENCIDA" | "SUSCRITA";

// Cada persona que se dio de alta sola para la prueba gratis (vista del superadmin).
export interface AltaPrueba {
  id: string;
  nombre: string;
  email: string;
  telefono: string;
  empresaNombre: string;
  empresa: { id: string; nombre: string; paquete: string } | null;
  estado: EstadoAltaPrueba;
  altaEl: string;
  verificadoEl: string | null;
  pruebaIniciaEl: string | null;
  pruebaTerminaEl: string | null;
  diasPrueba: number | null;
}

export interface AjustesPrueba {
  diasPrueba: number;
  paquetePruebaId: string | null;
  paqueteEfectivo: { id: string; nombre: string } | null;
}

export type EstadoEmpresa = "ACTIVA" | "SUSPENDIDA";

export interface Paquete {
  id: string;
  nombre: string;
  descripcion: string | null;
  nivel: number;
  activo: boolean;
  secciones: ModuloSistema[];
  empresas: number;
  // Pesos mexicanos sin IVA; null es "por definir".
  precioMensual: number | null;
  precioAnual: number | null;
  notaPrecio: string | null;
  // Usuarios activos por empresa; null es "sin límite".
  limiteUsuarios: number | null;
}

// Lo que la página pública muestra de cada paquete disponible.
export type PaquetePublico = Omit<Paquete, "activo" | "empresas">;

export interface EmpresaPlataforma {
  id: string;
  nombre: string;
  razonSocial: string | null;
  estado: EstadoEmpresa;
  paquete: { id: string; nombre: string };
  seccionesPaquete: ModuloSistema[];
  secciones: ModuloSistema[];
  usuarios: number;
  createdAt: string;
  suscripcion: {
    estado: string | null;
    periodo: PeriodoCobro | null;
    venceEl: string | null;
    cancelaAlFinal: boolean;
  };
}

export type PeriodoCobro = "MENSUAL" | "ANUAL";

export interface SuscripcionEmpresa {
  cobroDisponible: boolean;
  paquete: {
    id: string;
    nombre: string;
    precioMensual: number | null;
    precioAnual: number | null;
    notaPrecio: string | null;
  };
  estado: string | null;
  periodo: PeriodoCobro | null;
  venceEl: string | null;
  cancelaAlFinal: boolean;
  puedeAdministrar: boolean;
}

export interface ResultadoBusqueda {
  tipo: "Documento" | "Riesgo" | "NoConformidad" | "Auditoria" | "Proveedor";
  id: string;
  titulo: string;
  subtitulo: string;
  ruta: string;
}

export interface Tarea {
  id: string;
  titulo: string;
  descripcion: string | null;
  origenTipo: string | null;
  origenId: string | null;
  fechaVencimiento: string | null;
  estado: "PENDIENTE" | "EN_PROCESO" | "COMPLETADA" | "VENCIDA";
}

export interface Notificacion {
  id: string;
  tipo: string;
  titulo: string;
  mensaje: string;
  leida: boolean;
  createdAt: string;
}

export interface DashboardSummary {
  tareasPendientes: Tarea[];
  notificacionesNoLeidas: Notificacion[];
  documentosPorEstado: { estado: string; total: number }[];
  noConformidadesPorEstado: { estado: string; total: number }[];
  riesgosPorNivel: { nivel: string; total: number }[];
  proximasAuditorias: { id: string; alcance: string; fechaInicio: string }[];
  semaforoIndicadores: { VERDE: number; AMARILLO: number; ROJO: number; SIN_DATOS: number };
}

export interface Area {
  id: string;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
}

export interface Puesto {
  id: string;
  nombre: string;
  areaId: string;
  area?: Area;
  activo: boolean;
}

export interface Persona {
  id: string;
  nombre: string;
  apellido: string;
  email: string | null;
  telefono: string | null;
  areaId: string | null;
  puestoId: string | null;
  area?: Area | null;
  puesto?: Puesto | null;
  activo: boolean;
}

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: NombreRol;
  activo: boolean;
  personaId: string | null;
}

export interface RefNombre {
  id: string;
  nombre: string;
}

export type EstadoDocumento = "BORRADOR" | "EN_REVISION" | "APROBADO" | "OBSOLETO";

export interface TipoDocumento {
  id: string;
  nombre: string;
  descripcion: string | null;
}

export type TipoArchivoDocumento = "ORIGINAL" | "PDF";

export interface ArchivoDocumentoMeta {
  id: string;
  tipo: TipoArchivoDocumento;
  nombre: string;
  mime: string;
  tamano: number;
  sha256: string;
  createdAt: string;
}

export interface VersionDocumento {
  id: string;
  numeroVersion: number;
  estado: EstadoDocumento;
  cambios: string | null;
  archivoUrl: string | null;
  creadoPor: RefNombre;
  aprobadoPor: RefNombre | null;
  fechaAprobacion: string | null;
  createdAt: string;
  /** Metadatos de los archivos cargados (sin contenido). */
  archivos?: ArchivoDocumentoMeta[];
}

export interface Documento {
  id: string;
  codigo: string;
  titulo: string;
  estado: EstadoDocumento;
  tipoDocumentoId: string;
  tipoDocumento?: TipoDocumento;
  areaId: string;
  area?: Area;
  responsableId: string;
  responsable?: RefNombre;
  proximaRevision: string | null;
  versionVigente?: (Partial<VersionDocumento> & { archivos?: Pick<ArchivoDocumentoMeta, "tipo">[] }) | null;
  versiones?: VersionDocumento[];
}

export type EstadoObjetivo = "PLANEADO" | "EN_PROCESO" | "LOGRADO" | "NO_LOGRADO" | "CANCELADO";
export type EstadoActividad = "PENDIENTE" | "EN_PROCESO" | "COMPLETADA" | "ATRASADA";

export interface Actividad {
  id: string;
  planId: string;
  nombre: string;
  descripcion: string | null;
  responsable?: RefNombre;
  fechaInicio: string;
  fechaFin: string;
  estado: EstadoActividad;
  avancePorcentaje: number;
}

export interface Plan {
  id: string;
  objetivoId: string;
  nombre: string;
  descripcion: string | null;
  responsable?: RefNombre;
  fechaInicio: string;
  fechaFin: string;
  estado: EstadoObjetivo;
  actividades?: Actividad[];
}

export interface Objetivo {
  id: string;
  nombre: string;
  descripcion: string | null;
  tipo: "ESTRATEGICO" | "OPERATIVO";
  areaId: string;
  area?: Area;
  responsable?: RefNombre;
  fechaInicio: string;
  fechaFin: string;
  estado: EstadoObjetivo;
  planes?: Plan[];
}

export type NivelRiesgo = "BAJO" | "MODERADO" | "ALTO" | "CRITICO";
export type EstadoRiesgo = "IDENTIFICADO" | "EN_TRATAMIENTO" | "MITIGADO" | "CERRADO";
export type EstadoTratamiento = "PENDIENTE" | "EN_PROCESO" | "IMPLEMENTADO" | "VERIFICADO";

export interface PlanTratamientoRiesgo {
  id: string;
  descripcion: string;
  responsable?: RefNombre;
  fechaCompromiso: string;
  estado: EstadoTratamiento;
  evidenciaUrl: string | null;
}

export interface Riesgo {
  id: string;
  codigo: string;
  descripcion: string;
  procesoId: string;
  proceso?: RefNombre;
  categoriaId: string;
  categoria?: RefNombre;
  probabilidad: number;
  impacto: number;
  puntajeRiesgo: number;
  nivelRiesgo: NivelRiesgo;
  controlesExistentes: string | null;
  responsable?: RefNombre;
  estado: EstadoRiesgo;
  planesTratamiento?: PlanTratamientoRiesgo[];
}

export type OrigenNC = "AUDITORIA" | "RECLAMO" | "INCIDENTE" | "INSPECCION" | "AUTOEVALUACION";
export type EstadoNC =
  | "ABIERTA"
  | "EN_ANALISIS"
  | "ACCION_DEFINIDA"
  | "EN_IMPLEMENTACION"
  | "CERRADA"
  | "INEFICAZ";
export type TipoAccion = "INMEDIATA" | "CORRECTIVA" | "PREVENTIVA";
export type EstadoAccion = "PENDIENTE" | "EN_PROCESO" | "COMPLETADA" | "VENCIDA";

export interface AccionNC {
  id: string;
  descripcion: string;
  tipo: TipoAccion;
  responsable?: RefNombre;
  fechaCompromiso: string;
  fechaCierre: string | null;
  estado: EstadoAccion;
  evidenciaUrl: string | null;
}

export interface NoConformidad {
  id: string;
  codigo: string;
  origen: OrigenNC;
  descripcion: string;
  procesoId: string | null;
  proceso?: RefNombre | null;
  causaRaiz: string | null;
  responsableId: string;
  responsable?: RefNombre;
  fechaDeteccion: string;
  fechaCompromiso: string | null;
  estado: EstadoNC;
  evidenciaCierre: string | null;
  acciones?: AccionNC[];
}

export type TipoAuditoria = "INTERNA" | "EXTERNA" | "CERTIFICACION";
export type EstadoAuditoria = "PROGRAMADA" | "EN_EJECUCION" | "FINALIZADA" | "CANCELADA";
export type RespuestaChecklist = "CUMPLE" | "NO_CUMPLE" | "NO_APLICA" | "PENDIENTE";
export type TipoHallazgo = "NO_CONFORMIDAD" | "OBSERVACION" | "OPORTUNIDAD_MEJORA" | "FORTALEZA";

export interface ProgramaAuditoria {
  id: string;
  anio: number;
  nombre: string;
  descripcion: string | null;
}

export interface PreguntaChecklist {
  id: string;
  texto: string;
  respuesta: RespuestaChecklist;
  observaciones: string | null;
  evidenciaUrl: string | null;
}

export interface Checklist {
  id: string;
  nombre: string;
  preguntas: PreguntaChecklist[];
}

export interface Hallazgo {
  id: string;
  tipo: TipoHallazgo;
  descripcion: string;
  proceso?: RefNombre | null;
  responsable?: RefNombre | null;
  noConformidad?: { id: string; codigo: string } | null;
}

export interface InformeAuditoria {
  id: string;
  resumen: string;
  conclusiones: string | null;
  archivoUrl: string | null;
  fechaEmision: string;
}

export interface Auditoria {
  id: string;
  programaId: string | null;
  programa?: ProgramaAuditoria | null;
  tipo: TipoAuditoria;
  alcance: string;
  fechaInicio: string;
  fechaFin: string;
  liderAuditor?: RefNombre;
  equipoAuditor: string | null;
  estado: EstadoAuditoria;
  checklists?: Checklist[];
  hallazgos?: Hallazgo[];
  informe?: InformeAuditoria | null;
}

export type FrecuenciaIndicador = "DIARIA" | "SEMANAL" | "MENSUAL" | "TRIMESTRAL" | "SEMESTRAL" | "ANUAL";
export type DireccionIndicador = "MAYOR_ES_MEJOR" | "MENOR_ES_MEJOR";
export type SemaforoIndicador = "VERDE" | "AMARILLO" | "ROJO";

export interface RegistroIndicador {
  id: string;
  valor: number;
  fecha: string;
  observaciones: string | null;
}

export interface Indicador {
  id: string;
  nombre: string;
  descripcion: string | null;
  formula: string | null;
  frecuencia: FrecuenciaIndicador;
  meta: number;
  unidad: string | null;
  direccion: DireccionIndicador;
  proceso?: RefNombre | null;
  responsable?: RefNombre;
  activo: boolean;
  ultimoValor?: number | null;
  ultimaFecha?: string | null;
  semaforo?: SemaforoIndicador | null;
  registros?: RegistroIndicador[];
}

export type TipoProveedor = "INSUMOS" | "SERVICIOS" | "TRANSPORTE" | "MAQUINARIA" | "OTRO";
export type EstadoProveedor = "EN_EVALUACION" | "ACTIVO" | "SUSPENDIDO" | "INACTIVO";

export interface EvaluacionProveedor {
  id: string;
  fecha: string;
  puntuacion: number;
  resultado: string | null;
  evaluadoPor?: RefNombre;
}

export interface DocumentoProveedor {
  id: string;
  nombre: string;
  archivoUrl: string | null;
  fechaVencimiento: string | null;
}

export interface Proveedor {
  id: string;
  nombre: string;
  taxId: string | null;
  tipo: TipoProveedor;
  contacto: string | null;
  email: string | null;
  telefono: string | null;
  estado: EstadoProveedor;
  evaluaciones?: EvaluacionProveedor[];
  documentos?: DocumentoProveedor[];
}

export type CategoriaCambio =
  | "MATERIA_PRIMA_PROCESO_EQUIPO"
  | "ETIQUETADO_DECLARACION"
  | "PPR_CONTROL_OPERACIONAL"
  | "REQUISITO_ESQUEMA_BOS"
  | "ALCANCE_CERTIFICACION";

export type EstadoCambio = "BORRADOR" | "COMUNICADO" | "IMPLEMENTADO" | "CANCELADO";

export interface GestionCambio {
  id: string;
  codigo: string;
  titulo: string;
  categoria: CategoriaCambio;
  descripcion: string;
  impactoInocuidad: string;
  impactoAlcance: boolean;
  procesoId: string | null;
  proceso?: RefNombre | null;
  documentosRelacionados: string | null;
  solicitanteId: string;
  solicitante?: RefNombre;
  fechaEfectiva: string | null;
  plazoTransicion: string | null;
  estado: EstadoCambio;
  comunicadoPorId: string | null;
  comunicadoPor?: RefNombre | null;
  fechaComunicacion: string | null;
  fechaImplementacion: string | null;
  evidenciaImplementacion: string | null;
}

// --- Requisitos legales, de esquema y de cliente (PR-IMS-02-F01) ---
export type TipoRequisito = "LEGAL" | "ESQUEMA" | "CLIENTE" | "OTRO";
export type EstadoCumplimientoRequisito = "POR_EVALUAR" | "CUMPLE" | "PARCIAL" | "NO_CUMPLE" | "NO_APLICA";

export interface Requisito {
  id: string;
  tipo: TipoRequisito;
  sistema: string | null;
  requisito: string;
  fuente: string | null;
  apartado: string | null;
  comoSeCumple: string | null;
  documentos: string | null;
  areaId: string | null;
  area?: RefNombre | null;
  responsableId: string | null;
  responsable?: RefNombre | null;
  fechaVigor: string | null;
  vigenciaConfirmada: string | null;
  estado: EstadoCumplimientoRequisito;
  evidencia: string | null;
  proximaEvaluacion: string | null;
}

export interface ResumenRequisitos {
  porEstado: Partial<Record<EstadoCumplimientoRequisito, number>>;
  porTipo: Partial<Record<TipoRequisito, number>>;
}

// --- Matriz de comunicación entre gerencias (PR-IMS-04-F02) ---
export type EstadoInterfaz = "PROPUESTA" | "ACEPTADA" | "CON_AJUSTE" | "RECHAZADA";

export interface ComunicacionInterfaz {
  id: string;
  documentoCodigo: string;
  documentoTitulo: string | null;
  areaDuenaId: string;
  areaDuena?: RefNombre;
  areaContraparteId: string | null;
  areaContraparte?: RefNombre | null;
  contraparteTexto: string;
  entrega: string | null;
  recibe: string | null;
  plazo: string | null;
  estado: EstadoInterfaz;
  observacion: string | null;
}

export interface ResumenInterfazArea {
  areaId: string;
  area: string;
  total: number;
  comoDuena: number;
  comoContraparte: number;
  aceptadas: number;
  pendientes: number;
  conAjuste: number;
}

// --- Paquete por esquema (PR-IMS-08-A02) ---
export interface EsquemaDisponible {
  esquema: string;
  referencias: number;
}

export interface FilaPaqueteEsquema {
  esquema: string;
  referencia: string;
  clausula: string;
  documentos: { codigo: string; titulo: string; estado: string; carpeta: string | null }[];
  registros: { codigo: string; titulo: string; estado: string; carpeta: string | null }[];
  carpetas: string[];
  estado: "LISTO" | "PENDIENTE" | "SIN_DOCUMENTO";
}

// --- Implementación (Herramienta de Implementación SGI 10 meses) ---
export type SistemaGestion = "INOCUIDAD" | "CALIDAD" | "AMBIENTE" | "SST" | "CLIENTE";
export type EstadoDocumentalEvidencia = "NO_INICIADO" | "EN_ELABORACION" | "EN_REVISION" | "APROBADO";
export type EstadoImplementacionEvidencia = "NO_IMPLEMENTADO" | "EN_IMPLEMENTACION" | "IMPLEMENTADO" | "VERIFICADO";
export type ResultadoVerificacion = "PENDIENTE" | "CONFORME" | "NC_MENOR" | "NC_MAYOR" | "NC_CRITICA" | "NO_APLICA";
export type MetodoVerificacion = "OBSERVACION_EN_PISO" | "ENTREVISTA" | "REVISION_DE_REGISTROS" | "MUESTREO_Y_ANALISIS" | "SIMULACRO";
export type DecisionCertificacion = "CERTIFICADA" | "CON_RESERVAS" | "NO_CERTIFICADA";

export interface ProyectoImplementacion {
  id: string;
  nombre: string;
  normaBase: string | null;
  fechaInicio: string;
  semanas: number;
  pesoDocumental: number;
  parametros: Record<string, unknown>;
  fases: { id: string; codigo: string; nombre: string; orden: number }[];
  criterios: { id: string; codigo: string; nombre: string; dimension: string; descripcion: string | null; calculo: string | null; peso: number }[];
  cortes: { id: string; numero: number; fecha: string; hito: string | null }[];
}

export interface DashboardImplementacion {
  fechaCorte: string;
  avanceDocumental: number;
  ejecucionPiso: number;
  avancePlan: number;
  avanceGlobalPonderado: number;
  hallazgosAbiertos: number;
  evidencias: number;
  criticas: number;
  semanaActual: number | "Sin iniciar" | "Concluido";
  semanasRestantes: number | string;
  fechaInicio: string;
  fechaFin: string;
  porSistema: { sistema: SistemaGestion; evidencias: number; aprobadas: number; pctDocumental: number; pctPiso: number }[];
  porArea: { areaId: string; sigla: string; area: string; evidencias: number; aprobadas: number; pctDocumental: number; verificadas: number; pctPiso: number; avance: number; semaforo: "VERDE" | "AMARILLO" | "ROJO" }[];
}

export interface ActividadPlanMaestro {
  id: string;
  numero: number;
  fase: { id: string; codigo: string; nombre: string };
  nombre: string;
  lidera: RefNombre;
  participa: string | null;
  autoriza: RefNombre | null;
  entregable: string | null;
  clausulas: string | null;
  semanaInicio: number;
  semanaFin: number;
  avance: number;
  observaciones: string | null;
  fechaInicio: string;
  fechaFin: string;
  _count?: { evidencias: number };
}

export interface EvidenciaImplementacion {
  id: string;
  numero: number;
  clausula: string;
  capitulo: string | null;
  tituloClausula: string | null;
  evidencia: string;
  sistema: SistemaGestion;
  lidera: RefNombre;
  participa: string | null;
  autoriza: RefNombre | null;
  critico: boolean;
  actividad: { id: string; numero: number; nombre: string; semanaFin: number; fase: { codigo: string; nombre: string } } | null;
  documentoCodigo: string | null;
  estadoDocumental: EstadoDocumentalEvidencia;
  fechaReal: string | null;
  observaciones: string | null;
  metodoVerificacion: MetodoVerificacion | null;
  estadoImplementacion: EstadoImplementacionEvidencia;
  resultado: ResultadoVerificacion;
  evidenciaObservada: string | null;
  verificador: RefNombre | null;
  fechaVerificacion: string | null;
  pctDocumental: number;
  pctPiso: number;
  semanaObjetivo: number | null;
  fechaObjetivo: string | null;
  desviacionDias: number | null;
}

export interface RequisitoCritico {
  clausula: string;
  titulo: string | null;
  evidencias: number;
  conformes: number;
  noConformes: number;
  estado: "CONFORME" | "NO CONFORME" | "PENDIENTE";
  gerencias: string[];
}

export interface CorteBimestral {
  id: string;
  numero: number;
  fecha: string;
  hito: string | null;
  semana: number;
  estado: "Realizado" | "Próximo" | "Programado";
  auditadas: number;
  resultados: { id: string; areaId: string; area: RefNombre; conformidad: number | null; decision: DecisionCertificacion | null; observaciones: string | null }[];
}

export interface FilaPrelacion {
  areaId: string;
  sigla: string;
  area: string;
  reportaA: string | null;
  evidencias: number;
  criticas: number;
  pctDocumental: number;
  pctPiso: number;
  criticasConformes: number;
  ncGravesAbiertas: number;
  vencidas: number;
  vencidasLiberadas: number;
  ultimaAuditoria: number;
  semanaCierre: number;
  fechaCierre: string | null;
  participaEnOtros: number;
  autorizaDeOtros: number;
  criterios: { A1: number; A2: number; A3: number; A4: number; A5: number; A6: number; B1: number; B2: number; B3: number };
  preparacion: number;
  prioridad: number;
  indice: number;
  orden: number;
  ordenConEvidencias: number | null;
  puertas: { G1: boolean; G2: boolean; G3: boolean; G4: boolean; G5: boolean; G6: boolean };
  puertasCumplidas: number;
  elegible: boolean;
  madurez: number;
  estatus: string;
  ola: number;
  olaManual: number | null;
  corteMeta: number;
  fechaMeta: string | null;
  brechaDias: number | null;
  alerta: string;
  decision: DecisionCertificacion | null;
  siguientePuerta: string;
}

export interface PrelacionResultado {
  fechaEvaluacion: string;
  resumen: {
    primera: { area: string; sigla: string; indice: number } | null;
    listasParaCertificar: number;
    totalGerencias: number;
    primeraElegible: string | null;
    alertasCronograma: number;
    proximoCorte: { numero: number; fecha: string } | null;
  };
  filas: FilaPrelacion[];
  pesos: Record<string, number>;
}
