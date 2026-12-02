import { api, toQueryParams } from './http.js';

export async function listRegions({ includeInactive = false, search } = {}) {
  const { data } = await api.get('/regions', {
    params: toQueryParams({ includeInactive, search }),
  });
  return data.data;
}

export async function createRegion(payload) {
  const { data } = await api.post('/regions', payload);
  return data;
}

export async function updateRegion(id, payload) {
  const { data } = await api.put(`/regions/${id}`, payload);
  return data;
}

export async function setRegionStatus(id, active) {
  const { data } = await api.patch(`/regions/${id}/status`, { active });
  return data;
}

export async function listLogisticCenters({
  includeInactive = false,
  regionId,
  search,
} = {}) {
  const { data } = await api.get('/logistic-centers', {
    params: toQueryParams({ includeInactive, regionId, search }),
  });
  return data.data;
}

export async function createLogisticCenter(payload) {
  const { data } = await api.post('/logistic-centers', payload);
  return data;
}

export async function updateLogisticCenter(id, payload) {
  const { data } = await api.put(`/logistic-centers/${id}`, payload);
  return data;
}

export async function setLogisticCenterStatus(id, active) {
  const { data } = await api.patch(`/logistic-centers/${id}/status`, { active });
  return data;
}

export async function listCities({
  includeInactive = false,
  logisticCenterId,
  regionId,
  search,
} = {}) {
  const { data } = await api.get('/cities', {
    params: toQueryParams({
      includeInactive,
      logisticCenterId,
      regionId,
      search,
    }),
  });
  return data.data;
}

export async function createCity(payload) {
  const { data } = await api.post('/cities', payload);
  return data;
}

export async function updateCity(id, payload) {
  const { data } = await api.put(`/cities/${id}`, payload);
  return data;
}

export async function setCityStatus(id, active) {
  const { data } = await api.patch(`/cities/${id}/status`, { active });
  return data;
}
