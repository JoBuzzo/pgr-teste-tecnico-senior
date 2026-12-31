import { TrackedQueryExecutor, type QueryExecutor } from '../infra/db.js';
import { listEscalonamentos } from '../repositories/escalonamentos.repository.js';
import type { EscalonamentosQuery } from '../schemas/query.schemas.js';

export async function getEscalonamentosList(
  db: QueryExecutor,
  filters: EscalonamentosQuery,
) {
  const tracked = new TrackedQueryExecutor(db);
  const rows = await listEscalonamentos(tracked, filters);

  const itens = rows.map((row) => ({
    id: row.id,
    piap_id: row.piap_id,
    nivel_origem: row.nivel_origem ?? '',
    nivel_destino: row.nivel_destino ?? '',
    campo_escalonado_id: row.campo_escalonado_id,
    escalonamento_anterior:
      row.ant_id !== null
        ? {
            id: row.ant_id,
            nivel_origem: row.ant_nivel_origem,
            nivel_destino: row.ant_nivel_destino,
          }
        : null,
    motivo: row.motivo ?? '',
    criado_em: row.criado_em ?? '',
    piap_resumo:
      row.piap_planta_id !== null
        ? {
            problema: row.piap_problema,
            status: row.piap_status,
            planta_id: row.piap_planta_id,
          }
        : null,
  }));

  return {
    total: itens.length,
    tempo_ms: tracked.elapsedMs,
    consultas_sql: tracked.sqlCount,
    itens,
  };
}
