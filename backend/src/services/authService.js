import bcrypt from 'bcrypt';
import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';
import { publicUser } from '../middlewares/auth.js';

const BCRYPT_ROUNDS = 12;

export async function login(email, password) {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    throw ApiError.unauthorized('E-mail ou senha inválidos.');
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw ApiError.unauthorized('E-mail ou senha inválidos.');
  }

  if (!user.active) {
    throw ApiError.forbidden('Sua conta está desativada. Procure o administrador.');
  }

  return publicUser(user);
}

export async function findAuthenticatedUser(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.unauthorized();
  if (!user.active) throw ApiError.forbidden('Sua conta está desativada.');
  return publicUser(user);
}

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.unauthorized();

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw ApiError.badRequest('A senha atual informada está incorreta.', [
      { field: 'currentPassword', message: 'Senha atual incorreta.' },
    ]);
  }

  const samePassword = await bcrypt.compare(newPassword, user.passwordHash);
  if (samePassword) {
    throw ApiError.badRequest('A nova senha deve ser diferente da senha atual.', [
      { field: 'newPassword', message: 'Escolha uma senha diferente.' },
    ]);
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  return { message: 'Senha alterada com sucesso.' };
}

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}
