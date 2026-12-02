import * as authService from '../services/authService.js';
import { clearSession, issueSession, publicUser } from '../middlewares/auth.js';

export async function login(req, res) {
  const user = await authService.login(req.body.email, req.body.password);
  issueSession(res, user);
  return res.json({ data: publicUser(user), message: 'Login realizado com sucesso.' });
}

export async function logout(_req, res) {
  clearSession(res);
  return res.json({ message: 'Sessão encerrada.' });
}

export async function me(req, res) {
  const user = await authService.findAuthenticatedUser(req.user.id);
  return res.json({ data: user });
}

export async function changePassword(req, res) {
  const result = await authService.changePassword(
    req.user.id,
    req.body.currentPassword,
    req.body.newPassword,
  );
  return res.json(result);
}
