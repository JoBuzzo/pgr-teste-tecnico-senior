import type { Semaforo } from '../types/cr-digital';
import { formatSemaphore } from '../utils/formatters';

const SEMAPHORE_STYLES: Record<Semaforo, string> = {
  VERDE: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  AMARELO: 'bg-amber-50 text-amber-800 border-amber-300',
  VERMELHO: 'bg-red-50 text-red-800 border-red-300',
};

export function SemaphoreBadge({ value }: { value: string }) {
  const normalized = value.toUpperCase() as Semaforo;
  const style = SEMAPHORE_STYLES[normalized] ?? 'bg-slate-100 text-slate-700 border-slate-300';
  return (
    <span className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${style}`}>
      {formatSemaphore(value)}
    </span>
  );
}

export function QueryMetricsBar({
  tempoMs,
  consultasSql,
  label,
}: {
  tempoMs: number;
  consultasSql: number;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
      {label && <span className="font-medium text-slate-700">{label}</span>}
      <span className="font-mono tabular-nums">
        {tempoMs} ms / {consultasSql} {consultasSql === 1 ? 'query' : 'queries'}
      </span>
    </div>
  );
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}
