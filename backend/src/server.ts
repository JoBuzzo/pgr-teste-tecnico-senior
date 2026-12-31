import { loadEnv } from './config/env.js';
import { createDbPool } from './infra/db.js';
import { buildApp } from './app.js';

async function main(): Promise<void> {
  const env = loadEnv();
  const pool = createDbPool(env);
  const app = await buildApp({ db: pool, logLevel: env.LOG_LEVEL });

  const shutdown = async (signal: string): Promise<void> => {
    app.log.info({ signal }, 'Encerrando servidor...');
    try {
      await app.close();
      await pool.end();
      process.exit(0);
    } catch (error) {
      app.log.error(error, 'Erro ao encerrar servidor');
      process.exit(1);
    }
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  await app.listen({ port: env.PORT, host: env.HOST });
}

main().catch((error) => {
  console.error('Falha ao iniciar servidor:', error);
  process.exit(1);
});
