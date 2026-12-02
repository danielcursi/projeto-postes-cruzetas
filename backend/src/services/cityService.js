import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';

const include = {
  logisticCenter: {
    select: {
      id: true,
      name: true,
      active: true,
      region: { select: { id: true, name: true, active: true } },
    },
  },
  _count: { select: { counts: true } },
};

export async function listCities({
  includeInactive = false,
  logisticCenterId,
  regionId,
  search,
} = {}) {
  return prisma.city.findMany({
    where: {
      ...(includeInactive ? {} : { active: true }),
      ...(logisticCenterId ? { logisticCenterId } : {}),
      ...(regionId ? { logisticCenter: { regionId } } : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    },
    include,
    orderBy: [{ logisticCenter: { name: 'asc' } }, { name: 'asc' }],
  });
}

async function getLogisticCenter(id, { requireActive = false } = {}) {
  const center = await prisma.logisticCenter.findUnique({ where: { id } });
  if (!center) {
    throw ApiError.badRequest('O centro logístico informado não existe.', [
      { field: 'logisticCenterId', message: 'Centro logístico inválido.' },
    ]);
  }
  if (requireActive && !center.active) {
    throw ApiError.badRequest('O centro logístico selecionado está inativo.', [
      { field: 'logisticCenterId', message: 'Selecione um centro logístico ativo.' },
    ]);
  }
  return center;
}

async function assertUniqueName(logisticCenterId, name, ignoreId) {
  const existing = await prisma.city.findFirst({
    where: {
      logisticCenterId,
      name: { equals: name, mode: 'insensitive' },
      ...(ignoreId ? { id: { not: ignoreId } } : {}),
    },
  });

  if (existing) {
    throw ApiError.conflict('Já existe uma cidade com este nome neste centro logístico.', [
      { field: 'name', message: 'Nome já cadastrado neste centro logístico.' },
    ]);
  }
}

export async function createCity(data) {
  await getLogisticCenter(data.logisticCenterId, { requireActive: true });
  await assertUniqueName(data.logisticCenterId, data.name);

  return prisma.city.create({ data, include });
}

export async function updateCity(id, data) {
  const current = await prisma.city.findUnique({ where: { id } });
  if (!current) throw ApiError.notFound('Cidade não encontrada.');

  const logisticCenterId = data.logisticCenterId ?? current.logisticCenterId;
  if (data.logisticCenterId) await getLogisticCenter(logisticCenterId);

  await assertUniqueName(logisticCenterId, data.name ?? current.name, id);
  return prisma.city.update({ where: { id }, data, include });
}

export async function setCityStatus(id, active) {
  const current = await prisma.city.findUnique({ where: { id } });
  if (!current) throw ApiError.notFound('Cidade não encontrada.');

  return prisma.city.update({ where: { id }, data: { active }, include });
}
