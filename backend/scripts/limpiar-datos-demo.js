// Quita de la empresa inicial (Productos Lácteos La Quinta) los datos de demostración
// y pruebas anteriores al paquete documental: documentos, áreas, objetivo, riesgo,
// no conformidades, proveedor, puestos, indicador, tareas y notificaciones de prueba.
// Solo borra lo que se nombra aquí; todo lo de la Lista Maestra queda intacto.
// Uso: DATABASE_URL=... node scripts/limpiar-datos-demo.js [--dry]
const { Pool, neonConfig } = require("@neondatabase/serverless");
neonConfig.webSocketConstructor = require("ws");
const EMPRESA = "emp_inicial";
const DOCS = ["PRO-010", "POL-001", "xxx"];
const AREAS = ["Calidad", "Producción", "Supply Chain"];
const OBJETIVOS = ["Cero Quejas al mes"];
const RIESGOS = ["RSG-001"];
const NCS = ["NC-001", "aaa", "1234"];
const PROVEEDORES = ["Insumos del Bajío S.A. de C.V."];

(async () => {
  const dry = process.argv.includes("--dry");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const c = await pool.connect();
  const run = async (label, sql, params = []) => {
    const r = await c.query(sql, params);
    console.log(`${dry ? "[dry] " : ""}${label}: ${r.rowCount}`);
  };
  try {
    await c.query("BEGIN");
    const e = EMPRESA;
    // Documentos demo y sus dependientes
    await run("evidencias_lectura (docs demo)", `DELETE FROM evidencias_lectura WHERE "documentoId" IN (SELECT id FROM documentos WHERE "empresaId"=$1 AND codigo = ANY($2))`, [e, DOCS]);
    await run("archivos (docs demo)", `DELETE FROM archivos_documento WHERE "versionId" IN (SELECT v.id FROM versiones_documento v JOIN documentos d ON d.id=v."documentoId" WHERE d."empresaId"=$1 AND d.codigo = ANY($2))`, [e, DOCS]);
    await run("docs demo: sin versión vigente", `UPDATE documentos SET "versionVigenteId"=NULL WHERE "empresaId"=$1 AND codigo = ANY($2)`, [e, DOCS]);
    await run("versiones (docs demo)", `DELETE FROM versiones_documento WHERE "documentoId" IN (SELECT id FROM documentos WHERE "empresaId"=$1 AND codigo = ANY($2))`, [e, DOCS]);
    await run("documentos demo", `DELETE FROM documentos WHERE "empresaId"=$1 AND codigo = ANY($2)`, [e, DOCS]);
    // Objetivo demo
    await run("actividades (objetivo demo)", `DELETE FROM actividades WHERE "planId" IN (SELECT p.id FROM planes p JOIN objetivos o ON o.id=p."objetivoId" WHERE o."empresaId"=$1 AND o.nombre = ANY($2))`, [e, OBJETIVOS]);
    await run("planes (objetivo demo)", `DELETE FROM planes WHERE "objetivoId" IN (SELECT id FROM objetivos WHERE "empresaId"=$1 AND nombre = ANY($2))`, [e, OBJETIVOS]);
    await run("objetivos demo", `DELETE FROM objetivos WHERE "empresaId"=$1 AND nombre = ANY($2)`, [e, OBJETIVOS]);
    // Riesgo demo
    await run("tratamientos (riesgo demo)", `DELETE FROM planes_tratamiento_riesgo WHERE "riesgoId" IN (SELECT id FROM riesgos WHERE "empresaId"=$1 AND codigo = ANY($2))`, [e, RIESGOS]);
    await run("riesgos demo", `DELETE FROM riesgos WHERE "empresaId"=$1 AND codigo = ANY($2)`, [e, RIESGOS]);
    // No conformidades demo
    await run("hallazgos → sin NC demo", `UPDATE hallazgos SET "noConformidadId"=NULL WHERE "noConformidadId" IN (SELECT id FROM no_conformidades WHERE "empresaId"=$1 AND codigo = ANY($2))`, [e, NCS]);
    await run("acciones (NC demo)", `DELETE FROM acciones_nc WHERE "noConformidadId" IN (SELECT id FROM no_conformidades WHERE "empresaId"=$1 AND codigo = ANY($2))`, [e, NCS]);
    await run("NC demo", `DELETE FROM no_conformidades WHERE "empresaId"=$1 AND codigo = ANY($2)`, [e, NCS]);
    // Proveedor demo
    await run("evaluaciones (proveedor demo)", `DELETE FROM evaluaciones_proveedor WHERE "proveedorId" IN (SELECT id FROM proveedores WHERE "empresaId"=$1 AND nombre = ANY($2))`, [e, PROVEEDORES]);
    await run("documentos (proveedor demo)", `DELETE FROM documentos_proveedor WHERE "proveedorId" IN (SELECT id FROM proveedores WHERE "empresaId"=$1 AND nombre = ANY($2))`, [e, PROVEEDORES]);
    await run("proveedores demo", `DELETE FROM proveedores WHERE "empresaId"=$1 AND nombre = ANY($2)`, [e, PROVEEDORES]);
    // Indicadores que no son de la Lista Maestra (los de La Quinta llevan código IND- en el nombre o vienen del seed)
    await run("registros (indicadores demo)", `DELETE FROM registros_indicador WHERE "indicadorId" IN (SELECT id FROM indicadores WHERE "empresaId"=$1 AND "procesoId" IN (SELECT id FROM procesos WHERE "empresaId"=$1 AND "areaId" IN (SELECT id FROM areas WHERE "empresaId"=$1 AND nombre = ANY($2))))`, [e, AREAS]);
    await run("indicadores demo", `DELETE FROM indicadores WHERE "empresaId"=$1 AND "procesoId" IN (SELECT id FROM procesos WHERE "empresaId"=$1 AND "areaId" IN (SELECT id FROM areas WHERE "empresaId"=$1 AND nombre = ANY($2)))`, [e, AREAS]);
    // Áreas demo y lo que cuelga de ellas
    await run("personas → sin área/puesto demo", `UPDATE personas SET "areaId"=NULL, "puestoId"=NULL WHERE "empresaId"=$1 AND ("areaId" IN (SELECT id FROM areas WHERE "empresaId"=$1 AND nombre = ANY($2)) OR "puestoId" IS NOT NULL)`, [e, AREAS]);
    await run("puestos demo", `DELETE FROM puestos WHERE "empresaId"=$1`, [e]);
    await run("procesos (áreas demo)", `DELETE FROM procesos WHERE "empresaId"=$1 AND "areaId" IN (SELECT id FROM areas WHERE "empresaId"=$1 AND nombre = ANY($2))`, [e, AREAS]);
    await run("áreas demo", `DELETE FROM areas WHERE "empresaId"=$1 AND nombre = ANY($2)`, [e, AREAS]);
    // Alertas y notificaciones generadas con datos de prueba (se regeneran con el cron)
    await run("tareas", `DELETE FROM tareas WHERE "empresaId"=$1`, [e]);
    await run("notificaciones", `DELETE FROM notificaciones WHERE "empresaId"=$1`, [e]);
    // Tipos de documento sin uso
    await run("tipos de documento sin uso", `DELETE FROM tipos_documento t WHERE t."empresaId"=$1 AND NOT EXISTS (SELECT 1 FROM documentos d WHERE d."tipoDocumentoId"=t.id)`, [e]);
    if (dry) { await c.query("ROLLBACK"); console.log("(dry: nada se guardó)"); }
    else { await c.query("COMMIT"); console.log("Limpieza aplicada."); }
  } catch (err) {
    await c.query("ROLLBACK"); console.error("Error, nada se cambió:", err.message); process.exitCode = 1;
  } finally { c.release(); await pool.end(); }
})();
