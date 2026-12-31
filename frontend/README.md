# Frontend CR Digital (React + Vite + TypeScript)

Interface operacional do módulo CR Digital consumindo os endpoints do novo backend (`backend/`).

## Pré-requisitos

- Node.js 20 ou superior
- Backend rodando em `http://localhost:3000` (veja `../backend/README.md`)

## 1. Instalação e Configuração

```bash
cd frontend
npm install
```

Caso a API esteja em outro endereço/porta, copie `.env.example` para `.env` e ajuste `VITE_API_URL`:

```bash
cp .env.example .env
```

## 2. Executar e Compilar

Modo desenvolvimento (`http://localhost:5173`):
```bash
npm run dev
```

Verificação de tipos e build de produção:
```bash
npm run typecheck
npm run build
```

Pré-visualização do build de produção:
```bash
npm run preview
```

## 3. Funcionalidades Cobertas

- **Dashboard KPIs (`GET /api/dashboard/:plantaId`):** seletor de unidade (1 a 12) e janela de snapshots, cards dos 4 KPIs (OEE, Delay, Speed Loss e Waste), medições detalhadas com override/semáforo e histórico.
- **Reuniões N1-N5 (`GET /api/reunioes` e `GET /api/reunioes/:id/resumo`):** filtros por planta, nível e turno + modal com síntese completa (participantes, pilares com cronômetro, indicadores, planos de ação e comentários).
- **PIAPS (`GET /api/piaps`):** filtros por status e Top 3, marcadores operacionais (`Top 3`, `Go & See`, `Suporte`), escalonamentos e comentários.
- **Escalonamentos (`GET /api/escalonamentos`):** filtros por nível de origem/destino e visualização da cadeia hierárquica com vínculo ao registro anterior.
