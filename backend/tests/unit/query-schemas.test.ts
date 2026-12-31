import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/errors/app-error.js';
import {
  parseDashboardDays,
  parseEscalonamentosQuery,
  parsePiapsQuery,
  parsePositiveIdParam,
  parseReunioesQuery,
} from '../../src/schemas/query.schemas.js';

describe('parseReunioesQuery', () => {
  it('aplica defaults e converte filtros válidos', () => {
    expect(parseReunioesQuery({})).toEqual({
      plantaId: undefined,
      nivel: undefined,
      turno: undefined,
      limit: 12,
    });

    expect(
      parseReunioesQuery({ plantaId: '3', nivel: 'n2', turno: 'manha', limit: '25' }),
    ).toEqual({
      plantaId: 3,
      nivel: 'N2',
      turno: 'A',
      limit: 25,
    });
  });

  it('rejeita plantaId, nivel ou limit inválidos com AppError 400', () => {
    expect(() => parseReunioesQuery({ plantaId: 'abc' })).toThrow(AppError);
    expect(() => parseReunioesQuery({ plantaId: '1; DROP TABLE reuniao' })).toThrow(AppError);
    expect(() => parseReunioesQuery({ nivel: 'N6' })).toThrow(AppError);
    expect(() => parseReunioesQuery({ limit: '500' })).toThrow(AppError);
  });
});

describe('parsePositiveIdParam e parseDashboardDays', () => {
  it('valida IDs inteiros positivos', () => {
    expect(parsePositiveIdParam('42', 'ID inválido')).toBe(42);
    expect(() => parsePositiveIdParam('0', 'ID inválido')).toThrow(AppError);
    expect(() => parsePositiveIdParam('-5', 'ID inválido')).toThrow(AppError);
    expect(() => parsePositiveIdParam('abc', 'ID inválido')).toThrow(AppError);
  });

  it('respeita janela de 1 a 30 dias com fallback para 10', () => {
    expect(parseDashboardDays(undefined)).toBe(10);
    expect(parseDashboardDays('15')).toBe(15);
    expect(parseDashboardDays('0')).toBe(10);
    expect(parseDashboardDays('99')).toBe(10);
    expect(parseDashboardDays('abc')).toBe(10);
  });
});

describe('parsePiapsQuery e parseEscalonamentosQuery', () => {
  it('valida filtros de PIAP e bloqueia caracteres inválidos em status', () => {
    expect(parsePiapsQuery({ status: 'aberto', top3: 'sim' })).toEqual({
      status: 'ABERTO',
      top3: true,
      limit: 12,
    });

    expect(() => parsePiapsQuery({ status: "ABERTO' OR '1'='1" })).toThrow(AppError);
  });

  it('valida filtros de nível em escalonamentos', () => {
    expect(parseEscalonamentosQuery({ nivelOrigem: 'n1', nivelDestino: 'n3' })).toEqual({
      nivelOrigem: 'N1',
      nivelDestino: 'N3',
      limit: 15,
    });

    expect(() => parseEscalonamentosQuery({ nivelOrigem: 'X1' })).toThrow(AppError);
    expect(() => parseEscalonamentosQuery({ nivelDestino: 'N9' })).toThrow(AppError);
  });
});
