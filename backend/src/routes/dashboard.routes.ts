import type { FastifyInstance } from 'fastify';
import type { QueryExecutor } from '../infra/db.js';
import { parseDashboardDays, parsePositiveIdParam } from '../schemas/query.schemas.js';
import { getDashboardByPlanta } from '../services/dashboard.service.js';

export interface DashboardRouteOptions {
  db: QueryExecutor;
}

export async function dashboardRoutes(
  app: FastifyInstance,
  options: DashboardRouteOptions,
): Promise<void> {
  app.get('/api/dashboard/:plantaId', async (request, reply) => {
    const params = request.params as { plantaId?: string };
    const query = (request.query ?? {}) as { dias?: string };
    const plantaId = parsePositiveIdParam(params.plantaId, 'ID de planta inválido');
    const dias = parseDashboardDays(query.dias);
    const result = await getDashboardByPlanta(options.db, plantaId, dias);
    return reply.status(200).send(result);
  });
}
