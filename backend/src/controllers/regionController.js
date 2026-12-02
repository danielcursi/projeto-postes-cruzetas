import * as regionService from '../services/regionService.js';

export async function list(req, res) {
  const includeInactive =
    req.user.role === 'ADMIN' && Boolean(req.validatedQuery?.includeInactive);
  const data = await regionService.listRegions({
    includeInactive,
    search: req.validatedQuery?.search,
  });
  return res.json({ data });
}

export async function create(req, res) {
  const data = await regionService.createRegion(req.body);
  return res.status(201).json({ data, message: 'Região criada com sucesso.' });
}

export async function update(req, res) {
  const data = await regionService.updateRegion(req.params.id, req.body);
  return res.json({ data, message: 'Região atualizada com sucesso.' });
}

export async function setStatus(req, res) {
  const data = await regionService.setRegionStatus(req.params.id, req.body.active);
  return res.json({
    data,
    message: req.body.active ? 'Região ativada.' : 'Região desativada.',
  });
}
