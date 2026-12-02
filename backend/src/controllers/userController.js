import * as userService from '../services/userService.js';

export async function list(req, res) {
  const data = await userService.listUsers(req.validatedQuery?.search);
  return res.json({ data });
}

export async function create(req, res) {
  const data = await userService.createUser(req.body);
  return res.status(201).json({ data, message: 'Usuário criado com sucesso.' });
}

export async function update(req, res) {
  const data = await userService.updateUser(req.params.id, req.body, req.user.id);
  return res.json({ data, message: 'Usuário atualizado com sucesso.' });
}

export async function setStatus(req, res) {
  const data = await userService.setUserStatus(
    req.params.id,
    req.body.active,
    req.user.id,
  );
  return res.json({
    data,
    message: req.body.active ? 'Usuário ativado.' : 'Usuário desativado.',
  });
}
