import { useEffect, useState } from 'react';
import { crDigitalApi } from '../api/client';
import type { DashboardResponse } from '../types/cr-digital';
import { QueryMetricsBar, SemaphoreBadge } from './StatusBadges';
import { formatDate, formatOrigin, formatTrend } from '../utils/formatters';

const PLANTAS = Array.from({ length: 12 }, (_, idx) => idx + 1);
const JANELAS = ['5', '10', '15', '30'];

export function DashboardView() {
  const [plantaId, setPlantaId] = useState<number>(1);
  const [dias, setDias] = useState<string>('10');
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    crDigitalApi
      .getDashboard(plantaId, dias)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Erro ao carregar dashboard');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [plantaId, dias]);

  const latest = data?.snapshots[0] ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-4">
          <label className="text-xs font-medium uppercase tracking-wide text-slate-600">
            Unidade
            <select
              value={plantaId}
              onChange={(e) => setPlantaId(Number(e.target.value))}
              className="ml-2 rounded border border-slate-300 bg-white px-2.5 py-1 text-sm font-normal normal-case text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              {PLANTAS.map((id) => (
                <option key={id} value={id}>
                  Planta #{id}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium uppercase tracking-wide text-slate-600">
            Snapshots
            <select
              value={dias}
              onChange={(e) => setDias(e.target.value)}
              className="ml-2 rounded border border-slate-300 bg-white px-2.5 py-1 text-sm font-normal normal-case text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              {JANELAS.map((d) => (
                <option key={d} value={d}>
                  Últimos {d}
                </option>
              ))}
            </select>
          </label>
        </div>

        {data && (
          <QueryMetricsBar
            tempoMs={data.tempo_ms}
            consultasSql={data.consultas_sql}
            label={`${data.planta.nome} (${data.planta.codigo})`}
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
          Carregando indicadores da planta...
        </div>
      )}

      {!loading && latest && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiSummaryCard
              title="OEE"
              value={`${latest.oee.toFixed(2)}%`}
              subtitle={`Período ${formatDate(latest.periodo)} (${formatTrend(latest.tendencia)})`}
            />
            <KpiSummaryCard
              title="Delay"
              value={`${latest.delay.toFixed(2)}%`}
              subtitle="Atrasos operacionais"
            />
            <KpiSummaryCard
              title="Speed Loss"
              value={`${latest.speed_loss.toFixed(2)}%`}
              subtitle="Perda de velocidade"
            />
            <KpiSummaryCard
              title="Waste"
              value={`${latest.waste.toFixed(2)}%`}
              subtitle="Desperdício / refugo"
            />
          </div>

          <div className="rounded-md border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Medições detalhadas ({formatDate(latest.periodo)})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Indicador</th>
                    <th className="px-4 py-2.5 text-right">Real</th>
                    <th className="px-4 py-2.5 text-right">Override</th>
                    <th className="px-4 py-2.5 text-right">Efetivo</th>
                    <th className="px-4 py-2.5 text-right">Acumulado</th>
                    <th className="px-4 py-2.5 text-right">
                      Meta ({latest.kpis[0]?.tipo_periodo ?? 'DIA'})
                    </th>
                    <th className="px-4 py-2.5">Origem</th>
                    <th className="px-4 py-2.5">Semáforo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {latest.kpis.map((kpi) => (
                    <tr key={kpi.medicao_id} className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-medium text-slate-900">{kpi.nome}</td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-700">
                        {kpi.real.toFixed(2)}
                        {kpi.unidade}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-700">
                        {kpi.override_valor !== null ? (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-800">
                            {kpi.override_valor.toFixed(2)}
                            {kpi.unidade}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {kpi.valor_efetivo.toFixed(2)}
                        {kpi.unidade}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-600">
                        {kpi.acumulado.toFixed(2)}
                        {kpi.unidade}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-600">
                        {kpi.meta.toFixed(2)}
                        {kpi.unidade}
                      </td>
                      <td className="px-4 py-2 text-xs text-slate-600">{formatOrigin(kpi.origem)}</td>
                      <td className="px-4 py-2">
                        <SemaphoreBadge value={kpi.semaforo} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-md border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Histórico de snapshots ({data?.snapshots.length ?? 0})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Período</th>
                    <th className="px-4 py-2.5 text-right">OEE</th>
                    <th className="px-4 py-2.5 text-right">Delay</th>
                    <th className="px-4 py-2.5 text-right">Speed Loss</th>
                    <th className="px-4 py-2.5 text-right">Waste</th>
                    <th className="px-4 py-2.5">Tendência</th>
                    <th className="px-4 py-2.5">Recalculado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.snapshots.map((snap) => (
                    <tr key={snap.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-mono text-slate-800">{formatDate(snap.periodo)}</td>
                      <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {snap.oee.toFixed(2)}%
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-700">
                        {snap.delay.toFixed(2)}%
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-700">
                        {snap.speed_loss.toFixed(2)}%
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-700">
                        {snap.waste.toFixed(2)}%
                      </td>
                      <td className="px-4 py-2 text-xs font-medium text-slate-700">
                        {formatTrend(snap.tendencia)}
                      </td>
                      <td className="px-4 py-2 text-xs text-slate-600">
                        {snap.recalculado ? 'Sim' : 'Não'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function KpiSummaryCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: string;
  subtitle: string;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-white px-4 py-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</div>
      <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{subtitle}</div>
    </div>
  );
}
