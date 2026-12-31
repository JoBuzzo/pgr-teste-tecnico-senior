import { describe, expect, it } from 'vitest';
import {
  calculateSemaphore,
  extractTrend,
  formatPlantDisplayName,
  normalizeTurno,
  parseBooleanQueryParam,
  parseNumericString,
  resolveEffectiveValue,
} from '../../src/domain/kpi-rules.js';

describe('parseNumericString', () => {
  it('converte números com ponto, vírgula e espaços', () => {
    expect(parseNumericString('82.5')).toBe(82.5);
    expect(parseNumericString('82,5')).toBe(82.5);
    expect(parseNumericString('  4,75  ')).toBe(4.75);
    expect(parseNumericString(10)).toBe(10);
  });

  it('retorna null para valores vazios ou inválidos', () => {
    expect(parseNumericString(null)).toBeNull();
    expect(parseNumericString(undefined)).toBeNull();
    expect(parseNumericString('')).toBeNull();
    expect(parseNumericString('   ')).toBeNull();
    expect(parseNumericString('abc')).toBeNull();
    expect(parseNumericString(Number.NaN)).toBeNull();
    expect(parseNumericString(Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe('resolveEffectiveValue', () => {
  it('prioriza override_valor numérico quando presente', () => {
    expect(resolveEffectiveValue(78.4, '86,2')).toEqual({
      overrideValor: 86.2,
      valorEfetivo: 86.2,
    });
  });

  it('usa o valor real quando override_valor é nulo, vazio ou inválido', () => {
    expect(resolveEffectiveValue(78.4, null)).toEqual({
      overrideValor: null,
      valorEfetivo: 78.4,
    });
    expect(resolveEffectiveValue(78.4, 'invalido')).toEqual({
      overrideValor: null,
      valorEfetivo: 78.4,
    });
  });
});

describe('calculateSemaphore', () => {
  it('classifica OEE corretamente (maior é melhor), incluindo faixa AMARELO', () => {
    expect(calculateSemaphore('OEE', 90, 85, 75)).toBe('VERDE');
    expect(calculateSemaphore('OEE', 85, 85, 75)).toBe('VERDE');
    expect(calculateSemaphore('OEE', 80, 85, 75)).toBe('AMARELO');
    expect(calculateSemaphore('oee', 75, 85, 75)).toBe('AMARELO');
    expect(calculateSemaphore('OEE', 74.99, 85, 75)).toBe('VERMELHO');
  });

  it('classifica Delay, Speed Loss e Waste corretamente (menor é melhor)', () => {
    expect(calculateSemaphore('Delay', 3.5, 4.0, 8.0)).toBe('VERDE');
    expect(calculateSemaphore('Delay', 4.0, 4.0, 8.0)).toBe('VERDE');
    expect(calculateSemaphore('Delay', 6.5, 4.0, 8.0)).toBe('AMARELO');
    expect(calculateSemaphore('Delay', 8.0, 4.0, 8.0)).toBe('AMARELO');
    expect(calculateSemaphore('Delay', 8.01, 4.0, 8.0)).toBe('VERMELHO');

    expect(calculateSemaphore('Waste', 2.5, 2.5, 5.0)).toBe('VERDE');
    expect(calculateSemaphore('Speed Loss', 11.2, 5.0, 10.0)).toBe('VERMELHO');
  });
});

describe('extractTrend', () => {
  it('extrai tendencia ou trend do JSONB quando disponível', () => {
    expect(extractTrend({ tendencia: 'MELHORA' }, 80, 70)).toBe('MELHORA');
    expect(extractTrend({ trend: 'QUEDA' }, 80, 70)).toBe('QUEDA');
  });

  it('calcula tendência pela variação de OEE quando JSONB não informa', () => {
    expect(extractTrend(null, 82, 80)).toBe('MELHORA');
    expect(extractTrend({}, 78, 80)).toBe('QUEDA');
    expect(extractTrend({}, 80.2, 80)).toBe('ESTAVEL');
    expect(extractTrend(null, 80, null)).toBe('ESTAVEL');
  });
});

describe('normalizeTurno e parseBooleanQueryParam', () => {
  it('normaliza turnos A/B/C e seus aliases', () => {
    expect(normalizeTurno('a')).toBe('A');
    expect(normalizeTurno('manha')).toBe('A');
    expect(normalizeTurno('TARDE')).toBe('B');
    expect(normalizeTurno('noite')).toBe('C');
    expect(normalizeTurno('invalido')).toBeUndefined();
    expect(normalizeTurno(undefined)).toBeUndefined();
  });

  it('interpreta booleanos de query params', () => {
    expect(parseBooleanQueryParam('true')).toBe(true);
    expect(parseBooleanQueryParam('1')).toBe(true);
    expect(parseBooleanQueryParam('SIM')).toBe(true);
    expect(parseBooleanQueryParam('false')).toBe(false);
    expect(parseBooleanQueryParam('0')).toBe(false);
    expect(parseBooleanQueryParam('nao')).toBe(false);
    expect(parseBooleanQueryParam('talvez')).toBeUndefined();
  });
});

describe('formatPlantDisplayName', () => {
  it('formata nome e código com fallback seguro', () => {
    expect(formatPlantDisplayName('Unidade Alfa', 'PL-01', 1)).toBe('Unidade Alfa (PL-01)');
    expect(formatPlantDisplayName('Unidade Alfa', null, 1)).toBe('Unidade Alfa (N/A)');
    expect(formatPlantDisplayName(null, null, 7)).toBe('Unidade #7');
  });
});
