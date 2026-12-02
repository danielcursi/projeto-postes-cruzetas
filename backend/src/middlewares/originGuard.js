import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function isAllowedOrigin(origin, req) {
  if (!origin) return true;
  if (env.allowedOrigins.includes(origin)) return true;
  if (req) {
    const requestOrigin = `${req.protocol}://${req.get('host')}`;
    if (origin === requestOrigin) return true;
  }
  return false;
}

export function originGuard(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.headers.origin;
  if (origin && !isAllowedOrigin(origin, req)) {
    return next(
      ApiError.forbidden('Origem da requisição não autorizada.', 'INVALID_ORIGIN'),
    );
  }

  return next();
}
