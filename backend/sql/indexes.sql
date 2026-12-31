-- Índices de otimização para o módulo CR Digital
-- Foco: eliminar Sequential Scans em tabelas de alto volume (12k–120k linhas)
-- Nota: reuniao_usuario(reuniao_id, pessoa_id) e reuniao_pilar(reuniao_id, pilar_id)
-- já possuem PK composta iniciando por reuniao_id, não exigindo índice adicional.

-- 1. GET /api/reunioes (filtros por planta/nivel + ordenação por id)
CREATE INDEX IF NOT EXISTS idx_reuniao_planta_nivel_id
  ON reuniao (planta_id, nivel, id);

CREATE INDEX IF NOT EXISTS idx_reuniao_nivel_id
  ON reuniao (nivel, id);

-- 2. GET /api/dashboard/:plantaId (snapshots mais recentes, medições e metas em lote)
CREATE INDEX IF NOT EXISTS idx_dashboard_snapshot_planta_periodo
  ON dashboard_snapshot (planta_id, periodo DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_indicador_valor_planta_periodo
  ON indicador_valor (planta_id, periodo, indicador_id);

CREATE INDEX IF NOT EXISTS idx_meta_indicador_planta_periodo_ind
  ON meta_indicador (planta_id, periodo, indicador_id);

-- 3. GET /api/reunioes/:id/resumo e agregações por reunião
CREATE INDEX IF NOT EXISTS idx_indicador_valor_reuniao_id
  ON indicador_valor (reuniao_id);

CREATE INDEX IF NOT EXISTS idx_plano_acao_reuniao_id
  ON plano_acao (reuniao_id);

CREATE INDEX IF NOT EXISTS idx_piap_reuniao_id
  ON piap (reuniao_id);

-- 4. GET /api/piaps e GET /api/escalonamentos
CREATE INDEX IF NOT EXISTS idx_piap_upper_status_id
  ON piap (UPPER(status), id);

CREATE INDEX IF NOT EXISTS idx_escalonamento_piap_id_id
  ON escalonamento (piap_id, id);

CREATE INDEX IF NOT EXISTS idx_escalonamento_origem_destino_id
  ON escalonamento (nivel_origem, nivel_destino, id);

-- 5. Comentários polimórficos (PIAP, PLANO, REUNIAO) ordenados por data
CREATE INDEX IF NOT EXISTS idx_comentario_entidade_criado
  ON comentario (entidade_tipo, entidade_id, criado_em DESC);
