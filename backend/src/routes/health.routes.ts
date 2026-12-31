import type { FastifyInstance } from 'fastify';
import type { QueryExecutor } from '../infra/db.js';

export interface HealthRouteOptions {
  db: QueryExecutor;
}

export async function healthRoutes(
  app: FastifyInstance,
  options: HealthRouteOptions,
): Promise<void> {
  app.get('/health', async (_request, reply) => {
    try {
      const result = await options.db.query<{ ok: number }>('SELECT 1 AS ok');
      const ok = result.rows[0]?.ok === 1;

      if (!ok) {
        return reply.status(503).send({
          status: 'erro',
          servico: 'cr-digital-api',
          banco: 'offline',
          detalhe: 'Falha ao verificar banco',
        });
      }

      return reply.status(200).send({
        status: 'ok',
        servico: 'cr-digital-api',
        banco: 'postgres',
      });
    } catch (error) {
      const detalhe = error instanceof Error ? error.message : 'Falha ao verificar banco';
      return reply.status(503).send({
        status: 'erro',
        servico: 'cr-digital-api',
        banco: 'offline',
        detalhe,
      });
    }
  });
}
