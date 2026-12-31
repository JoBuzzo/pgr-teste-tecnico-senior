# Backend CR Digital (Node.js + TypeScript + Fastify)

Implementação modernizada da API do módulo de Rotinas Industriais (CR Digital), substituindo a aplicação de referência em `legado/` com foco em performance, segurança (SQL 100% parametrizado), testes automatizados e código limpo.

## Pré-requisitos

- Node.js 20 ou superior
- Docker e Docker Compose (para o PostgreSQL 16 configurado na raiz do repositório)

## 1. Preparar o Banco de Dados e Aplicar Índices

A partir da raiz do repositório:

```bash
PGR_DB_PORT=55432 ./scripts/carga.sh
```

Em seguida, instale as dependências do backend e aplique os índices de otimização (`backend/sql/indexes.sql` + `ANALYZE`):

```bash
cd backend
npm install
npm run db:indexes
```

## 2. Variáveis de Ambiente

Os padrões já correspondem ao `docker-compose.yml` da raiz (`localhost:55432`, banco `pgr_teste`). Caso precise customizar, copie o exemplo:

```bash
cp .env.example .env
```

Variáveis suportadas:
- `PORT` (padrão: `3000`)
- `HOST` (padrão: `0.0.0.0`)
- `LOG_LEVEL` (padrão: `info`)
- `PGR_DB_HOST`, `PGR_DB_PORT`, `PGR_DB_NAME`, `PGR_DB_USER`, `PGR_DB_PASSWORD`
- `PGR_DB_POOL_MAX`, `PGR_DB_IDLE_TIMEOUT_MS`, `PGR_DB_CONNECTION_TIMEOUT_MS`

## 3. Compilar e Executar

Modo desenvolvimento (com reload):
```bash
npm run dev
```

Build e execução em modo produção:
```bash
npm run build
npm start
```

Verificação de tipos:
```bash
npm run typecheck
```

## 4. Testes Automatizados

Testes unitários e de contrato das rotas (não exigem banco de dados rodando):
```bash
npm test
```

Testes de integração ponta a ponta contra o PostgreSQL real:
```bash
npm run test:integration
```

## 5. Endpoints Disponíveis

- `GET /health`
- `GET /api/reunioes` (filtros opcionais: `plantaId`, `nivel`, `turno`, `limit`)
- `GET /api/dashboard/:plantaId` (filtro opcional: `dias` entre `1` e `30`)
- `GET /api/piaps` (filtros opcionais: `status`, `top3`, `limit`)
- `GET /api/escalonamentos` (filtros opcionais: `nivelOrigem`, `nivelDestino`, `limit`)
- `GET /api/reunioes/:id/resumo`
