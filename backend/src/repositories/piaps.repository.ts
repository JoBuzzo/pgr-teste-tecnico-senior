import type { QueryExecutor } from '../infra/db.js';
import type { PiapsQuery } from '../schemas/query.schemas.js';

export interface PiapListRow {
  id: number;
  planta_id: number;
  reuniao_id: number;
  criado_por: number | null;
  autor_nome: string | null;
  autor_cargo: string | null;
  problema: string | null;
  impacto: string | null;
  acao_imediata: string | null;
  top3: boolean | null;
  go_and_see: boolean | null;
  suporte_solicitado: boolean | null;
  status: string | null;
  criado_em: string | null;
}

export interface PiapEscalonamentoRow {
  id: number;
  piap_id: number;
  nivel_origem: string | null;
  nivel_destino: string | null;
  campo_escalonado_id: number | null;
  motivo: string | null;
  criado_em: string | null;
}

export interface PiapComentarioRow {
  id: number;
  entidade_id: number;
  autor: string | null;
  texto: string | null;
  criado_em: string | null;
}

export async function listPiaps(
  db: QueryExecutor,
  filters: PiapsQuery,
): Promise<PiapListRow[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status !== undefined) {
    params.push(filters.status);
    conditions.push(`UPPER(p.status) = $${params.length}`);
  }

  if (filters.top3 !== undefined) {
    params.push(filters.top3);
    conditions.push(`p.top3 = $${params.length}`);
  }

  params.push(filters.limit);
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await db.query<PiapListRow>(
    `
    SELECT
      p.id,
      p.planta_id,
      p.reuniao_id,
      p.criado_por,
      pe.nome AS autor_nome,
      pe.cargo AS autor_cargo,
      p.problema,
      p.impacto,
      p.acao_imediata,
      p.top3,
      p.go_and_see,
      p.suporte_solicitado,
      p.status,
      p.criado_em
    FROM piap p
    LEFT JOIN pessoa pe ON pe.id = p.criado_por
    ${whereClause}
    ORDER BY p.id ASC
    LIMIT $${params.length}
    `,
    params,
  );
  return result.rows;
}

export async function findEscalonamentosByPiapIdsBatch(
  db: QueryExecutor,
  piapIds: number[],
): Promise<PiapEscalonamentoRow[]> {
  if (piapIds.length === 0) return [];
  const result = await db.query<PiapEscalonamentoRow>(
    `
    SELECT
      id,
      piap_id,
      nivel_origem,
      nivel_destino,
      campo_escalonado_id,
      motivo,
      criado_em
    FROM escalonamento
    WHERE piap_id = ANY($1::bigint[])
    ORDER BY piap_id ASC, id ASC
    `,
    [piapIds],
  );
  return result.rows;
}

export async function findRecentComentariosByPiapIdsBatch(
  db: QueryExecutor,
  piapIds: number[],
  limitPerPiap = 5,
): Promise<PiapComentarioRow[]> {
  if (piapIds.length === 0) return [];
  const result = await db.query<PiapComentarioRow>(
    `
    WITH ranked AS (
      SELECT
        c.id,
        c.entidade_id,
        p.nome AS autor,
        c.texto,
        c.criado_em,
        ROW_NUMBER() OVER (PARTITION BY c.entidade_id ORDER BY c.criado_em DESC, c.id DESC) AS rn
      FROM comentario c
      LEFT JOIN pessoa p ON p.id = c.pessoa_id
      WHERE c.entidade_tipo = 'PIAP'
        AND c.entidade_id = ANY($1::bigint[])
    )
    SELECT id, entidade_id, autor, texto, criado_em
    FROM ranked
    WHERE rn <= $2
    ORDER BY entidade_id ASC, criado_em DESC, id DESC
    `,
    [piapIds, limitPerPiap],
  );
  return result.rows;
}
