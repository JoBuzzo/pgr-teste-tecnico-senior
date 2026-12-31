import { useEffect, useState } from 'react';
import { crDigitalApi } from '../api/client';
import type { EscalonamentosResponse } from '../types/cr-digital';
import { QueryMetricsBar } from './StatusBadges';
import { formatDateTime, formatStatus } from '../utils/formatters';

const NIVEIS = ['', 'N1', 'N2', 'N3', 'N4', 'N5'];

export function EscalonamentosView() {
  const [nivelOrigem, setNivelOrigem] = useState<string>('');
  const [nivelDestino, setNivelDestino] = useState<string>('');
  const [data, setData] = useState<EscalonamentosResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    crDigitalApi
      .getEscalonamentos({
        nivelOrigem: nivelOrigem || undefined,
        nivelDestino: nivelDestino || undefined,
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active)
          setError(err instanceof Error ? err.message : 'Erro ao carregar escalonamentos');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [nivelOrigem, nivelDestino]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={nivelOrigem}
            onChange={(e) => setNivelOrigem(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            {NIVEIS.map((n) => (
              <option key={n || 'orig-all'} value={n}>
                {n ? `Origem: ${n}` : 'Origem: Todos'}
              </option>
            ))}
          </select>

          <select
            value={nivelDestino}
            onChange={(e) => setNivelDestino(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            {NIVEIS.map((n) => (
              <option key={n || 'dest-all'} value={n}>
                {n ? `Destino: ${n}` : 'Destino: Todos'}
              </option>
            ))}
          </select>
        </div>

        {data && (
          <QueryMetricsBar
            tempoMs={data.tempo_ms}
            consultasSql={data.consultas_sql}
            label={`${data.total} escalonamentos`}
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
              <th className="px-4 py-2.5">PIAP</th>
              <th className="px-4 py-2.5">Transição</th>
              <th className="px-4 py-2.5">Anterior</th>
              <th className="px-4 py-2.5">Motivo</th>
              <th className="px-4 py-2.5">Status PIAP</th>
              <th className="px-4 py-2.5">Criado em</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Carregando trilha de escalonamentos...
                </td>
              </tr>
            )}
            {!loading &&
              data?.itens.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-slate-700">
                    #{item.id}
                  </td>
                  <td className="px-4 py-2">
                    <div className="font-mono text-xs font-semibold text-blue-700">
                      PIAP #{item.piap_id}
                    </div>
                    <div className="max-w-xs truncate text-xs text-slate-500">
                      {item.piap_resumo?.problema ?? '-'}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2">
                    <span className="inline-block whitespace-nowrap rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                      {item.nivel_origem} -&gt; {item.nivel_destino}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-slate-600">
                    {item.escalonamento_anterior
                      ? `#${item.escalonamento_anterior.id} (${item.escalonamento_anterior.nivel_origem} -> ${item.escalonamento_anterior.nivel_destino})`
                      : 'Origem'}
                  </td>
                  <td className="max-w-sm px-4 py-2 text-xs text-slate-700">{item.motivo}</td>
                  <td className="whitespace-nowrap px-4 py-2 text-xs font-medium text-slate-700">
                    {formatStatus(item.piap_resumo?.status)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-slate-500">
                    {formatDateTime(item.criado_em)}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
