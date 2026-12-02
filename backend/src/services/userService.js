import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';
import { hashPassword } from './authService.js';

const publicSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  canViewReports: true,
  canExportReports: true,
  createdAt: true,
  updatedAt: true,
};

async function countActiveAdmins() {
  return prisma.user.count({ where: { role: 'ADMIN', active: true } });
}

export async function listUsers(search) {
  const users = await prisma.user.findMany({
    where: search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : undefined,
    select: publicSelect,
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
  });

  return users;
}

function normalizePermissions(canViewReports, canExportReports) {
  let view = Boolean(canViewReports);
  let exportReports = Boolean(canExportReports);

  if (exportReports) view = true;
  if (!view) exportReports = false;

  return { canViewReports: view, canExportReports: exportReports };
}

export async function createUser(data) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw ApiError.conflict('Já existe um usuário com este e-mail.', [
      { field: 'email', message: 'E-mail já cadastrado.' },
    ]);
  }

  const passwordHash = await hashPassword(data.password);
  const { password: _password, ...rest } = data;
  const permissions = normalizePermissions(
    rest.canViewReports,
    rest.canExportReports,
  );

  const user = await prisma.user.create({
    data: { ...rest, ...permissions, passwordHash },
    select: publicSelect,
  });

  return user;
}

export async function updateUser(id, data, requesterId) {
  const current = await prisma.user.findUnique({ where: { id } });
  if (!current) throw ApiError.notFound('Usuário não encontrado.');

  const nextRole = data.role ?? current.role;
  const nextActive = data.active ?? current.active;

  if (id === requesterId) {
    if (data.active === false) {
      throw ApiError.badRequest('Você não pode desativar a própria conta.');
    }
    if (data.role && data.role !== 'ADMIN') {
      throw ApiError.badRequest('Você não pode remover seu próprio perfil de administrador.');
    }
  }

  const removedActiveAdmin =
    current.role === 'ADMIN' &&
    current.active &&
    (nextRole !== 'ADMIN' || nextActive === false);

  if (removedActiveAdmin && (await countActiveAdmins()) <= 1) {
    throw ApiError.badRequest(
      'O sistema precisa manter pelo menos um administrador ativo.',
    );
  }

  if (data.email && data.email !== current.email) {
    const emailInUse = await prisma.user.findUnique({ where: { email: data.email } });
    if (emailInUse) {
      throw ApiError.conflict('Já existe um usuário com este e-mail.', [
        { field: 'email', message: 'E-mail já cadastrado.' },
      ]);
    }
  }

  const updateData = { ...data };
  delete updateData.password;

  let nextCanView = data.canViewReports ?? current.canViewReports;
  let nextCanExport = data.canExportReports ?? current.canExportReports;

  // Revogar a consulta remove a exportação, mesmo que ela estivesse ativa.
  if (data.canViewReports === false && data.canExportReports === undefined) {
    nextCanExport = false;
  }
  // Conceder a exportação concede também a consulta necessária para acessá-la.
  if (data.canExportReports === true && data.canViewReports === undefined) {
    nextCanView = true;
  }

  const permissions = normalizePermissions(nextCanView, nextCanExport);
  updateData.canViewReports = permissions.canViewReports;
  updateData.canExportReports = permissions.canExportReports;

  if (data.password) {
    updateData.passwordHash = await hashPassword(data.password);
  }

  const user = await prisma.user.update({
    where: { id },
    data: updateData,
    select: publicSelect,
  });

  return user;
}

export async function setUserStatus(id, active, requesterId) {
  const current = await prisma.user.findUnique({ where: { id } });
  if (!current) throw ApiError.notFound('Usuário não encontrado.');

  if (id === requesterId && !active) {
    throw ApiError.badRequest('Você não pode desativar a própria conta.');
  }

  if (current.role === 'ADMIN' && current.active && !active) {
    if ((await countActiveAdmins()) <= 1) {
      throw ApiError.badRequest(
        'O sistema precisa manter pelo menos um administrador ativo.',
      );
    }
  }

  return prisma.user.update({
    where: { id },
    data: { active },
    select: publicSelect,
  });
}


