import type { QueryExecutor } from '../infra/db.js';
import type { EscalonamentosQuery } from '../schemas/query.schemas.js';

export interface EscalonamentoListRow {
  id: number;
  piap_id: number;
  nivel_origem: string | null;
  nivel_destino: string | null;
  campo_escalonado_id: number | null;
  motivo: string | null;
  criado_em: string | null;
  ant_id: number | null;
  ant_nivel_origem: string | null;
  ant_nivel_destino: string | null;
  piap_problema: string | null;
  piap_status: string | null;
  piap_planta_id: number | null;
}

export async function listEscalonamentos(
  db: QueryExecutor,
  filters: EscalonamentosQuery,
): Promise<EscalonamentoListRow[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.nivelOrigem !== undefined) {
    params.push(filters.nivelOrigem);
    conditions.push(`e.nivel_origem = $${params.length}`);
  }

  if (filters.nivelDestino !== undefined) {
    params.push(filters.nivelDestino);
    conditions.push(`e.nivel_destino = $${params.length}`);
  }

  params.push(filters.limit);
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await db.query<EscalonamentoListRow>(
    `
    SELECT
      e.id,
      e.piap_id,
      e.nivel_origem,
      e.nivel_destino,
      e.campo_escalonado_id,
      e.motivo,
      e.criado_em,
      ant.id AS ant_id,
      ant.nivel_origem AS ant_nivel_origem,
      ant.nivel_destino AS ant_nivel_destino,
      p.problema AS piap_problema,
      p.status AS piap_status,
      p.planta_id AS piap_planta_id
    FROM escalonamento e
    LEFT JOIN piap p ON p.id = e.piap_id
    LEFT JOIN escalonamento ant ON ant.id = e.campo_escalonado_id
    ${whereClause}
    ORDER BY e.id ASC
    LIMIT $${params.length}
    `,
    params,
  );
  return result.rows;
}
