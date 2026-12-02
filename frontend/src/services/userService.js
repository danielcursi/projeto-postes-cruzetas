import { api, toQueryParams } from './http.js';

export async function listUsers({ search } = {}) {
  const { data } = await api.get('/users', { params: toQueryParams({ search }) });
  return data.data;
}

export async function createUser(payload) {
  const { data } = await api.post('/users', payload);
  return data;
}

export async function updateUser(id, payload) {
  const { data } = await api.put(`/users/${id}`, payload);
  return data;
}

export async function setUserStatus(id, active) {
  const { data } = await api.patch(`/users/${id}/status`, { active });
  return data;
}
