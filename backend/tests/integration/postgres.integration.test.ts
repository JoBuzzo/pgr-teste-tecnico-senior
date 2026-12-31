import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { loadEnv } from '../../src/config/env.js';
import { createDbPool } from '../../src/infra/db.js';
import { buildApp } from '../../src/app.js';

describe('Integração real com PostgreSQL (6 endpoints)', () => {
  let pool: pg.Pool;
  let app: FastifyInstance;

  beforeAll(async () => {
    const env = loadEnv();
    pool = createDbPool(env);
    app = await buildApp({ db: pool, logLevel: 'silent' });
  });

  afterAll(async () => {
    await app.close();
    await pool.end();
  });

  it('GET /health responde 200 com banco postgres', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ status: 'ok', banco: 'postgres' });
  });

  it('GET /api/reunioes retorna 12 reuniões em 1 consulta SQL', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/reunioes?plantaId=1&nivel=N1' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBe(12);
    expect(body.consultas_sql).toBe(1);
    expect(body.itens[0]).toHaveProperty('planta_nome');
    expect(body.itens[0]).toHaveProperty('total_participantes');
  });

  it('GET /api/dashboard/1 retorna 10 snapshots com KPIs em 5 consultas SQL', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/dashboard/1' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.planta.id).toBe(1);
    expect(body.snapshots).toHaveLength(10);
    expect(body.consultas_sql).toBe(5);
    expect(body.snapshots[0].kpis.length).toBeGreaterThan(0);
  });

  it('GET /api/piaps retorna 12 PIAPs com escalonamentos e comentários em 3 consultas SQL', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/piaps' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBe(12);
    expect(body.consultas_sql).toBe(3);
    expect(body.itens[0]).toHaveProperty('criado_por');
    expect(Array.isArray(body.itens[0].escalonamentos)).toBe(true);
    expect(Array.isArray(body.itens[0].comentarios)).toBe(true);
  });

  it('GET /api/escalonamentos retorna 15 escalonamentos em 1 consulta SQL', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/escalonamentos' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBe(15);
    expect(body.consultas_sql).toBe(1);
    expect(body.itens[0]).toHaveProperty('piap_resumo');
  });

  it('GET /api/reunioes/1/resumo retorna síntese completa e /9999999 retorna 404', async () => {
    const okRes = await app.inject({ method: 'GET', url: '/api/reunioes/1/resumo' });
    expect(okRes.statusCode).toBe(200);
    const body = okRes.json();
    expect(body.reuniao.id).toBe(1);
    expect(body.consultas_sql).toBeLessThanOrEqual(9);
    expect(body.participantes.length).toBeGreaterThan(0);
    expect(body.pilares.length).toBeGreaterThan(0);

    const notFoundRes = await app.inject({ method: 'GET', url: '/api/reunioes/9999999/resumo' });
    expect(notFoundRes.statusCode).toBe(404);
  });
});
