import type { QueryExecutor } from '../infra/db.js';
import type { ReunioesQuery } from '../schemas/query.schemas.js';

export interface ReuniaoListRow {
  id: number;
  planta_id: number;
  planta_nome: string | null;
  planta_codigo: string | null;
  nivel: string;
  data_reuniao: string;
  dia_semana: string | null;
  inicio: string | null;
  fim: string | null;
  status: string | null;
  campo_timer_segundos: number | null;
  resumo_texto: string | null;
  total_participantes: number;
  total_presentes: number;
  total_piaps: number;
  total_planos_abertos: number;
}

export interface ReuniaoDetailRow {
  id: number;
  planta_id: number;
  planta_nome: string | null;
  planta_codigo: string | null;
  nivel: string;
  data_reuniao: string;
  dia_semana: string | null;
  inicio: string | null;
  fim: string | null;
  status: string | null;
  campo_timer_segundos: number | null;
  resumo_texto: string | null;
}

export interface ParticipanteRow {
  pessoa_id: number;
  nome: string | null;
  email: string | null;
  cargo: string | null;
  presente: boolean | null;
  papel: string | null;
}

export interface PilarReuniaoRow {
  pilar_id: number;
  descricao: string | null;
  ordem: number | null;
  timer_segundos: number | null;
  observacao: string | null;
}

export interface IndicadorReuniaoRow {
  id: number;
  indicador_id: number;
  nome: string | null;
  unidade: string | null;
  limite_verde: number | null;
  limite_amarelo: number | null;
  periodo: string | null;
  real: number | null;
  acumulado: number | null;
  override_valor: string | null;
  origem: string | null;
}

export interface PlanoAcaoRow {
  id: number;
  dono_id: number | null;
  dono_nome: string | null;
  dono_cargo: string | null;
  descricao: string | null;
  prazo: string | null;
  status: string | null;
  semaforo: string | null;
  concluido: boolean | null;
}

export interface ComentarioEntidadeRow {
  id: number;
  entidade_id: number;
  autor: string | null;
  texto: string | null;
  criado_em: string | null;
}

export interface PiapReuniaoRow {
  id: number;
  criado_por: number | null;
  problema: string | null;
  impacto: string | null;
  acao_imediata: string | null;
  top3: boolean | null;
  go_and_see: boolean | null;
  suporte_solicitado: boolean | null;
  status: string | null;
  criado_em: string | null;
}

export interface EscalonamentoPiapRow {
  id: number;
  piap_id: number;
  nivel_origem: string | null;
  nivel_destino: string | null;
  campo_escalonado_id: number | null;
  motivo: string | null;
}

