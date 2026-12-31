import { TrackedQueryExecutor, type QueryExecutor } from '../infra/db.js';
import {
  findEscalonamentosByPiapIdsBatch,
  findRecentComentariosByPiapIdsBatch,
  listPiaps,
} from '../repositories/piaps.repository.js';
import type { PiapsQuery } from '../schemas/query.schemas.js';

export async function getPiapsList(db: QueryExecutor, filters: PiapsQuery) {
  const tracked = new TrackedQueryExecutor(db);
  const piapsRows = await listPiaps(tracked, filters);
  const piapIds = piapsRows.map((p) => p.id);

  const [escalonamentosRows, comentariosRows] = await Promise.all([
    findEscalonamentosByPiapIdsBatch(tracked, piapIds),
    findRecentComentariosByPiapIdsBatch(tracked, piapIds, 5),
  ]);

  const escPorPiap = new Map<
    number,
    Array<{
      id: number;
      nivel_origem: string;
      nivel_destino: string;
      campo_escalonado_id: number | null;
      motivo: string;
      criado_em: string;
    }>
  >();
  for (const e of escalonamentosRows) {
    const list = escPorPiap.get(e.piap_id) ?? [];
    list.push({
      id: e.id,
      nivel_origem: e.nivel_origem ?? 'N1',
      nivel_destino: e.nivel_destino ?? 'N2',
      campo_escalonado_id: e.campo_escalonado_id,
      motivo: e.motivo ?? '',
      criado_em: e.criado_em ?? '',
    });
    escPorPiap.set(e.piap_id, list);
  }

  const comPorPiap = new Map<
    number,
    Array<{
      id: number;
      autor: string;
      texto: string | null;
      criado_em: string;
    }>
  >();
  for (const c of comentariosRows) {
    const list = comPorPiap.get(c.entidade_id) ?? [];
    list.push({
      id: c.id,
      autor: c.autor ?? 'N/A',
      texto: c.texto,
      criado_em: c.criado_em ?? '',
    });
    comPorPiap.set(c.entidade_id, list);
  }

  const itens = piapsRows.map((p) => ({
    id: p.id,
    planta_id: p.planta_id,
    reuniao_id: p.reuniao_id,
    criado_por:
      p.criado_por !== null && (p.autor_nome !== null || p.autor_cargo !== null)
        ? {
            id: p.criado_por,
            nome: p.autor_nome,
            cargo: p.autor_cargo,
          }
        : null,
    problema: p.problema ?? '',
    impacto: p.impacto ?? '',
    acao_imediata: p.acao_imediata ?? '',
    top3: Boolean(p.top3),
    go_and_see: Boolean(p.go_and_see),
    suporte_solicitado: Boolean(p.suporte_solicitado),
    status: p.status ?? '',
    criado_em: p.criado_em ?? '',
    escalonamentos: escPorPiap.get(p.id) ?? [],
    comentarios: comPorPiap.get(p.id) ?? [],
  }));

  return {
    total: itens.length,
    tempo_ms: tracked.elapsedMs,
    consultas_sql: tracked.sqlCount,
    itens,
  };
}
