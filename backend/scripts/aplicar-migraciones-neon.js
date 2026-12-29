// Aplica las migraciones de prisma/migrations que falten, por WebSocket a Neon,
// en el mismo orden y con el mismo registro (_prisma_migrations) que `prisma migrate deploy`.
// Uso: DATABASE_URL=... node scripts/aplicar-migraciones-neon.js [--dry]
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { Pool, neonConfig } = require("@neondatabase/serverless");
neonConfig.webSocketConstructor = require("ws");
(async () => {
  const dry = process.argv.includes("--dry");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const dir = path.join(__dirname, "..", "prisma", "migrations");
  const todas = fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, "migration.sql"))).sort();
  const { rows } = await pool.query(`SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL`);
  const hechas = new Set(rows.map((r) => r.migration_name));
  const pendientes = todas.filter((m) => !hechas.has(m));
  console.log("Pendientes:", pendientes.length ? pendientes.join(", ") : "ninguna");
  if (dry) return pool.end();
  for (const m of pendientes) {
    const sql = fs.readFileSync(path.join(dir, m, "migration.sql"), "utf8");
    const checksum = crypto.createHash("sha256").update(sql).digest("hex");
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query(
        `INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
         VALUES ($1, $2, now(), $3, NULL, NULL, now(), 1)`,
        [crypto.randomUUID(), checksum, m]
      );
      await client.query("COMMIT");
      console.log("✓", m);
    } catch (e) {
      await client.query("ROLLBACK");
      console.error("✗", m, e.message);
      process.exitCode = 1;
      break;
    } finally {
      client.release();
    }
  }
  await pool.end();
})();
