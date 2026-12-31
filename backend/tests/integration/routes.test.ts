import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../../src/app.js';
import type { QueryExecutor } from '../../src/infra/db.js';

function createMockDb(responses: Array<{ rows: unknown[] }>): QueryExecutor {
  const query = vi.fn();
  for (const res of responses) {
    query.mockResolvedValueOnce(res);
  }
  return { query };
}

describe('Rotas da API (contratos e tratamento de erros)', () => {
  it('GET /api/reunioes retorna lista consolidada em 1 consulta SQL', async () => {
    const db = createMockDb([
      {
        rows: [
          {
            id: 1,
            planta_id: 2,
            planta_nome: 'Unidade Beta',
            planta_codigo: 'PL-02',
            nivel: 'N2',
            data_reuniao: '2026-02-13',
            dia_semana: 'sexta-feira',
            inicio: '2026-02-13 08:00:00',
            fim: '2026-02-13 08:30:00',
            status: 'CONCLUIDA',
            campo_timer_segundos: 900,
            resumo_texto: 'Resumo',
            total_participantes: 6,
            total_presentes: 5,
            total_piaps: 2,
            total_planos_abertos: 1,
          },
        ],
      },
    ]);

    const app = await buildApp({ db, logLevel: 'silent' });
    const res = await app.inject({ method: 'GET', url: '/api/reunioes?plantaId=2&nivel=N2' });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBe(1);
    expect(body.consultas_sql).toBe(1);
    expect(body.itens[0]).toMatchObject({
      id: 1,
      planta_nome: 'Unidade Beta (PL-02)',
      total_participantes: 6,
      total_presentes: 5,
      total_piaps: 2,
      total_planos_abertos: 1,
    });
    await app.close();
  });

  it('GET /api/reunioes retorna 400 para filtros inválidos', async () => {
    const db = createMockDb([]);
    const app = await buildApp({ db, logLevel: 'silent' });

    const invalidPlanta = await app.inject({ method: 'GET', url: '/api/reunioes?plantaId=abc' });
    expect(invalidPlanta.statusCode).toBe(400);

    const invalidNivel = await app.inject({ method: 'GET', url: '/api/reunioes?nivel=N9' });
    expect(invalidNivel.statusCode).toBe(400);

    await app.close();
  });

  it('GET /api/dashboard/:plantaId aplica override, meta e semáforo corretamente', async () => {
    const db = createMockDb([
      { rows: [{ id: 1, nome: 'Unidade Alfa', codigo: 'PL-01' }] },
      {
        rows: [
          {
            id: 100,
            planta_id: 1,
            periodo: '2026-11-30',
            delay: 3.2,
            speed_loss: 4.1,
            waste: 2.0,
            oee: 81.5,
            kpi_json: { tendencia: 'MELHORA' },
            recalculado: false,
          },
        ],
      },
      {
        rows: [
          { id: 4, nome: 'OEE', unidade: '%', meta: 85, limite_verde: 85, limite_amarelo: 75 },
        ],
      },
      {
        rows: [
          {
            id: 500,
            indicador_id: 4,
            periodo: '2026-11-30',
            real: 70.0,
            acumulado: 79.0,
            override_valor: '80,5',
            origem: 'MANUAL',
          },
        ],
      },
      {
        rows: [{ indicador_id: 4, periodo: '2026-11-30', valor: '86,0', tipo_periodo: 'MES' }],
      },
    ]);

    const app = await buildApp({ db, logLevel: 'silent' });
    const res = await app.inject({ method: 'GET', url: '/api/dashboard/1' });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.consultas_sql).toBe(5);
    expect(body.snapshots[0].tendencia).toBe('MELHORA');
    expect(body.snapshots[0].kpis[0]).toMatchObject({
      nome: 'OEE',
      real: 70,
      override_valor: 80.5,
      valor_efetivo: 80.5,
      meta: 86,
      tipo_periodo: 'MES',
      semaforo: 'AMARELO',
    });

    await app.close();
  });

  it('GET /api/dashboard/:plantaId retorna 404 para planta inexistente e 400 para ID inválido', async () => {
    const db = createMockDb([{ rows: [] }]);
    const app = await buildApp({ db, logLevel: 'silent' });

    const notFound = await app.inject({ method: 'GET', url: '/api/dashboard/999' });
    expect(notFound.statusCode).toBe(404);

    const badReq = await app.inject({ method: 'GET', url: '/api/dashboard/xyz' });
    expect(badReq.statusCode).toBe(400);

    await app.close();
  });

  it('GET /api/piaps agrega autor, escalonamentos e comentários em 3 consultas', async () => {
    const db = createMockDb([
      {
        rows: [
          {
            id: 10,
            planta_id: 1,
            reuniao_id: 5,
            criado_por: 7,
            autor_nome: 'Maria Silva',
            autor_cargo: 'Operador',
            problema: 'Parada sensor',
            impacto: 'Perda 3%',
            acao_imediata: 'Reset',
            top3: true,
            go_and_see: false,
            suporte_solicitado: true,
            status: 'ABERTO',
            criado_em: '2026-11-30 08:00:00',
          },
        ],
      },
      {
        rows: [
          {
            id: 20,
            piap_id: 10,
            nivel_origem: 'N1',
            nivel_destino: 'N2',
            campo_escalonado_id: null,
            motivo: 'Suporte manutenção',
            criado_em: '2026-11-30 09:00:00',
          },
        ],
      },
      {
        rows: [
          {
            id: 30,
            entidade_id: 10,
            autor: 'João Costa',
            texto: 'Em análise',
            criado_em: '2026-11-30 10:00:00',
          },
        ],
      },
    ]);

    const app = await buildApp({ db, logLevel: 'silent' });
    const res = await app.inject({ method: 'GET', url: '/api/piaps?status=ABERTO&top3=true' });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.consultas_sql).toBe(3);
    expect(body.itens[0].criado_por).toEqual({ id: 7, nome: 'Maria Silva', cargo: 'Operador' });
    expect(body.itens[0].escalonamentos).toHaveLength(1);
    expect(body.itens[0].comentarios).toHaveLength(1);
    await app.close();
  });

  it('GET /api/escalonamentos retorna vínculo anterior e resumo do PIAP em 1 consulta', async () => {
    const db = createMockDb([
      {
        rows: [
          {
            id: 2,
            piap_id: 10,
            nivel_origem: 'N2',
            nivel_destino: 'N3',
            campo_escalonado_id: 1,
            motivo: 'Sem peça em estoque',
            criado_em: '2026-11-30 11:00:00',
            ant_id: 1,
            ant_nivel_origem: 'N1',
            ant_nivel_destino: 'N2',
            piap_problema: 'Parada sensor',
            piap_status: 'ABERTO',
            piap_planta_id: 1,
          },
        ],
      },
    ]);

    const app = await buildApp({ db, logLevel: 'silent' });
    const res = await app.inject({
      method: 'GET',
      url: '/api/escalonamentos?nivelOrigem=N2&nivelDestino=N3',
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.consultas_sql).toBe(1);
    expect(body.itens[0].escalonamento_anterior).toEqual({
      id: 1,
      nivel_origem: 'N1',
      nivel_destino: 'N2',
    });
    expect(body.itens[0].piap_resumo).toEqual({
      problema: 'Parada sensor',
      status: 'ABERTO',
      planta_id: 1,
    });
    await app.close();
  });

  it('GET /api/reunioes/:id/resumo calcula OEE intermediário como AMARELO e retorna 404 se inexistente', async () => {
    const db = createMockDb([
      {
        rows: [
          {
            id: 1,
            planta_id: 1,
            planta_nome: 'Unidade Alfa',
            planta_codigo: 'PL-01',
            nivel: 'N1',
            data_reuniao: '2026-11-30',
            dia_semana: 'segunda-feira',
            inicio: '2026-11-30 07:00:00',
            fim: '2026-11-30 07:20:00',
            status: 'CONCLUIDA',
            campo_timer_segundos: 600,
            resumo_texto: 'Resumo N1',
          },
        ],
      },
      { rows: [] },
      { rows: [{ pilar_id: 1, descricao: 'Segurança', ordem: 1, timer_segundos: 120, observacao: 'OK' }] },
      {
        rows: [
          {
            id: 11,
            indicador_id: 4,
            nome: 'OEE',
            unidade: '%',
            limite_verde: 85,
            limite_amarelo: 75,
            periodo: '2026-11-30',
            real: 80.0,
            acumulado: 81.0,
            override_valor: null,
            origem: 'SISTEMA',
          },
        ],
      },
      { rows: [] },
      { rows: [] },
      { rows: [] },
    ]);

    const app = await buildApp({ db, logLevel: 'silent' });
    const okRes = await app.inject({ method: 'GET', url: '/api/reunioes/1/resumo' });
    expect(okRes.statusCode).toBe(200);
    expect(okRes.json().tempo_total_pilares_segundos).toBe(120);
    expect(okRes.json().indicadores[0].semaforo).toBe('AMARELO');
    await app.close();

    const db404 = createMockDb([{ rows: [] }]);
    const app404 = await buildApp({ db: db404, logLevel: 'silent' });
    const notFoundRes = await app404.inject({ method: 'GET', url: '/api/reunioes/99999/resumo' });
    expect(notFoundRes.statusCode).toBe(404);
    expect(notFoundRes.json()).toEqual({ erro: 'Reunião não encontrada' });
    await app404.close();
  });

  it('retorna 500 estruturado em caso de erro inesperado do banco', async () => {
    const db: QueryExecutor = {
      query: vi.fn().mockRejectedValue(new Error('database timeout')),
    };

    const app = await buildApp({ db, logLevel: 'silent' });
    const res = await app.inject({ method: 'GET', url: '/api/reunioes' });

    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({
      erro: 'Erro interno',
      detalhe: 'database timeout',
    });
    await app.close();
  });
});
