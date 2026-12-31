import { AppError } from '../errors/app-error.js';
import {
  calculateSemaphore,
  formatPlantDisplayName,
  resolveEffectiveValue,
} from '../domain/kpi-rules.js';
import { TrackedQueryExecutor, type QueryExecutor } from '../infra/db.js';
import {
  findComentariosByEntidadeIds,
  findEscalonamentosByPiapIds,
  findIndicadoresByReuniaoId,
  findParticipantesByReuniaoId,
  findPiapsByReuniaoId,
  findPilaresByReuniaoId,
  findPlanosAcaoByReuniaoId,
  findReuniaoById,
  listReunioes,
} from '../repositories/reunioes.repository.js';
import type { ReunioesQuery } from '../schemas/query.schemas.js';

export async function getReunioesList(db: QueryExecutor, filters: ReunioesQuery) {
  const tracked = new TrackedQueryExecutor(db);
  const rows = await listReunioes(tracked, filters);

  const itens = rows.map((row) => ({
    id: row.id,
    planta_id: row.planta_id,
    planta_nome: formatPlantDisplayName(row.planta_nome, row.planta_codigo, row.planta_id),
    nivel: row.nivel ?? 'N1',
    data_reuniao: row.data_reuniao ?? '',
    dia_semana: row.dia_semana ?? '',
    inicio: row.inicio ?? '',
    fim: row.fim ?? '',
    status: row.status ?? 'ABERTA',
    campo_timer_segundos: row.campo_timer_segundos ?? 0,
    resumo_texto: row.resumo_texto ?? '',
    total_participantes: row.total_participantes,
    total_presentes: row.total_presentes,
    total_piaps: row.total_piaps,
    total_planos_abertos: row.total_planos_abertos,
  }));

  return {
    total: itens.length,
    tempo_ms: tracked.elapsedMs,
    consultas_sql: tracked.sqlCount,
    itens,
  };
}

