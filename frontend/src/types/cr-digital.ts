export type Semaforo = 'VERDE' | 'AMARELO' | 'VERMELHO';

export interface HealthResponse {
  status: 'ok' | 'erro';
  servico: string;
  banco: string;
  detalhe?: string;
}

export interface ReuniaoItem {
  id: number;
  planta_id: number;
  planta_nome: string;
  nivel: string;
  data_reuniao: string;
  dia_semana: string;
  inicio: string;
  fim: string;
  status: string;
  campo_timer_segundos: number;
  resumo_texto: string;
  total_participantes: number;
  total_presentes: number;
  total_piaps: number;
  total_planos_abertos: number;
}

export interface ReunioesResponse {
  total: number;
  tempo_ms: number;
  consultas_sql: number;
  itens: ReuniaoItem[];
}

export interface DashboardKpi {
  medicao_id: number;
  indicador_id: number;
  nome: string;
  unidade: string;
  real: number;
  acumulado: number;
  override_valor: number | null;
  valor_efetivo: number;
  meta: number;
  tipo_periodo: string;
  origem: string;
  semaforo: Semaforo;
}

export interface DashboardSnapshot {
  id: number;
  planta_id: number;
  periodo: string;
  delay: number;
  speed_loss: number;
  waste: number;
  oee: number;
  tendencia: string;
  recalculado: boolean;
  kpis: DashboardKpi[];
}

export interface DashboardResponse {
  planta: {
    id: number;
    nome: string;
    codigo: string;
  };
  tempo_ms: number;
  consultas_sql: number;
  snapshots: DashboardSnapshot[];
}

export interface PiapItem {
  id: number;
  planta_id: number;
  reuniao_id: number;
  criado_por: {
    id: number;
    nome: string | null;
    cargo: string | null;
  } | null;
  problema: string;
  impacto: string;
  acao_imediata: string;
  top3: boolean;
  go_and_see: boolean;
  suporte_solicitado: boolean;
  status: string;
  criado_em: string;
  escalonamentos: Array<{
    id: number;
    nivel_origem: string;
    nivel_destino: string;
    campo_escalonado_id: number | null;
    motivo: string;
    criado_em: string;
  }>;
  comentarios: Array<{
    id: number;
    autor: string;
    texto: string | null;
    criado_em: string;
  }>;
}

export interface PiapsResponse {
  total: number;
  tempo_ms: number;
  consultas_sql: number;
  itens: PiapItem[];
}

export interface EscalonamentoItem {
  id: number;
  piap_id: number;
  nivel_origem: string;
  nivel_destino: string;
  campo_escalonado_id: number | null;
  escalonamento_anterior: {
    id: number;
    nivel_origem: string | null;
    nivel_destino: string | null;
  } | null;
  motivo: string;
  criado_em: string;
  piap_resumo: {
    problema: string | null;
    status: string | null;
    planta_id: number;
  } | null;
}

export interface EscalonamentosResponse {
  total: number;
  tempo_ms: number;
  consultas_sql: number;
  itens: EscalonamentoItem[];
}

export interface ReuniaoResumoResponse {
  tempo_ms: number;
  consultas_sql: number;
  reuniao: {
    id: number;
    planta_id: number;
    planta: { nome: string | null; codigo: string | null } | null;
    nivel: string;
    data_reuniao: string;
    dia_semana: string;
    inicio: string;
    fim: string;
    status: string;
    campo_timer_segundos: number;
    resumo_texto: string;
  };
  tempo_total_pilares_segundos: number;
  participantes: Array<{
    pessoa_id: number;
    nome: string;
    email: string | null;
    cargo: string | null;
    presente: boolean;
    papel: string;
  }>;
  pilares: Array<{
    pilar_id: number;
    descricao: string;
    ordem: number;
    timer_segundos: number;
    observacao: string;
  }>;
  indicadores: Array<{
    id: number;
    indicador_id: number;
    nome: string;
    unidade: string;
    periodo: string;
    real: number;
    acumulado: number;
    override_valor: number | null;
    valor_efetivo: number;
    origem: string;
    semaforo: Semaforo;
  }>;
  planos_acao: Array<{
    id: number;
    dono: { id: number; nome: string | null; cargo: string | null } | null;
    descricao: string;
    prazo: string;
    status: string;
    semaforo: string;
    concluido: boolean;
    comentarios: Array<{ texto: string | null; criado_em: string }>;
  }>;
  piaps: Array<{
    id: number;
    criado_por_id: number;
    problema: string | null;
    impacto: string | null;
    acao_imediata: string | null;
    top3: boolean;
    go_and_see: boolean;
    suporte_solicitado: boolean;
    status: string | null;
    criado_em: string;
    escalonamentos: Array<{
      id: number;
      nivel_origem: string;
      nivel_destino: string;
      campo_escalonado_id: number | null;
      motivo: string;
    }>;
  }>;
  comentarios: Array<{
    id: number;
    autor: string;
    texto: string | null;
    criado_em: string;
  }>;
}