export async function listReunioes(
  db: QueryExecutor,
  filters: ReunioesQuery,
): Promise<ReuniaoListRow[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.plantaId !== undefined) {
    params.push(filters.plantaId);
    conditions.push(`r.planta_id = $${params.length}`);
  }

  if (filters.nivel !== undefined) {
    params.push(filters.nivel);
    conditions.push(`r.nivel = $${params.length}`);
  }

  if (filters.turno === 'A') {
    conditions.push('EXTRACT(HOUR FROM r.inicio) >= 6 AND EXTRACT(HOUR FROM r.inicio) < 14');
  } else if (filters.turno === 'B') {
    conditions.push('EXTRACT(HOUR FROM r.inicio) >= 14 AND EXTRACT(HOUR FROM r.inicio) < 22');
  } else if (filters.turno === 'C') {
    conditions.push('(EXTRACT(HOUR FROM r.inicio) >= 22 OR EXTRACT(HOUR FROM r.inicio) < 6)');
  }

  params.push(filters.limit);
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    WITH base_reunioes AS (
      SELECT
        r.id,
        r.planta_id,
        pl.nome AS planta_nome,
        pl.codigo AS planta_codigo,
        r.nivel,
        r.data_reuniao,
        r.dia_semana,
        r.inicio,
        r.fim,
        r.status,
        r.campo_timer_segundos,
        r.resumo_texto
      FROM reuniao r
      LEFT JOIN planta pl ON pl.id = r.planta_id
      ${whereClause}
      ORDER BY r.id ASC
      LIMIT $${params.length}
    )
    SELECT
      br.*,
      COALESCE(pres.total_participantes, 0)::int AS total_participantes,
      COALESCE(pres.total_presentes, 0)::int AS total_presentes,
      COALESCE(pi.total_piaps, 0)::int AS total_piaps,
      COALESCE(pa.total_planos_abertos, 0)::int AS total_planos_abertos
    FROM base_reunioes br
    LEFT JOIN LATERAL (
      SELECT
        COUNT(*) AS total_participantes,
        COUNT(*) FILTER (WHERE ru.presente IS TRUE) AS total_presentes
      FROM reuniao_usuario ru
      WHERE ru.reuniao_id = br.id
    ) pres ON TRUE
    LEFT JOIN LATERAL (
      SELECT COUNT(*) AS total_piaps
      FROM piap p
      WHERE p.reuniao_id = br.id
    ) pi ON TRUE
    LEFT JOIN LATERAL (
      SELECT COUNT(*) AS total_planos_abertos
      FROM plano_acao a
      WHERE a.reuniao_id = br.id
        AND COALESCE(a.concluido, FALSE) = FALSE
        AND UPPER(COALESCE(a.status, '')) NOT IN ('CONCLUIDO', 'CANCELADO')
    ) pa ON TRUE
    ORDER BY br.id ASC
  `;

  const result = await db.query<ReuniaoListRow>(sql, params);
  return result.rows;
}

export async function findReuniaoById(
  db: QueryExecutor,
  reuniaoId: number,
): Promise<ReuniaoDetailRow | null> {
  const result = await db.query<ReuniaoDetailRow>(
    `
    SELECT
      r.id,
      r.planta_id,
      pl.nome AS planta_nome,
      pl.codigo AS planta_codigo,
      r.nivel,
      r.data_reuniao,
      r.dia_semana,
      r.inicio,
      r.fim,
      r.status,
      r.campo_timer_segundos,
      r.resumo_texto
    FROM reuniao r
    LEFT JOIN planta pl ON pl.id = r.planta_id
    WHERE r.id = $1
    `,
    [reuniaoId],
  );
  return result.rows[0] ?? null;
}

export async function findParticipantesByReuniaoId(
  db: QueryExecutor,
  reuniaoId: number,
): Promise<ParticipanteRow[]> {
  const result = await db.query<ParticipanteRow>(
    `
    SELECT
      ru.pessoa_id,
      p.nome,
      p.email,
      p.cargo,
      ru.presente,
      ru.papel
    FROM reuniao_usuario ru
    LEFT JOIN pessoa p ON p.id = ru.pessoa_id
    WHERE ru.reuniao_id = $1
    ORDER BY ru.pessoa_id ASC
    `,
    [reuniaoId],
  );
  return result.rows;
}

export async function findPilaresByReuniaoId(
  db: QueryExecutor,
  reuniaoId: number,
): Promise<PilarReuniaoRow[]> {
  const result = await db.query<PilarReuniaoRow>(
    `
    SELECT
      rp.pilar_id,
      p.descricao,
      p.ordem,
      rp.timer_segundos,
      rp.observacao
    FROM reuniao_pilar rp
    LEFT JOIN pilar p ON p.id = rp.pilar_id
    WHERE rp.reuniao_id = $1
    ORDER BY COALESCE(p.ordem, 0) ASC, rp.pilar_id ASC
    `,
    [reuniaoId],
  );
  return result.rows;
}

export async function findIndicadoresByReuniaoId(
  db: QueryExecutor,
  reuniaoId: number,
): Promise<IndicadorReuniaoRow[]> {
  const result = await db.query<IndicadorReuniaoRow>(
    `
    SELECT
      iv.id,
      iv.indicador_id,
      i.nome,
      i.unidade,
      i.limite_verde,
      i.limite_amarelo,
      iv.periodo,
      iv.real,
      iv.acumulado,
      iv.override_valor,
      iv.origem
    FROM indicador_valor iv
    LEFT JOIN indicador i ON i.id = iv.indicador_id
    WHERE iv.reuniao_id = $1
    ORDER BY iv.id ASC
    `,
    [reuniaoId],
  );
  return result.rows;
}

export async function findPlanosAcaoByReuniaoId(
  db: QueryExecutor,
  reuniaoId: number,
): Promise<PlanoAcaoRow[]> {
  const result = await db.query<PlanoAcaoRow>(
    `
    SELECT
      pa.id,
      pa.dono_id,
      p.nome AS dono_nome,
      p.cargo AS dono_cargo,
      pa.descricao,
      pa.prazo,
      pa.status,
      pa.semaforo,
      pa.concluido
    FROM plano_acao pa
    LEFT JOIN pessoa p ON p.id = pa.dono_id
    WHERE pa.reuniao_id = $1
    ORDER BY pa.id ASC
    `,
    [reuniaoId],
  );
  return result.rows;
}

export async function findPiapsByReuniaoId(
  db: QueryExecutor,
  reuniaoId: number,
): Promise<PiapReuniaoRow[]> {
  const result = await db.query<PiapReuniaoRow>(
    `
    SELECT
      id,
      criado_por,
      problema,
      impacto,
      acao_imediata,
      top3,
      go_and_see,
      suporte_solicitado,
      status,
      criado_em
    FROM piap
    WHERE reuniao_id = $1
    ORDER BY id ASC
    `,
    [reuniaoId],
  );
  return result.rows;
}

export async function findComentariosByEntidadeIds(
  db: QueryExecutor,
  entidadeTipo: 'REUNIAO' | 'PLANO',
  entidadeIds: number[],
): Promise<ComentarioEntidadeRow[]> {
  if (entidadeIds.length === 0) return [];
  const result = await db.query<ComentarioEntidadeRow>(
    `
    SELECT
      c.id,
      c.entidade_id,
      p.nome AS autor,
      c.texto,
      c.criado_em
    FROM comentario c
    LEFT JOIN pessoa p ON p.id = c.pessoa_id
    WHERE c.entidade_tipo = $1
      AND c.entidade_id = ANY($2::bigint[])
    ORDER BY c.id ASC
    `,
    [entidadeTipo, entidadeIds],
  );
  return result.rows;
}

export async function findEscalonamentosByPiapIds(
  db: QueryExecutor,
  piapIds: number[],
): Promise<EscalonamentoPiapRow[]> {
  if (piapIds.length === 0) return [];
  const result = await db.query<EscalonamentoPiapRow>(
    `
    SELECT
      id,
      piap_id,
      nivel_origem,
      nivel_destino,
      campo_escalonado_id,
      motivo
    FROM escalonamento
    WHERE piap_id = ANY($1::bigint[])
    ORDER BY piap_id ASC, id ASC
    `,
    [piapIds],
  );
  return result.rows;
}
