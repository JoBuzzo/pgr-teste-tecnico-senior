import type { QueryExecutor } from '../infra/db.js';

export interface PlantaRow {
  id: number;
  nome: string;
  codigo: string;
}

export interface SnapshotRow {
  id: number;
  planta_id: number;
  periodo: string;
  delay: number | null;
  speed_loss: number | null;
  waste: number | null;
  oee: number | null;
  kpi_json: unknown;
  recalculado: boolean | null;
}

export interface IndicadorDefRow {
  id: number;
  nome: string;
  unidade: string | null;
  meta: number | null;
  limite_verde: number | null;
  limite_amarelo: number | null;
}

export interface MedicaoDashboardRow {
  id: number;
  indicador_id: number;
  periodo: string;
  real: number | null;
  acumulado: number | null;
  override_valor: string | null;
  origem: string | null;
}

export interface MetaIndicadorRow {
  indicador_id: number;
  periodo: string;
  valor: string | null;
  tipo_periodo: string | null;
}

export async function findPlantaById(
  db: QueryExecutor,
  plantaId: number,
): Promise<PlantaRow | null> {
  const result = await db.query<PlantaRow>(
    'SELECT id, nome, codigo FROM planta WHERE id = $1',
    [plantaId],
  );
  return result.rows[0] ?? null;
}

export async function findRecentSnapshots(
  db: QueryExecutor,
  plantaId: number,
  limit: number,
): Promise<SnapshotRow[]> {
  const result = await db.query<SnapshotRow>(
    `
    SELECT id, planta_id, periodo, delay, speed_loss, waste, oee, kpi_json, recalculado
    FROM dashboard_snapshot
    WHERE planta_id = $1
    ORDER BY periodo DESC, id DESC
    LIMIT $2
    `,
    [plantaId, limit],
  );
  return result.rows;
}

export async function findAllIndicadores(db: QueryExecutor): Promise<IndicadorDefRow[]> {
  const result = await db.query<IndicadorDefRow>(
    'SELECT id, nome, unidade, meta, limite_verde, limite_amarelo FROM indicador ORDER BY id ASC',
  );
  return result.rows;
}

export async function findMedicoesByPlantaAndPeriodos(
  db: QueryExecutor,
  plantaId: number,
  periodos: string[],
  limitPerPeriod = 8,
): Promise<MedicaoDashboardRow[]> {
  if (periodos.length === 0) return [];
  const result = await db.query<MedicaoDashboardRow>(
    `
    WITH ranked AS (
      SELECT
        id,
        indicador_id,
        periodo,
        real,
        acumulado,
        override_valor,
        origem,
        ROW_NUMBER() OVER (PARTITION BY periodo ORDER BY id ASC) AS rn
      FROM indicador_valor
      WHERE planta_id = $1
        AND periodo = ANY($2::date[])
    )
    SELECT id, indicador_id, periodo, real, acumulado, override_valor, origem
    FROM ranked
    WHERE rn <= $3
    ORDER BY periodo DESC, id ASC
    `,
    [plantaId, periodos, limitPerPeriod],
  );
  return result.rows;
}

export async function findMetasByPlantaAndPeriodos(
  db: QueryExecutor,
  plantaId: number,
  periodos: string[],
): Promise<MetaIndicadorRow[]> {
  if (periodos.length === 0) return [];
  const result = await db.query<MetaIndicadorRow>(
    `
    SELECT DISTINCT ON (indicador_id, periodo)
      indicador_id,
      periodo,
      valor,
      tipo_periodo
    FROM meta_indicador
    WHERE planta_id = $1
      AND periodo = ANY($2::date[])
    ORDER BY indicador_id, periodo, id ASC
    `,
    [plantaId, periodos],
  );
  return result.rows;
}
