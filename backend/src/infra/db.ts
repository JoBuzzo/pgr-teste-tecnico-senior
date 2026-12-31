import pg from 'pg';
import type { Env } from '../config/env.js';

const { Pool, types } = pg;

// Preserva DATE (OID 1082) como "YYYY-MM-DD" e TIMESTAMP (OID 1114) como "YYYY-MM-DD HH:mm:ss"
// evitando deslocamentos de fuso horário ao converter para Date no Node.js.
types.setTypeParser(types.builtins.DATE, (val: string) => val);
types.setTypeParser(types.builtins.TIMESTAMP, (val: string) =>
  val.length >= 19 ? val.slice(0, 19) : val,
);
// Converte BIGINT / INT8 (OID 20) para number (seguro dentro de Number.MAX_SAFE_INTEGER)
types.setTypeParser(types.builtins.INT8, (val: string) => Number(val));

export interface QueryExecutor {
  query<T extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<pg.QueryResult<T>>;
}

export class TrackedQueryExecutor implements QueryExecutor {
  private queryCount = 0;
  private readonly startTime = performance.now();

  constructor(private readonly pool: QueryExecutor) {}

  async query<T extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<pg.QueryResult<T>> {
    this.queryCount += 1;
    return this.pool.query<T>(text, values);
  }

  get sqlCount(): number {
    return this.queryCount;
  }

  get elapsedMs(): number {
    return Math.round(performance.now() - this.startTime);
  }
}

export function createDbPool(env: Env): pg.Pool {
  return new Pool({
    host: env.PGR_DB_HOST,
    port: env.PGR_DB_PORT,
    database: env.PGR_DB_NAME,
    user: env.PGR_DB_USER,
    password: env.PGR_DB_PASSWORD,
    max: env.PGR_DB_POOL_MAX,
    idleTimeoutMillis: env.PGR_DB_IDLE_TIMEOUT_MS,
    connectionTimeoutMillis: env.PGR_DB_CONNECTION_TIMEOUT_MS,
  });
}
