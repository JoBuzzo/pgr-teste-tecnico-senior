import { z } from 'zod';
import { AppError } from '../errors/app-error.js';
import { normalizeTurno, parseBooleanQueryParam, type NivelHierarquico, type Turno } from '../domain/kpi-rules.js';

const positiveIntRegex = /^\d+$/;
const nivelRegex = /^N[1-5]$/;
const statusRegex = /^[A-Z0-9_]+$/;

export interface ReunioesQuery {
  plantaId?: number;
  nivel?: NivelHierarquico;
  turno?: Turno;
  limit: number;
}

export function parseReunioesQuery(raw: Record<string, unknown>): ReunioesQuery {
  const plantaIdRaw = typeof raw.plantaId === 'string' ? raw.plantaId.trim() : '';
  const nivelRaw = typeof raw.nivel === 'string' ? raw.nivel.trim().toUpperCase() : '';
  const turnoRaw = typeof raw.turno === 'string' ? raw.turno.trim() : undefined;
  const limitRaw = typeof raw.limit === 'string' ? raw.limit.trim() : '';

  let plantaId: number | undefined;
  if (plantaIdRaw) {
    if (!positiveIntRegex.test(plantaIdRaw)) {
      throw AppError.badRequest('plantaId inválido', { valor_recebido: raw.plantaId });
    }
    plantaId = Number(plantaIdRaw);
  }

  let nivel: NivelHierarquico | undefined;
  if (nivelRaw) {
    if (!nivelRegex.test(nivelRaw)) {
      throw AppError.badRequest('nivel inválido', {
        valores_aceitos: ['N1', 'N2', 'N3', 'N4', 'N5'],
      });
    }
    nivel = nivelRaw as NivelHierarquico;
  }

  let limit = 12;
  if (limitRaw) {
    const parsed = Number(limitRaw);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      throw AppError.badRequest('limit inválido (deve ser inteiro entre 1 e 100)');
    }
    limit = parsed;
  }

  return {
    plantaId,
    nivel,
    turno: normalizeTurno(turnoRaw),
    limit,
  };
}

export function parsePositiveIdParam(raw: unknown, errorMessage: string): number {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text || !positiveIntRegex.test(text)) {
    throw AppError.badRequest(errorMessage);
  }
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw AppError.badRequest(errorMessage);
  }
  return value;
}

export function parseDashboardDays(raw: unknown): number {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return 10;
  const parsed = z.coerce.number().int().safeParse(text);
  if (parsed.success && parsed.data >= 1 && parsed.data <= 30) {
    return parsed.data;
  }
  return 10;
}

export interface PiapsQuery {
  status?: string;
  top3?: boolean;
  limit: number;
}

export function parsePiapsQuery(raw: Record<string, unknown>): PiapsQuery {
  const statusRaw = typeof raw.status === 'string' ? raw.status.trim().toUpperCase() : '';
  const top3Raw = typeof raw.top3 === 'string' ? raw.top3 : undefined;
  const limitRaw = typeof raw.limit === 'string' ? raw.limit.trim() : '';

  let status: string | undefined;
  if (statusRaw) {
    if (!statusRegex.test(statusRaw)) {
      throw AppError.badRequest('Filtro de status inválido');
    }
    status = statusRaw;
  }

  let limit = 12;
  if (limitRaw) {
    const parsed = Number(limitRaw);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      throw AppError.badRequest('limit inválido (deve ser inteiro entre 1 e 100)');
    }
    limit = parsed;
  }

  return {
    status,
    top3: parseBooleanQueryParam(top3Raw),
    limit,
  };
}

export interface EscalonamentosQuery {
  nivelOrigem?: NivelHierarquico;
  nivelDestino?: NivelHierarquico;
  limit: number;
}

export function parseEscalonamentosQuery(raw: Record<string, unknown>): EscalonamentosQuery {
  const origemRaw = typeof raw.nivelOrigem === 'string' ? raw.nivelOrigem.trim().toUpperCase() : '';
  const destinoRaw = typeof raw.nivelDestino === 'string' ? raw.nivelDestino.trim().toUpperCase() : '';
  const limitRaw = typeof raw.limit === 'string' ? raw.limit.trim() : '';

  let nivelOrigem: NivelHierarquico | undefined;
  if (origemRaw) {
    if (!nivelRegex.test(origemRaw)) {
      throw AppError.badRequest('nivelOrigem inválido');
    }
    nivelOrigem = origemRaw as NivelHierarquico;
  }

  let nivelDestino: NivelHierarquico | undefined;
  if (destinoRaw) {
    if (!nivelRegex.test(destinoRaw)) {
      throw AppError.badRequest('nivelDestino inválido');
    }
    nivelDestino = destinoRaw as NivelHierarquico;
  }

  let limit = 15;
  if (limitRaw) {
    const parsed = Number(limitRaw);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      throw AppError.badRequest('limit inválido (deve ser inteiro entre 1 e 100)');
    }
    limit = parsed;
  }

  return {
    nivelOrigem,
    nivelDestino,
    limit,
  };
}
