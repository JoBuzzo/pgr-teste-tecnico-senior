import type { FastifyInstance } from 'fastify';
import type { QueryExecutor } from '../infra/db.js';
import { parseEscalonamentosQuery } from '../schemas/query.schemas.js';
import { getEscalonamentosList } from '../services/escalonamentos.service.js';

export interface EscalonamentosRouteOptions {
  db: QueryExecutor;
}

export async function escalonamentosRoutes(
  app: FastifyInstance,
  options: EscalonamentosRouteOptions,
): Promise<void> {
  app.get('/api/escalonamentos', async (request, reply) => {
    const query = parseEscalonamentosQuery((request.query ?? {}) as Record<string, unknown>);
    const result = await getEscalonamentosList(options.db, query);
    return reply.status(200).send(result);
  });
}
