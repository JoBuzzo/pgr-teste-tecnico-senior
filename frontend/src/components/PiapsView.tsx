import { useEffect, useState } from 'react';
import { crDigitalApi } from '../api/client';
import type { PiapsResponse } from '../types/cr-digital';
import { QueryMetricsBar } from './StatusBadges';
import { formatDateTime, formatStatus } from '../utils/formatters';

export function PiapsView() {
  const [status, setStatus] = useState<string>('');
  const [top3, setTop3] = useState<string>('');
  const [data, setData] = useState<PiapsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    crDigitalApi
      .getPiaps({
        status: status || undefined,
        top3: top3 || undefined,
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Erro ao carregar PIAPS');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, top3]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="">Todos os status</option>
            <option value="ABERTO">Aberto</option>
            <option value="EM_ANALISE">Em análise</option>
            <option value="EM_TRATATIVA">Em tratativa</option>
            <option value="CONCLUIDO">Concluído</option>
          </select>

          <select
            value={top3}
            onChange={(e) => setTop3(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="">Top 3: Todos</option>
            <option value="true">Apenas Top 3</option>
            <option value="false">Não Top 3</option>
          </select>
        </div>

        {data && (
          <QueryMetricsBar
            tempoMs={data.tempo_ms}
            consultasSql={data.consultas_sql}
            label={`${data.total} anomalias`}
          />
        )}
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && (
        <div className="rounded-md border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Carregando PIAPS...
        </div>
      )}

      {!loading && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {data?.itens.map((piap) => (
            <div
              key={piap.id}
              className="flex flex-col justify-between rounded-md border border-slate-200 bg-white p-4"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-500">
                    PIAP #{piap.id} | Planta #{piap.planta_id} | Reunião #{piap.reuniao_id}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {piap.top3 && (
                      <span className="rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-800">
                        TOP 3
                      </span>
                    )}
                    {piap.go_and_see && (
                      <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        GO &amp; SEE
                      </span>
                    )}
                    {piap.suporte_solicitado && (
                      <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-800">
                        SUPORTE
                      </span>
                    )}
                    <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {formatStatus(piap.status)}
                    </span>
                  </div>
                </div>

                <h3 className="mt-2 text-sm font-semibold text-slate-900">{piap.problema}</h3>
                <p className="mt-1 text-xs text-slate-600">
                  <strong>Impacto:</strong> {piap.impacto}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  <strong>Ação imediata:</strong> {piap.acao_imediata}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Autor: {piap.criado_por?.nome ?? 'N/A'} ({piap.criado_por?.cargo ?? '-'}) |{' '}
                  {formatDateTime(piap.criado_em)}
                </p>
              </div>

              <div className="mt-3 space-y-2 border-t border-slate-100 pt-2.5 text-xs">
                {piap.escalonamentos.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-slate-500">Escalonamentos:</span>
                    {piap.escalonamentos.map((e) => (
                      <span
                        key={e.id}
                        className="inline-block whitespace-nowrap rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-slate-800"
                      >
                        {e.nivel_origem} -&gt; {e.nivel_destino}
                      </span>
                    ))}
                  </div>
                )}

                {piap.comentarios.length > 0 && (
                  <div className="text-slate-600">
                    <strong>{piap.comentarios[0]?.autor}:</strong> {piap.comentarios[0]?.texto}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
