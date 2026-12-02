import axios from 'axios';

export class AppError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN_ERROR', details = [] } = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const apiBaseUrl = (import.meta.env.VITE_API_URL || '').trim() || '/api';

export const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  timeout: 30_000,
  headers: { Accept: 'application/json' },
});

async function readErrorPayload(data) {
  if (!data) return null;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      return JSON.parse(text);
    } catch {
      return null;
    }
  }
  return data;
}

async function normalizeError(error) {
  const status = error.response?.status || 0;
  const payload = await readErrorPayload(error.response?.data);
  const message =
    payload?.error?.message ||
    (status === 0
      ? 'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.'
      : 'Não foi possível concluir a operação. Tente novamente.');

  return new AppError(message, {
    status,
    code: payload?.error?.code || error.code || 'REQUEST_ERROR',
    details: payload?.error?.details || [],
  });
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const normalized = await normalizeError(error);
    const url = error.config?.url || '';
    if (
      normalized.status === 401 &&
      !url.includes('/auth/login') &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(new CustomEvent('pc:unauthorized'));
    }
    return Promise.reject(normalized);
  },
);

export function toQueryParams(values) {
  const params = {};
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params[key] = value;
    }
  }
  return params;
}
