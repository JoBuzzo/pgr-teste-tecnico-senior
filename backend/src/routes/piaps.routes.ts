import type { FastifyInstance } from 'fastify';
import type { QueryExecutor } from '../infra/db.js';
import { parsePiapsQuery } from '../schemas/query.schemas.js';
import { getPiapsList } from '../services/piaps.service.js';

export interface PiapsRouteOptions {
  db: QueryExecutor;
}

export async function piapsRoutes(
  app: FastifyInstance,
  options: PiapsRouteOptions,
): Promise<void> {
  app.get('/api/piaps', async (request, reply) => {
    const query = parsePiapsQuery((request.query ?? {}) as Record<string, unknown>);
    const result = await getPiapsList(options.db, query);
    return reply.status(200).send(result);
  });
}
