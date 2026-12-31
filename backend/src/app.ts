import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { ZodError } from 'zod';
import { AppError } from './errors/app-error.js';
import type { QueryExecutor } from './infra/db.js';
import { healthRoutes } from './routes/health.routes.js';
import { reunioesRoutes } from './routes/reunioes.routes.js';
import { dashboardRoutes } from './routes/dashboard.routes.js';
import { piapsRoutes } from './routes/piaps.routes.js';
import { escalonamentosRoutes } from './routes/escalonamentos.routes.js';

export interface BuildAppOptions {
  db: QueryExecutor;
  logLevel?: string;
}

export async function buildApp(options: BuildAppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      options.logLevel === 'silent'
        ? false
        : {
            level: options.logLevel ?? 'info',
          },
  });

  await app.register(cors, { origin: true });

  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('x-content-type-options', 'nosniff');
    return payload;
  });

  app.setNotFoundHandler((request, reply) => {
    if (request.method !== 'GET') {
      return reply.status(405).send({
        erro: 'Método não permitido',
        metodo_recebido: request.method,
      });
    }
    return reply.status(404).send({
      erro: 'Rota não encontrada',
      caminho: request.url,
    });
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        erro: error.message,
        ...error.extra,
      });
    }

    if (error instanceof ZodError) {
      return reply.status(400).send({
        erro: error.issues[0]?.message ?? 'Parâmetros inválidos',
        detalhes: error.issues.map((issue) => ({
          campo: issue.path.join('.'),
          mensagem: issue.message,
        })),
      });
    }

    request.log.error(error, 'Erro interno não tratado');
    return reply.status(500).send({
      erro: 'Erro interno',
      detalhe: error instanceof Error ? error.message : 'Erro inesperado',
    });
  });

  await app.register(healthRoutes, { db: options.db });
  await app.register(reunioesRoutes, { db: options.db });
  await app.register(dashboardRoutes, { db: options.db });
  await app.register(piapsRoutes, { db: options.db });
  await app.register(escalonamentosRoutes, { db: options.db });

  return app;
}
