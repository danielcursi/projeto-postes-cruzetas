import * as countService from '../services/countService.js';

export async function create(req, res) {
  const result = await countService.createCount(req.body, req.user);
  return res.status(result.duplicate ? 200 : 201).json({
    data: result.count,
    duplicate: result.duplicate,
    message: result.duplicate
      ? 'Esta contagem já havia sido registrada.'
      : 'Contagem registrada com sucesso.',
  });
}

export async function list(req, res) {
  const result = await countService.listCounts(req.validatedQuery);
  return res.json(result);
}

export async function detail(req, res) {
  const data = await countService.getCountById(req.params.id);
  return res.json({ data });
}
