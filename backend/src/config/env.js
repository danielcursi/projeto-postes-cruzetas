import 'dotenv/config';

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variável de ambiente obrigatória não definida: ${name}`);
  }
  return value;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const port = Number(process.env.PORT || 4000);
const appUrl = process.env.APP_URL || `http://localhost:${port}`;
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
const jwtSecret = required('JWT_SECRET');

if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET deve ter pelo menos 32 caracteres.');
}

if (!Number.isInteger(port) || port <= 0) {
  throw new Error('PORT deve ser um número inteiro positivo.');
}

const cookieSecure =
  process.env.COOKIE_SECURE === 'true' ||
  (isProduction && process.env.COOKIE_SECURE !== 'false');

export const env = Object.freeze({
  nodeEnv,
  isProduction,
  isTest: nodeEnv === 'test',
  port,
  databaseUrl: required('DATABASE_URL'),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  cookieSecure,
  appUrl,
  frontendUrl,
  allowedOrigins: [...new Set([frontendUrl, appUrl])],
  timezone: process.env.APP_TIMEZONE || 'America/Sao_Paulo',
});

export default env;