export async function getReuniaoResumo(db: QueryExecutor, reuniaoId: number) {
  const tracked = new TrackedQueryExecutor(db);
  const reuniao = await findReuniaoById(tracked, reuniaoId);

  if (!reuniao) {
    throw AppError.notFound('Reunião não encontrada');
  }

  const [
    participantesRows,
    pilaresRows,
    indicadoresRows,
    planosRows,
    piapsRows,
    comentariosReuniaoRows,
  ] = await Promise.all([
    findParticipantesByReuniaoId(tracked, reuniaoId),
    findPilaresByReuniaoId(tracked, reuniaoId),
    findIndicadoresByReuniaoId(tracked, reuniaoId),
    findPlanosAcaoByReuniaoId(tracked, reuniaoId),
    findPiapsByReuniaoId(tracked, reuniaoId),
    findComentariosByEntidadeIds(tracked, 'REUNIAO', [reuniaoId]),
  ]);

  const planoIds = planosRows.map((p) => p.id);
  const piapIds = piapsRows.map((p) => p.id);

  const [comentariosPlanosRows, escalonamentosRows] = await Promise.all([
    findComentariosByEntidadeIds(tracked, 'PLANO', planoIds),
    findEscalonamentosByPiapIds(tracked, piapIds),
  ]);

  const comentariosPorPlano = new Map<number, Array<{ texto: string | null; criado_em: string }>>();
  for (const com of comentariosPlanosRows) {
    const list = comentariosPorPlano.get(com.entidade_id) ?? [];
    list.push({
      texto: com.texto,
      criado_em: com.criado_em ?? '',
    });
    comentariosPorPlano.set(com.entidade_id, list);
  }

  const escalonamentosPorPiap = new Map<
    number,
    Array<{
      id: number;
      nivel_origem: string;
      nivel_destino: string;
      campo_escalonado_id: number | null;
      motivo: string;
    }>
  >();
  for (const esc of escalonamentosRows) {
    const list = escalonamentosPorPiap.get(esc.piap_id) ?? [];
    list.push({
      id: esc.id,
      nivel_origem: esc.nivel_origem ?? '',
      nivel_destino: esc.nivel_destino ?? '',
      campo_escalonado_id: esc.campo_escalonado_id,
      motivo: esc.motivo ?? '',
    });
    escalonamentosPorPiap.set(esc.piap_id, list);
  }

  const tempoTotalPilares = pilaresRows.reduce((acc, p) => acc + (p.timer_segundos ?? 0), 0);

  return {
    tempo_ms: tracked.elapsedMs,
    consultas_sql: tracked.sqlCount,
    reuniao: {
      id: reuniao.id,
      planta_id: reuniao.planta_id,
      planta:
        reuniao.planta_nome || reuniao.planta_codigo
          ? { nome: reuniao.planta_nome, codigo: reuniao.planta_codigo }
          : null,
      nivel: reuniao.nivel ?? 'N1',
      data_reuniao: reuniao.data_reuniao ?? '',
      dia_semana: reuniao.dia_semana ?? '',
      inicio: reuniao.inicio ?? '',
      fim: reuniao.fim ?? '',
      status: reuniao.status ?? '',
      campo_timer_segundos: reuniao.campo_timer_segundos ?? 0,
      resumo_texto: reuniao.resumo_texto ?? '',
    },
    tempo_total_pilares_segundos: tempoTotalPilares,
    participantes: participantesRows.map((p) => ({
      pessoa_id: p.pessoa_id,
      nome: p.nome ?? 'Desconhecido',
      email: p.email,
      cargo: p.cargo,
      presente: Boolean(p.presente),
      papel: p.papel ?? 'PARTICIPANTE',
    })),
    pilares: pilaresRows.map((p) => ({
      pilar_id: p.pilar_id,
      descricao: p.descricao ?? 'Pilar',
      ordem: p.ordem ?? 0,
      timer_segundos: p.timer_segundos ?? 0,
      observacao: p.observacao ?? '',
    })),
    indicadores: indicadoresRows.map((iv) => {
      const real = iv.real ?? 0;
      const nome = iv.nome ?? 'KPI';
      const unidade = iv.unidade ?? '%';
      const { overrideValor, valorEfetivo } = resolveEffectiveValue(real, iv.override_valor);
      const semaforo =
        iv.limite_verde !== null && iv.limite_amarelo !== null
          ? calculateSemaphore(nome, valorEfetivo, iv.limite_verde, iv.limite_amarelo)
          : 'VERDE';

      return {
        id: iv.id,
        indicador_id: iv.indicador_id,
        nome,
        unidade,
        periodo: iv.periodo ?? '',
        real,
        acumulado: iv.acumulado ?? 0,
        override_valor: overrideValor,
        valor_efetivo: valorEfetivo,
        origem: iv.origem ?? 'SISTEMA',
        semaforo,
      };
    }),
    planos_acao: planosRows.map((a) => ({
      id: a.id,
      dono:
        a.dono_id !== null && (a.dono_nome !== null || a.dono_cargo !== null)
          ? {
              id: a.dono_id,
              nome: a.dono_nome,
              cargo: a.dono_cargo,
            }
          : null,
      descricao: a.descricao ?? '',
      prazo: a.prazo ?? '',
      status: a.status ?? '',
      semaforo: a.semaforo ?? '',
      concluido: Boolean(a.concluido),
      comentarios: comentariosPorPlano.get(a.id) ?? [],
    })),
    piaps: piapsRows.map((p) => ({
      id: p.id,
      criado_por_id: p.criado_por ?? 0,
      problema: p.problema,
      impacto: p.impacto,
      acao_imediata: p.acao_imediata,
      top3: Boolean(p.top3),
      go_and_see: Boolean(p.go_and_see),
      suporte_solicitado: Boolean(p.suporte_solicitado),
      status: p.status,
      criado_em: p.criado_em ?? '',
      escalonamentos: escalonamentosPorPiap.get(p.id) ?? [],
    })),
    comentarios: comentariosReuniaoRows.map((c) => ({
      id: c.id,
      autor: c.autor ?? 'N/A',
      texto: c.texto,
      criado_em: c.criado_em ?? '',
    })),
  };
}
