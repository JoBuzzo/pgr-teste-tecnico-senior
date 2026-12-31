import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import type { QueryExecutor } from '../src/infra/db.js';

describe('GET /health', () => {
  it('retorna 200 quando o PostgreSQL responde SELECT 1', async () => {
    const db: QueryExecutor = {
      query: vi.fn().mockResolvedValue({ rows: [{ ok: 1 }] }),
    };

    const app = await buildApp({ db, logLevel: 'silent' });
    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'ok',
      servico: 'cr-digital-api',
      banco: 'postgres',
    });

    await app.close();
  });

  it('retorna 503 quando o PostgreSQL está indisponível', async () => {
    const db: QueryExecutor = {
      query: vi.fn().mockRejectedValue(new Error('connection refused')),
    };

    const app = await buildApp({ db, logLevel: 'silent' });
    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({
      status: 'erro',
      servico: 'cr-digital-api',
      banco: 'offline',
      detalhe: 'connection refused',
    });

    await app.close();
  });

  it('retorna 404 para rota inexistente e 405 para método não permitido', async () => {
    const db: QueryExecutor = {
      query: vi.fn(),
    };

    const app = await buildApp({ db, logLevel: 'silent' });

    const notFoundRes = await app.inject({ method: 'GET', url: '/rota-inexistente' });
    expect(notFoundRes.statusCode).toBe(404);

    const methodNotAllowedRes = await app.inject({ method: 'POST', url: '/health' });
    expect(methodNotAllowedRes.statusCode).toBe(405);

    await app.close();
  });
});
