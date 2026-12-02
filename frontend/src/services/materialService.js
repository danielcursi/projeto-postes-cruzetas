import { api, toQueryParams } from './http.js';

export async function listMaterials({
  includeInactive = false,
  type,
  category,
  search,
} = {}) {
  const { data } = await api.get('/materials', {
    params: toQueryParams({ includeInactive, type, category, search }),
  });
  return data.data;
}

export async function createMaterial(payload) {
  const { data } = await api.post('/materials', payload);
  return data;
}

export async function updateMaterial(id, payload) {
  const { data } = await api.put(`/materials/${id}`, payload);
  return data;
}

export async function setMaterialStatus(id, active) {
  const { data } = await api.patch(`/materials/${id}/status`, { active });
  return data;
}
