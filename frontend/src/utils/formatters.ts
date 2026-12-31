const STATUS_LABELS: Record<string, string> = {
  ABERTO: 'Aberto',
  ABERTA: 'Aberta',
  EM_ANALISE: 'Em análise',
  EM_TRATATIVA: 'Em tratativa',
  EM_ANDAMENTO: 'Em andamento',
  NAO_INICIADO: 'Não iniciado',
  CONCLUIDO: 'Concluído',
  CONCLUIDA: 'Concluída',
  FECHADO: 'Fechado',
  RESOLVIDO: 'Resolvido',
  CANCELADO: 'Cancelado',
  ESCALONADO: 'Escalonado',
};

const SEMAPHORE_LABELS: Record<string, string> = {
  VERDE: 'Verde',
  AMARELO: 'Amarelo',
  VERMELHO: 'Vermelho',
  NO_PRAZO: 'No prazo',
  EM_ATENCAO: 'Em atenção',
  EM_ATRASO: 'Em atraso',
};

const TREND_LABELS: Record<string, string> = {
  MELHORA: 'Melhora',
  QUEDA: 'Queda',
  ESTAVEL: 'Estável',
};

const ORIGIN_LABELS: Record<string, string> = {
  TELEMETRIA: 'Telemetria',
  SISTEMA: 'Sistema',
  MANUAL: 'Manual',
  CONTINGENCIA: 'Contingência',
  REPROCESSADO: 'Reprocessado',
};

function formatEnumFallback(raw: string): string {
  const cleaned = raw.trim().replace(/_/g, ' ').toLowerCase();
  if (!cleaned) return '-';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function lookupLabel(map: Record<string, string>, value: string | null | undefined): string {
  if (!value || !value.trim()) return '-';
  const key = value.trim().toUpperCase();
  return map[key] ?? formatEnumFallback(value);
}

export function formatStatus(value: string | null | undefined): string {
  return lookupLabel(STATUS_LABELS, value);
}

export function formatSemaphore(value: string | null | undefined): string {
  return lookupLabel(SEMAPHORE_LABELS, value);
}

export function formatTrend(value: string | null | undefined): string {
  return lookupLabel(TREND_LABELS, value);
}

export function formatOrigin(value: string | null | undefined): string {
  return lookupLabel(ORIGIN_LABELS, value);
}

export function formatDate(value: string | null | undefined): string {
  if (!value || !value.trim()) return '-';
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return value;
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value || !value.trim()) return '-';
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!match) return formatDate(value);
  const [, year, month, day, hour, minute] = match;
  return `${day}/${month}/${year} ${hour}:${minute}`;
}
