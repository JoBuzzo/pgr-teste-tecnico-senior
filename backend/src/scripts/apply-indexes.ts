import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../config/env.js';
import { createDbPool } from '../infra/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main(): Promise<void> {
  const env = loadEnv();
  const pool = createDbPool(env);
  const sqlPath = path.resolve(__dirname, '../../sql/indexes.sql');

  try {
    const sql = await readFile(sqlPath, 'utf8');
    const startedAt = performance.now();
    await pool.query(sql);
    await pool.query('ANALYZE;');
    const elapsedMs = Math.round(performance.now() - startedAt);
    console.log(`Índices aplicados e ANALYZE concluído em ${elapsedMs} ms (${sqlPath}).`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Erro ao aplicar índices:', error);
  process.exit(1);
});
