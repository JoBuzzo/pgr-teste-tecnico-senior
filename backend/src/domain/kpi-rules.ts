export type Semaforo = 'VERDE' | 'AMARELO' | 'VERMELHO';
export type NivelHierarquico = 'N1' | 'N2' | 'N3' | 'N4' | 'N5';
export type Turno = 'A' | 'B' | 'C';

export function parseNumericString(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const normalized = trimmed.replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function resolveEffectiveValue(
  real: number,
  overrideRaw: string | null | undefined,
): { overrideValor: number | null; valorEfetivo: number } {
  const overrideValor = parseNumericString(overrideRaw);
  return {
    overrideValor,
    valorEfetivo: overrideValor !== null ? overrideValor : real,
  };
}

export function calculateSemaphore(
  nomeIndicador: string,
  valorEfetivo: number,
  limiteVerde: number,
  limiteAmarelo: number,
): Semaforo {
  const isHigherBetter = nomeIndicador.trim().toUpperCase() === 'OEE';

  if (isHigherBetter) {
    if (valorEfetivo >= limiteVerde) return 'VERDE';
    if (valorEfetivo >= limiteAmarelo) return 'AMARELO';
    return 'VERMELHO';
  }

  if (valorEfetivo <= limiteVerde) return 'VERDE';
  if (valorEfetivo <= limiteAmarelo) return 'AMARELO';
  return 'VERMELHO';
}

export function extractTrend(
  kpiJson: unknown,
  currentOee: number,
  previousOee: number | null,
): string {
  if (kpiJson && typeof kpiJson === 'object' && !Array.isArray(kpiJson)) {
    const obj = kpiJson as Record<string, unknown>;
    const raw = typeof obj.tendencia === 'string' ? obj.tendencia : obj.trend;
    if (typeof raw === 'string' && raw.trim().length > 0) {
      return raw.trim();
    }
  }

  if (previousOee !== null) {
    if (currentOee > previousOee + 0.5) return 'MELHORA';
    if (currentOee < previousOee - 0.5) return 'QUEDA';
  }

  return 'ESTAVEL';
}

export function normalizeTurno(turno?: string): Turno | undefined {
  if (!turno || !turno.trim()) return undefined;
  const upper = turno.trim().toUpperCase();
  if (upper === 'A' || upper === 'MANHA') return 'A';
  if (upper === 'B' || upper === 'TARDE') return 'B';
  if (upper === 'C' || upper === 'NOITE') return 'C';
  return undefined;
}

export function parseBooleanQueryParam(value?: string): boolean | undefined {
  if (!value || !value.trim()) return undefined;
  const lower = value.trim().toLowerCase();
  if (lower === 'true' || lower === '1' || lower === 'sim') return true;
  if (lower === 'false' || lower === '0' || lower === 'nao') return false;
  return undefined;
}

export function formatPlantDisplayName(nome: string | null, codigo: string | null, plantaId: number): string {
  if (!nome && !codigo) {
    return `Unidade #${plantaId}`;
  }
  return `${nome ?? 'Planta'} (${codigo ?? 'N/A'})`;
}
