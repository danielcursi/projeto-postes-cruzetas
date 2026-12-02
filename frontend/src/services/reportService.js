import { api, toQueryParams } from './http.js';

export async function getHistoryReport(filters = {}) {
  const { data } = await api.get('/reports/history', {
    params: toQueryParams(filters),
  });
  return data.data;
}

export async function exportHistoryReport(filters = {}) {
  const response = await api.get('/reports/history/export', {
    params: toQueryParams(filters),
    responseType: 'blob',
    timeout: 60_000,
  });

  const disposition = response.headers['content-disposition'] || '';
  const dispositionMatch = disposition.match(/filename="?([^";]+)"?/i);
  const filename =
    response.headers['x-report-filename'] ||
    dispositionMatch?.[1] ||
    'Relatorio_Contagem_Materiais.xlsx';

  return { blob: response.data, filename };
}
