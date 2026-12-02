import { api, toQueryParams } from './http.js';

export async function createCount(payload) {
  const { data } = await api.post('/counts', payload);
  return data;
}

export async function listCounts(params = {}) {
  const { data } = await api.get('/counts', { params: toQueryParams(params) });
  return data;
}

export async function getCount(id) {
  const { data } = await api.get(`/counts/${id}`);
  return data.data;
}
