import * as cityService from '../services/cityService.js';

export async function list(req, res) {
  const includeInactive =
    req.user.role === 'ADMIN' && Boolean(req.validatedQuery?.includeInactive);
  const data = await cityService.listCities({
    includeInactive,
    logisticCenterId: req.validatedQuery?.logisticCenterId,
    regionId: req.validatedQuery?.regionId,
    search: req.validatedQuery?.search,
  });
  return res.json({ data });
}

export async function create(req, res) {
  const data = await cityService.createCity(req.body);
  return res.status(201).json({ data, message: 'Cidade criada com sucesso.' });
}

export async function update(req, res) {
  const data = await cityService.updateCity(req.params.id, req.body);
  return res.json({ data, message: 'Cidade atualizada com sucesso.' });
}

export async function setStatus(req, res) {
  const data = await cityService.setCityStatus(req.params.id, req.body.active);
  return res.json({
    data,
    message: req.body.active ? 'Cidade ativada.' : 'Cidade desativada.',
  });
}
