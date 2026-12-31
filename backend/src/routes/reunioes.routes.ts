import type { FastifyInstance } from 'fastify';
import type { QueryExecutor } from '../infra/db.js';
import { parsePositiveIdParam, parseReunioesQuery } from '../schemas/query.schemas.js';
import { getReuniaoResumo, getReunioesList } from '../services/reunioes.service.js';

export interface ReunioesRouteOptions {
  db: QueryExecutor;
}

export async function reunioesRoutes(
  app: FastifyInstance,
  options: ReunioesRouteOptions,
): Promise<void> {
  app.get('/api/reunioes', async (request, reply) => {
    const query = parseReunioesQuery((request.query ?? {}) as Record<string, unknown>);
    const result = await getReunioesList(options.db, query);
    return reply.status(200).send(result);
  });

  app.get('/api/reunioes/:id/resumo', async (request, reply) => {
    const params = request.params as { id?: string };
    const reuniaoId = parsePositiveIdParam(params.id, 'ID de reunião inválido');
    const result = await getReuniaoResumo(options.db, reuniaoId);
    return reply.status(200).send(result);
  });
}
