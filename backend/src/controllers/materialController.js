import * as materialService from '../services/materialService.js';

export async function list(req, res) {
  const includeInactive =
    req.user.role === 'ADMIN' && Boolean(req.validatedQuery?.includeInactive);
  const data = await materialService.listMaterials({
    includeInactive,
    type: req.validatedQuery?.type,
    category: req.validatedQuery?.category,
    search: req.validatedQuery?.search,
  });
  return res.json({ data });
}

export async function create(req, res) {
  const data = await materialService.createMaterial(req.body);
  return res.status(201).json({ data, message: 'Material criado com sucesso.' });
}

export async function update(req, res) {
  const data = await materialService.updateMaterial(req.params.id, req.body);
  return res.json({ data, message: 'Material atualizado com sucesso.' });
}

export async function setStatus(req, res) {
  const data = await materialService.setMaterialStatus(req.params.id, req.body.active);
  return res.json({
    data,
    message: req.body.active ? 'Material ativado.' : 'Material desativado.',
  });
}
