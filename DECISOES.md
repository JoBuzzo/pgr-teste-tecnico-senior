# Decisões Técnicas — Modernização do CR Digital

Este documento registra as escolhas arquiteturais, estratégias de otimização, correções identificadas no legado e trade-offs avaliados durante a construção da nova solução em `backend/`.

---

## 1. Diagnóstico do Sistema Legado (`legado/`)

A análise do código de referência em `.NET 8` (`legado/`) e do esquema relacional (`sql/schema.sql`) sobre a massa de dados de **424.425 registros** revelou cinco gargalos principais:

1. **Connection pooling desativado (`Pooling=false`):** cada consulta SQL abre e fecha uma nova conexão TCP/PostgreSQL. Em uma única chamada ao dashboard, o legado chega a abrir **96 conexões sequenciais**.
2. **Consultas N+1 em cascata:** todos os endpoints de listagem e consolidação executam queries dentro de loops para buscar `planta`, `pessoa`, `pilar`, `indicador`, `meta_indicador`, `escalonamento` e `comentario` registro por registro.
3. **Ausência de índices em FKs e colunas de filtro:** `sql/schema.sql` define apenas chaves primárias e `UNIQUE(planta.codigo)`, forçando *Sequential Scans* em tabelas de 64k a 120k linhas (`reuniao_pilar`, `reuniao_usuario`, `indicador_valor`, `meta_indicador`, `comentario`).
4. **Queries de efeito colateral descartadas e estado global mutável:** o legado executa consultas extras apenas para alimentar dicionários estáticos globais protegidos por `lock` (que não compõem a resposta HTTP) e utiliza concatenação de strings SQL.
5. **Bug de regra de negócio identificado no legado:** em `legado/GerenciadorCrDigital.cs` (endpoint `GET /api/reunioes/:id/resumo`), o cálculo de semáforo do `OEE` verifica `if (valorEfetivo < limiteAmarelo) { if (valorEfetivo >= limiteVerde) ... }`. Como `limite_verde (85) > limite_amarelo (75)` para `OEE`, a faixa intermediária (`75 <= OEE < 85`) é classificada incorretamente como `VERDE` em vez de `AMARELO`, divergindo do próprio `MotorIndicadoresLegado.cs` usado no dashboard. Na nova solução, a regra de semáforo é centralizada em uma única função pura de domínio, corrigindo essa inconsistência.

### Baseline Medido do Legado (média de 3 execuções)

| Endpoint | Status | Latência Média | Min / Max | Queries SQL |
|---|---:|---:|---:|---:|
| `GET /health` | 200 | 42 ms | 11 / 101 ms | 1 |
| `GET /api/reunioes` | 200 | 586 ms | 562 / 633 ms | 61 |
| `GET /api/reunioes?plantaId=1&nivel=N1` | 200 | 590 ms | 498 / 692 ms | 61 |
| `GET /api/dashboard/1` | 200 | 903 ms | 855 / 972 ms | 96 |
| `GET /api/piaps` | 200 | 467 ms | 453 / 488 ms | 45 |
| `GET /api/escalonamentos` | 200 | 177 ms | 176 / 180 ms | 20 |
| `GET /api/reunioes/1/resumo` | 200 | 252 ms | 246 / 258 ms | 28 |
| `GET /api/reunioes/9999999/resumo` | 404 | 14 ms | 11 / 17 ms | 1 |

---

## 2. Escolhas de Stack e Arquitetura (`backend/`)

### 2.1 Node.js 20+ com TypeScript (`strict: true`)
- **Motivação:** permitida explicitamente pelo desafio, oferece excelente desempenho para workloads intensivos em I/O (consultas paralelas ao PostgreSQL via `Promise.all`), tipagem estática rigorosa e ciclo rápido de desenvolvimento e testes.
- **Organização:** a nova solução vive em `backend/`, mantendo `legado/` intacto como referência funcional e para comparação direta de contratos e performance.

### 2.2 Fastify como Framework HTTP
- **Por que Fastify (vs. Express / NestJS):**
  - Menor overhead por requisição e serialização JSON otimizada.
  - Arquitetura modular baseada em plugins, sem o peso estrutural de um framework opinativo como NestJS para um serviço focado em leitura e agregação de alta performance.
  - Logging estruturado nativo com Pino.
  - Suporte nativo a `app.inject()` para testes de integração rápidos e isolados, sem necessidade de subir portas TCP.

