import { AppError } from '../errors/app-error.js';
import {
  calculateSemaphore,
  extractTrend,
  parseNumericString,
  resolveEffectiveValue,
} from '../domain/kpi-rules.js';
import { TrackedQueryExecutor, type QueryExecutor } from '../infra/db.js';
import {
  findAllIndicadores,
  findMedicoesByPlantaAndPeriodos,
  findMetasByPlantaAndPeriodos,
  findPlantaById,
  findRecentSnapshots,
  type IndicadorDefRow,
  type MedicaoDashboardRow,
  type MetaIndicadorRow,
} from '../repositories/dashboard.repository.js';

export async function getDashboardByPlanta(
  db: QueryExecutor,
  plantaId: number,
  diasLimit: number,
) {
  const tracked = new TrackedQueryExecutor(db);

  const planta = await findPlantaById(tracked, plantaId);
  if (!planta) {
    throw AppError.notFound('Planta não encontrada');
  }

  const [snapshotsRows, indicadoresDefRows] = await Promise.all([
    findRecentSnapshots(tracked, plantaId, diasLimit),
    findAllIndicadores(tracked),
  ]);

  const indicadoresById = new Map<number, IndicadorDefRow>();
  for (const ind of indicadoresDefRows) {
    indicadoresById.set(ind.id, ind);
  }

  const periodosUnicos = Array.from(new Set(snapshotsRows.map((s) => s.periodo)));

  const [medicoesRows, metasRows] = await Promise.all([
    findMedicoesByPlantaAndPeriodos(tracked, plantaId, periodosUnicos, 8),
    findMetasByPlantaAndPeriodos(tracked, plantaId, periodosUnicos),
  ]);

  const medicoesPorPeriodo = new Map<string, MedicaoDashboardRow[]>();
  for (const m of medicoesRows) {
    const list = medicoesPorPeriodo.get(m.periodo) ?? [];
    list.push(m);
    medicoesPorPeriodo.set(m.periodo, list);
  }

  const metaPorChave = new Map<string, MetaIndicadorRow>();
  for (const meta of metasRows) {
    metaPorChave.set(`${meta.indicador_id}|${meta.periodo}`, meta);
  }

  let oeeAnterior: number | null = null;
  const snapshots = snapshotsRows.map((snap) => {
    const oeeVal = snap.oee ?? 0;
    const tendencia = extractTrend(snap.kpi_json, oeeVal, oeeAnterior);
    oeeAnterior = oeeVal;

    const medicoesDoDia = medicoesPorPeriodo.get(snap.periodo) ?? [];
    const kpis = medicoesDoDia.map((mv) => {
      const def = indicadoresById.get(mv.indicador_id);
      const nome = def?.nome ?? 'Desconhecido';
      const unidade = def?.unidade ?? '%';
      const real = mv.real ?? 0;
      const acumulado = mv.acumulado ?? 0;
      const { overrideValor, valorEfetivo } = resolveEffectiveValue(real, mv.override_valor);

      const metaRow = metaPorChave.get(`${mv.indicador_id}|${snap.periodo}`);
      const metaParsed = parseNumericString(metaRow?.valor);
      const meta = metaParsed !== null ? metaParsed : (def?.meta ?? 0);
      const tipoPeriodo = metaRow?.tipo_periodo?.trim() || 'DIA';

      const semaforo =
        def && def.limite_verde !== null && def.limite_amarelo !== null
          ? calculateSemaphore(nome, valorEfetivo, def.limite_verde, def.limite_amarelo)
          : 'VERDE';

      return {
        medicao_id: mv.id,
        indicador_id: mv.indicador_id,
        nome,
        unidade,
        real,
        acumulado,
        override_valor: overrideValor,
        valor_efetivo: valorEfetivo,
        meta,
        tipo_periodo: tipoPeriodo,
        origem: mv.origem ?? 'SISTEMA',
        semaforo,
      };
    });

    return {
      id: snap.id,
      planta_id: snap.planta_id,
      periodo: snap.periodo,
      delay: snap.delay ?? 0,
      speed_loss: snap.speed_loss ?? 0,
      waste: snap.waste ?? 0,
      oee: oeeVal,
      tendencia,
      recalculado: Boolean(snap.recalculado),
      kpis,
    };
  });

  return {
    planta: {
      id: planta.id,
      nome: planta.nome,
      codigo: planta.codigo,
    },
    tempo_ms: tracked.elapsedMs,
    consultas_sql: tracked.sqlCount,
    snapshots,
  };
}
