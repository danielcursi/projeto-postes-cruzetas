import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';

export const SESSION_COOKIE = 'pc_session';

function durationToMs(duration) {
  const match = String(duration).match(/^(\d+)([smhd])$/);
  if (!match) return 8 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return value * multipliers[unit];
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: durationToMs(env.jwtExpiresIn),
  };
}

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    canViewReports: user.canViewReports,
    canExportReports: user.canExportReports,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function issueSession(res, user) {
  const token = jwt.sign(
    { sub: user.id, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn, issuer: 'controle-postes-cruzetas' },
  );
  res.cookie(SESSION_COOKIE, token, cookieOptions());
}

export function clearSession(res) {
  res.clearCookie(SESSION_COOKIE, { ...cookieOptions(), maxAge: undefined });
}

function extractToken(req) {
  const cookieToken = req.cookies?.[SESSION_COOKIE];
  if (cookieToken) return cookieToken;

  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null;
}

export async function authenticate(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) throw ApiError.unauthorized('Faça login para acessar o sistema.');

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret, {
        issuer: 'controle-postes-cruzetas',
      });
    } catch {
      throw ApiError.unauthorized();
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        canViewReports: true,
        canExportReports: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) throw ApiError.unauthorized();
    if (!user.active) {
      throw ApiError.forbidden('Sua conta está desativada. Procure o administrador.');
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireAdmin(req, _res, next) {
  if (req.user?.role !== 'ADMIN') {
    return next(ApiError.forbidden('Acesso restrito a administradores.'));
  }
  return next();
}

export function requireReportView(req, _res, next) {
  if (req.user?.role === 'ADMIN' || req.user?.canViewReports) return next();
  return next(ApiError.forbidden('Você não possui permissão para consultar relatórios.'));
}

export function requireReportExport(req, _res, next) {
  if (
    req.user?.role === 'ADMIN' ||
    (req.user?.canViewReports && req.user?.canExportReports)
  ) {
    return next();
  }
  return next(ApiError.forbidden('Você não possui permissão para exportar relatórios.'));
}
