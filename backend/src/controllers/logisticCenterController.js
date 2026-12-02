import * as centerService from '../services/logisticCenterService.js';

export async function list(req, res) {
  const includeInactive =
    req.user.role === 'ADMIN' && Boolean(req.validatedQuery?.includeInactive);
  const data = await centerService.listLogisticCenters({
    includeInactive,
    regionId: req.validatedQuery?.regionId,
    search: req.validatedQuery?.search,
  });
  return res.json({ data });
}

export async function create(req, res) {
  const data = await centerService.createLogisticCenter(req.body);
  return res.status(201).json({ data, message: 'Centro logístico criado com sucesso.' });
}

export async function update(req, res) {
  const data = await centerService.updateLogisticCenter(req.params.id, req.body);
  return res.json({ data, message: 'Centro logístico atualizado com sucesso.' });
}

export async function setStatus(req, res) {
  const data = await centerService.setLogisticCenterStatus(
    req.params.id,
    req.body.active,
  );
  return res.json({
    data,
    message: req.body.active ? 'Centro logístico ativado.' : 'Centro logístico desativado.',
  });
}