### 2.3 `pg` (`node-postgres`) com Connection Pool (sem ORM)
- **Por que SQL parametrizado direto (vs. Prisma / TypeORM):**
  - O foco central do desafio é eliminar gargalos de consulta e agregação no PostgreSQL. SQL explícito com `JOIN`, agregações condicionais (`COUNT(*) FILTER`), consultas em lote (`= ANY($1)`) e `EXPLAIN ANALYZE` garante controle total sobre o plano de execução, sem queries ocultas nem overhead de hidratação de entidades de ORM.
  - Todas as consultas usam parâmetros posicionais (`$1`, `$2`, ...), eliminando o risco de SQL Injection presente na concatenação do legado.
  - Parsers explícitos para `DATE`, `TIMESTAMP` e `INT8` evitam deslocamentos de fuso horário na serialização das datas.
  - **Trade-off:** maior verbosidade no mapeamento de tipos das linhas retornadas, mitigada com interfaces TypeScript explícitas nos repositórios.

### 2.4 Zod + Vitest
- **Zod:** validação declarativa de variáveis de ambiente (`src/config/env.ts`) e parâmetros de rota/query com mensagens claras de erro `400`.
- **Vitest:** execução rápida nativa em TypeScript/ESM para testes unitários das regras de domínio e testes de integração das rotas.

### 2.5 Higiene do Repositório
- Os CSVs sintéticos em `sql/dados/*.csv` (~33 MB) são ignorados no `.gitignore`, pois são gerados de forma 100% determinística por `scripts/gerar-dados.js` (e recriados automaticamente por `scripts/carga.sh` e `scripts/carga.ps1`). Apenas `sql/schema.sql` permanece versionado.

---

## 3. Estratégia de Otimização de Banco e Queries

### 3.1 Índices Cirúrgicos no PostgreSQL (`backend/sql/indexes.sql`)

O `sql/schema.sql` original não define índices para chaves estrangeiras nem para colunas de filtro/ordenação. Foram criados **12 índices direcionados** (aplicáveis de forma idempotente via `npm run db:indexes`, seguido de `ANALYZE`), evitando redundâncias:

- **Sem índices redundantes em PKs compostas:** `reuniao_usuario (reuniao_id, pessoa_id)` e `reuniao_pilar (reuniao_id, pilar_id)` já possuem chave primária composta iniciando por `reuniao_id`, atendendo buscas por reunião via `Index Scan` sem custo extra de escrita/armazenamento.
- **Índices compostos alinhados à ordenação (`ORDER BY`):** índices como `(planta_id, periodo DESC, id DESC)` em `dashboard_snapshot` e `(entidade_tipo, entidade_id, criado_em DESC)` em `comentario` eliminam também a etapa de `Sort` em memória.
- **Índice funcional para filtro case-insensitive:** `idx_piap_upper_status_id ON piap (UPPER(status), id)` atende o filtro `UPPER(status) = $1` sem invalidar o índice.

#### Validação via `EXPLAIN (ANALYZE, BUFFERS)` (Antes × Depois)

| Consulta Crítica | Antes (Plano / Tempo / Buffers) | Depois (Plano / Tempo / Buffers) | Ganho |
|---|---|---|---:|
| `dashboard_snapshot` (`planta_id = 1 ORDER BY periodo DESC, id DESC LIMIT 10`) | `Seq Scan + Sort` · 24,94 ms · 315 bufs | `Index Scan` (sem Sort) · **0,40 ms** · 12 bufs | **62×** |
| `indicador_valor` (`planta_id = 1 AND periodo = '2026-11-30'`) | `Seq Scan` · 86,27 ms · 1.448 bufs | `Bitmap Index Scan` · **0,40 ms** · 28 bufs | **217×** |
| `meta_indicador` (`planta_id = 1 AND indicador_id = 1 AND periodo = ...`) | `Seq Scan` · 2,08 ms · 33 bufs | `Index Scan` · **0,13 ms** · 3 bufs | **16×** |
| `comentario` (`entidade_tipo = 'PIAP' AND entidade_id = 1 ORDER BY criado_em DESC LIMIT 5`) | `Seq Scan + Sort` · 32,06 ms · 547 bufs | `Index Scan` (sem Sort) · **0,15 ms** · 7 bufs | **210×** |
| `escalonamento` (`piap_id = 1 ORDER BY id ASC`) | `Seq Scan + Sort` · 15,17 ms · 247 bufs | `Index Scan` (sem Sort) · **0,12 ms** · 3 bufs | **128×** |

### 3.2 Eliminação de N+1 e Otimização por Endpoint (`backend/`)

