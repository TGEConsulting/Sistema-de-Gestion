/**
 * Carga masiva de los archivos del paquete documental en la app (vía API).
 *
 * Recorre una carpeta (recursivo), identifica cada archivo por el código al inicio
 * del nombre ("PR-IMS-03-F01 Solicitud de cambio Rev 00.xlsx" → PR-IMS-03-F01),
 * genera el PDF de consulta con LibreOffice (si está instalado) y sube ambos a
 * POST /api/documentos/:id/archivo. Idempotente: el servidor no reescribe un
 * archivo con el mismo sha256.
 *
 *   npx tsx scripts/cargar-archivos-documentos.ts --carpeta "C:/.../Norma Integrada" \
 *       --api https://<backend>/api --email admin@... --password ... [--pdf-dir ./pdf] [--solo PR-IMS-03]
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const args = Object.fromEntries(
  process.argv.slice(2).reduce<string[][]>((acc, a, i, arr) => {
    if (a.startsWith("--")) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith("--") ? arr[i + 1] : "true"]);
    return acc;
  }, [])
);
const carpeta = args.carpeta;
const api = (args.api ?? "http://localhost:4000/api").replace(/\/$/, "");
if (!carpeta || !args.email || !args.password) {
  console.error("Uso: --carpeta <dir> --api <url> --email <e> --password <p> [--pdf-dir <dir>] [--solo <codigo>]");
  process.exit(1);
}
const pdfDir = path.resolve(args["pdf-dir"] ?? path.join(process.cwd(), ".pdf-consulta"));
fs.mkdirSync(pdfDir, { recursive: true });

const RE_CODIGO = /^([A-Z]{2}-[A-Z]{2,3}-\d{2}(?:-[AFI]\d{2})?)\s/;
const EXT = new Set([".xlsx", ".docx", ".pdf", ".xls", ".doc"]);
const MIME: Record<string, string> = {
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".xls": "application/vnd.ms-excel",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".doc": "application/msword",
  ".pdf": "application/pdf",
};

/** Último archivo por código (ignora 99_Historico y temporales de Office). */
function recolectar(dir: string, acc: Map<string, { original?: string; pdf?: string }>) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!/^99_Historico|^\./i.test(e.name)) recolectar(p, acc);
      continue;
    }
    if (e.name.startsWith("~$") || !EXT.has(path.extname(e.name).toLowerCase())) continue;
    const m = e.name.match(RE_CODIGO);
    if (!m) continue;
    const entry = acc.get(m[1]) ?? {};
    if (path.extname(e.name).toLowerCase() === ".pdf") entry.pdf = p;
    else entry.original = p;
    acc.set(m[1], entry);
  }
}

function convertirAPdf(original: string): string | null {
  const destino = path.join(pdfDir, path.basename(original).replace(/\.[^.]+$/, ".pdf"));
  if (fs.existsSync(destino) && fs.statSync(destino).mtimeMs >= fs.statSync(original).mtimeMs) return destino;
  try {
    execFileSync("soffice", ["--headless", "--norestore", "--convert-to", "pdf", "--outdir", pdfDir, original], { stdio: "ignore", timeout: 120_000 });
    return fs.existsSync(destino) ? destino : null;
  } catch {
    return null;
  }
}

async function main() {
  const login = await fetch(`${api}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: args.email, password: args.password }),
  });
  if (!login.ok) throw new Error(`Login falló: ${login.status} ${await login.text()}`);
  const { token } = (await login.json()) as { token: string };
  const auth = { Authorization: `Bearer ${token}` };

  // Mapa código → id de documento (toda la lista)
  const ids = new Map<string, string>();
  for (let page = 1; ; page++) {
    const r = await fetch(`${api}/documentos?page=${page}&pageSize=100`, { headers: auth });
    if (!r.ok) throw new Error(`Listado falló: ${r.status}`);
    const j = (await r.json()) as { data: { id: string; codigo: string }[]; pagination: { totalPages: number } };
    j.data.forEach((d) => ids.set(d.codigo, d.id));
    if (page >= j.pagination.totalPages) break;
  }

  const archivos = new Map<string, { original?: string; pdf?: string }>();
  recolectar(path.resolve(carpeta), archivos);
  console.log(`${archivos.size} códigos con archivo en la carpeta · ${ids.size} documentos en la app`);

  let ok = 0, sinDoc = 0, err = 0;
  const sinDocumento: string[] = [];
  for (const [codigo, a] of [...archivos.entries()].sort()) {
    if (args.solo && !codigo.startsWith(args.solo)) continue;
    const id = ids.get(codigo);
    if (!id) { sinDoc++; sinDocumento.push(codigo); continue; }
    const form = new FormData();
    if (a.original) {
      form.append("original", new Blob([fs.readFileSync(a.original)], { type: MIME[path.extname(a.original).toLowerCase()] }), path.basename(a.original));
    }
    const pdf = a.pdf ?? (a.original ? convertirAPdf(a.original) : null);
    if (pdf) form.append("pdf", new Blob([fs.readFileSync(pdf)], { type: "application/pdf" }), path.basename(pdf));
    const r = await fetch(`${api}/documentos/${id}/archivo`, { method: "POST", headers: auth, body: form });
    if (r.ok) {
      const j = (await r.json()) as { archivos: { tipo: string; sinCambios: boolean }[] };
      ok++;
      console.log(`✓ ${codigo}  ${j.archivos.map((x) => `${x.tipo}${x.sinCambios ? " (=)" : ""}`).join(" + ")}${pdf ? "" : "  [sin PDF]"}`);
    } else {
      err++;
      console.log(`✗ ${codigo}  ${r.status} ${(await r.text()).slice(0, 200)}`);
    }
  }
  console.log(`\nCargados: ${ok} · errores: ${err} · sin documento en la app: ${sinDoc}${sinDocumento.length ? ` (${sinDocumento.join(", ")})` : ""}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
