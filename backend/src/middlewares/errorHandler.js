import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`Rota não encontrada: ${req.method} ${req.originalUrl}`));
}

function mapPrismaError(error) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const fields = Array.isArray(error.meta?.target)
        ? error.meta.target.join(', ')
        : 'campo único';
      return ApiError.conflict(
        `Já existe um registro com este ${fields}. Verifique os dados informados.`,
        undefined,
        'DUPLICATE_RECORD',
      );
    }
    if (error.code === 'P2003') {
      return ApiError.conflict(
        'Este registro está vinculado a outros dados e não pode ser excluído.',
        undefined,
        'FOREIGN_KEY_CONSTRAINT',
      );
    }
    if (error.code === 'P2025') {
      return ApiError.notFound();
    }
    if (error.code === 'P2004') {
      return ApiError.badRequest('O banco de dados rejeitou os valores informados.');
    }
  }

  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    ['P1001', 'P1002', 'P1017'].includes(error.code)
  ) {
    return ApiError.serviceUnavailable(
      'Não foi possível conectar ao banco de dados. Tente novamente em instantes.',
    );
  }

  return null;
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return;

  let normalized = error;

  if (error instanceof ZodError) {
    normalized = ApiError.unprocessable(
      'Verifique os dados informados.',
      error.issues.map((issue) => ({
        field: issue.path.join('.') || 'formulário',
        message: issue.message,
      })),
    );
  } else if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    normalized = ApiError.badRequest('O corpo da requisição contém JSON inválido.');
  } else if (error?.type === 'entity.too.large') {
    normalized = new ApiError(413, 'A requisição excede o tamanho permitido.', 'PAYLOAD_TOO_LARGE');
  } else if (!(error instanceof ApiError)) {
    normalized = mapPrismaError(error) || normalized;
  }

  if (!(normalized instanceof ApiError)) {
    if (!env.isTest) {
      console.error('[erro não tratado]', error);
    }
    normalized = new ApiError(
      500,
      env.isProduction
        ? 'Ocorreu um erro interno. Tente novamente mais tarde.'
        : error.message || 'Erro interno do servidor.',
      'INTERNAL_ERROR',
    );
  }

  if (normalized.status >= 500 && !env.isTest) {
    console.error(`[${normalized.code}]`, normalized.message);
  }

  const body = {
    error: {
      message: normalized.message,
      code: normalized.code,
    },
  };

  if (normalized.details) body.error.details = normalized.details;
  if (!env.isProduction && normalized.status >= 500 && error.stack) {
    body.error.stack = error.stack;
  }

  res.status(normalized.status).json(body);
}