- **`GET /api/reunioes` (61 → 1 query SQL):** reescrita em consulta única com `CTE` paginada (`base_reunioes`) combinada a `LEFT JOIN LATERAL` para agregar presença (`COUNT(*) FILTER`), PIAPS e planos em aberto usando os índices de PK/FK, descartando consultas auxiliares de efeito colateral do legado.
- **`GET /api/dashboard/:plantaId` (96 → 5 queries SQL):** consulta de planta seguida de duas rodadas paralelas via `Promise.all` (1ª: snapshots + definições de indicadores; 2ª: medições com `ROW_NUMBER() OVER (PARTITION BY periodo)` e metas com `DISTINCT ON (indicador_id, periodo)` em lote via `= ANY($2::date[])`).
- **`GET /api/piaps` (45 → 3 queries SQL):** listagem com `LEFT JOIN pessoa` (autor) seguida de busca em lote paralela (`Promise.all`) dos escalonamentos e dos 5 comentários mais recentes por PIAP (`ROW_NUMBER()`).
- **`GET /api/escalonamentos` (20 → 1 query SQL):** consulta única com `LEFT JOIN piap` e self-join em `escalonamento` (`campo_escalonado_id`) para trazer o vínculo anterior sem loops recursivos.
- **`GET /api/reunioes/:id/resumo` (28 → 7 a 9 queries SQL em 2 rodadas paralelas):** após validar a existência da reunião (`404` se inexistente), participantes, pilares, indicadores, planos, PIAPS e comentários são buscados em paralelo com `Promise.all`, seguidos de uma segunda rodada em lote para comentários de planos e escalonamentos de PIAPS.

---

## 4. Benchmark Comparativo (Legado × Nova Solução)

Medições sobre a mesma base PostgreSQL 16 (424.425 registros, seed padrão `20261130`), média de 3 execuções por endpoint:

| Endpoint | Legado (.NET 8) | Nova Solução (`backend/`) | Ganho Latência | Redução SQL |
|---|---:|---:|---:|---:|
| `GET /health` | 42 ms · 1 SQL | **1,84 ms** · 1 SQL | **23×** | — |
| `GET /api/reunioes` | 586 ms · 61 SQL | **11,79 ms** (warm: 3,2 ms) · **1 SQL** | **50×** | **-98,4%** |
| `GET /api/reunioes?plantaId=1&nivel=N1` | 590 ms · 61 SQL | **4,99 ms** · **1 SQL** | **118×** | **-98,4%** |
| `GET /api/dashboard/1` | 903 ms · 96 SQL | **14,01 ms** (warm: 4,8 ms) · **5 SQL** | **64×** | **-94,8%** |
| `GET /api/piaps` | 467 ms · 45 SQL | **9,10 ms** · **3 SQL** | **51×** | **-93,3%** |
| `GET /api/escalonamentos` | 177 ms · 20 SQL | **3,12 ms** · **1 SQL** | **57×** | **-95,0%** |
| `GET /api/reunioes/1/resumo` | 252 ms · 28 SQL | **21,64 ms** (warm: 6,9 ms) · **7 SQL** | **12×** (warm: 36×) | **-75,0%** |
| `GET /api/reunioes/9999999/resumo` | 14 ms · 404 | **2,27 ms** · 404 | **6×** | — |

---

## 5. Testes Automatizados e Interface (`frontend/`)

### 5.1 Estratégia de Testes (`backend/tests/`)
- **Testes unitários e de contrato (`npm test` — 28 testes, sem dependência de banco):** cobrem todas as regras puras de domínio (`calculateSemaphore` incluindo regressão do bug de `OEE`, `resolveEffectiveValue`, `parseNumericString`, `extractTrend`), validação de entrada/bloqueio de SQL injection (`400`) e contratos HTTP das 6 rotas via `fastify.inject()` (`200`, `400`, `404`, `405`, `500`, `503`).
- **Testes de integração real (`npm run test:integration` — 6 testes):** validam os 6 endpoints ponta a ponta contra o PostgreSQL 16 populado, garantindo também o teto máximo de consultas SQL por rota.

### 5.2 Interface Web (`frontend/`)
- Construída em **React 19 + Vite + TypeScript (`strict: true`) + Tailwind CSS v4**, sem bibliotecas pesadas de UI ou ícones decorativos (bundle enxuto de ~75 kB gzip).
- Consome os 6 endpoints da nova API com filtros funcionais, modal de resumo completo da reunião, formatação de datas no padrão brasileiro (`DD/MM/YYYY`) e camada de tradução de enums (`EM_ANALISE` -> `Em análise`, `CONCLUIDA` -> `Concluída`, etc.).

---

## 6. Como Executar a Nova Solução

- Instruções detalhadas de compilação, índices, execução e testes do backend: [`backend/README.md`](./backend/README.md)
- Instruções de execução e build da interface web: [`frontend/README.md`](./frontend/README.md)
