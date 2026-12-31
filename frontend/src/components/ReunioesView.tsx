import { useEffect, useState } from 'react';
import { crDigitalApi } from '../api/client';
import type { ReuniaoResumoResponse, ReunioesResponse } from '../types/cr-digital';
import { formatDuration, QueryMetricsBar, SemaphoreBadge } from './StatusBadges';
import { formatDate, formatDateTime, formatStatus } from '../utils/formatters';

const NIVEIS = ['', 'N1', 'N2', 'N3', 'N4', 'N5'];
const TURNOS = [
  { value: '', label: 'Todos os turnos' },
  { value: 'A', label: 'Turno A (Manhã)' },
  { value: 'B', label: 'Turno B (Tarde)' },
  { value: 'C', label: 'Turno C (Noite)' },
];

export function ReunioesView() {
  const [plantaId, setPlantaId] = useState<string>('');
  const [nivel, setNivel] = useState<string>('');
  const [turno, setTurno] = useState<string>('');
  const [data, setData] = useState<ReunioesResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [resumo, setResumo] = useState<ReuniaoResumoResponse | null>(null);
  const [resumoLoading, setResumoLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    crDigitalApi
      .getReunioes({
        plantaId: plantaId || undefined,
        nivel: nivel || undefined,
        turno: turno || undefined,
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Erro ao listar reuniões');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [plantaId, nivel, turno]);

  useEffect(() => {
    if (selectedId === null) {
      setResumo(null);
      return;
    }
    let active = true;
    setResumoLoading(true);
    crDigitalApi
      .getReuniaoResumo(selectedId)
      .then((res) => {
        if (active) setResumo(res);
      })
      .finally(() => {
        if (active) setResumoLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={plantaId}
            onChange={(e) => setPlantaId(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="">Todas as plantas</option>
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((id) => (
              <option key={id} value={String(id)}>
                Planta #{id}
              </option>
            ))}
          </select>

          <select
            value={nivel}
            onChange={(e) => setNivel(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            {NIVEIS.map((n) => (
              <option key={n || 'all'} value={n}>
                {n ? `Nível ${n}` : 'Todos os níveis'}
              </option>
            ))}
          </select>

          <select
            value={turno}
            onChange={(e) => setTurno(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            {TURNOS.map((t) => (
              <option key={t.value || 'all'} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {data && (
          <QueryMetricsBar
            tempoMs={data.tempo_ms}
            consultasSql={data.consultas_sql}
            label={`${data.total} registros`}
          />
        )}
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2.5">ID</th>
              <th className="px-4 py-2.5">Unidade</th>
              <th className="px-4 py-2.5">Nível</th>
              <th className="px-4 py-2.5">Data</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Timer</th>
              <th className="px-4 py-2.5 text-right">Presença</th>
              <th className="px-4 py-2.5 text-right">PIAPS</th>
              <th className="px-4 py-2.5 text-right">Planos abertos</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-slate-500">
                  Carregando reuniões...
                </td>
              </tr>
            )}
            {!loading &&
              data?.itens.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono text-slate-700">#{r.id}</td>
                  <td className="px-4 py-2 font-medium text-slate-900">{r.planta_nome}</td>
                  <td className="px-4 py-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                      {r.nivel}
                    </span>
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-slate-600">{formatDate(r.data_reuniao)}</td>
                  <td className="px-4 py-2 text-xs text-slate-700">{formatStatus(r.status)}</td>
                  <td className="px-4 py-2 font-mono text-xs text-slate-600">
                    {formatDuration(r.campo_timer_segundos)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-xs tabular-nums text-slate-700">
                    {r.total_presentes}/{r.total_participantes}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-xs tabular-nums text-slate-700">
                    {r.total_piaps}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-xs tabular-nums text-slate-700">
                    {r.total_planos_abertos}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedId(r.id)}
                      className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-600 hover:text-blue-700"
                    >
                      Detalhes
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {selectedId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-md border border-slate-200 bg-white p-5 shadow-lg">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Resumo da Reunião #{selectedId}
                </h3>
                {resumo && (
                  <div className="mt-1">
                    <QueryMetricsBar
                      tempoMs={resumo.tempo_ms}
                      consultasSql={resumo.consultas_sql}
                      label={`${resumo.reuniao.planta?.nome ?? ''} | ${resumo.reuniao.nivel} | ${formatDate(resumo.reuniao.data_reuniao)}`}
                    />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                Fechar
              </button>
            </div>

            {resumoLoading && (
              <div className="py-10 text-center text-sm text-slate-500">
                Carregando síntese completa...
              </div>
            )}

            {!resumoLoading && resumo && (
              <div className="mt-4 space-y-5 text-sm">
                <p className="rounded border border-slate-200 bg-slate-50 p-3 text-slate-700">
                  {resumo.reuniao.resumo_texto}
                </p>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-md border border-slate-200 p-3.5">
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Participantes ({resumo.participantes.length})
                    </h4>
                    <ul className="space-y-1.5 text-xs">
                      {resumo.participantes.map((p) => (
                        <li key={p.pessoa_id} className="flex items-center justify-between gap-2">
                          <span className="text-slate-800">
                            <strong>{p.nome}</strong> ({p.papel})
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${
                              p.presente
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-slate-200 bg-slate-100 text-slate-600'
                            }`}
                          >
                            {p.presente ? 'Presente' : 'Ausente'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-md border border-slate-200 p-3.5">
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Pilares ({formatDuration(resumo.tempo_total_pilares_segundos)})
                    </h4>
                    <ul className="space-y-1.5 text-xs">
                      {resumo.pilares.map((pl) => (
                        <li key={pl.pilar_id} className="flex items-center justify-between">
                          <span className="text-slate-800">
                            {pl.ordem}. <strong>{pl.descricao}</strong>
                          </span>
                          <span className="font-mono text-slate-600">
                            {formatDuration(pl.timer_segundos)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Indicadores apurados ({resumo.indicadores.length})
                  </h4>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {resumo.indicadores.map((ind) => (
                      <div
                        key={ind.id}
                        className="flex items-center justify-between rounded border border-slate-200 px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">{ind.nome}</div>
                          <div className="font-mono text-slate-600">
                            Efetivo: {ind.valor_efetivo.toFixed(2)}
                            {ind.unidade} | Acum: {ind.acumulado.toFixed(2)}
                            {ind.unidade}
                          </div>
                        </div>
                        <SemaphoreBadge value={ind.semaforo} />
                      </div>
                    ))}
                  </div>
                </div>

                {resumo.planos_acao.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Planos de ação ({resumo.planos_acao.length})
                    </h4>
                    <div className="space-y-2">
                      {resumo.planos_acao.map((pa) => (
                        <div key={pa.id} className="rounded border border-slate-200 p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">{pa.descricao}</span>
                            <SemaphoreBadge value={pa.semaforo} />
                          </div>
                          <div className="mt-1 text-slate-500">
                            Dono: {pa.dono?.nome ?? 'N/A'} | Prazo: {formatDate(pa.prazo)} | Status: {formatStatus(pa.status)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {resumo.comentarios.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Comentários ({resumo.comentarios.length})
                    </h4>
                    <ul className="space-y-2 text-xs">
                      {resumo.comentarios.map((c) => (
                        <li key={c.id} className="rounded border border-slate-200 bg-slate-50 p-2.5">
                          <div className="flex items-center justify-between text-slate-800">
                            <strong>{c.autor}</strong>
                            <span className="font-mono text-[11px] text-slate-500">
                              {formatDateTime(c.criado_em)}
                            </span>
                          </div>
                          <div className="mt-1 text-slate-600">{c.texto}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
