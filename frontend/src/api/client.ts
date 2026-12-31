import type {
  DashboardResponse,
  EscalonamentosResponse,
  HealthResponse,
  PiapsResponse,
  ReuniaoResumoResponse,
  ReunioesResponse,
} from '../types/cr-digital';

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:3000';

async function fetchJson<T>(path: string, params?: Record<string, string | undefined>): Promise<T> {
  const url = new URL(path, API_BASE_URL);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, value);
      }
    }
  }

  const response = await fetch(url.toString());
  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as { erro?: string } | null;
    throw new Error(errorBody?.erro ?? `Erro HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

export const crDigitalApi = {
  getHealth: () => fetchJson<HealthResponse>('/health'),
  getReunioes: (filters: { plantaId?: string; nivel?: string; turno?: string }) =>
    fetchJson<ReunioesResponse>('/api/reunioes', filters),
  getReuniaoResumo: (id: number) => fetchJson<ReuniaoResumoResponse>(`/api/reunioes/${id}/resumo`),
  getDashboard: (plantaId: number, dias?: string) =>
    fetchJson<DashboardResponse>(`/api/dashboard/${plantaId}`, { dias }),
  getPiaps: (filters: { status?: string; top3?: string }) =>
    fetchJson<PiapsResponse>('/api/piaps', filters),
  getEscalonamentos: (filters: { nivelOrigem?: string; nivelDestino?: string }) =>
    fetchJson<EscalonamentosResponse>('/api/escalonamentos', filters),
};
