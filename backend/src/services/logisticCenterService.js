import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';

const include = {
  region: { select: { id: true, name: true, active: true } },
  _count: { select: { cities: true, counts: true } },
};

export async function listLogisticCenters({
  includeInactive = false,
  regionId,
  search,
} = {}) {
  return prisma.logisticCenter.findMany({
    where: {
      ...(includeInactive ? {} : { active: true }),
      ...(regionId ? { regionId } : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    },
    include,
    orderBy: [{ region: { name: 'asc' } }, { name: 'asc' }],
  });
}

async function getRegion(regionId, { requireActive = false } = {}) {
  const region = await prisma.region.findUnique({ where: { id: regionId } });
  if (!region) {
    throw ApiError.badRequest('A região informada não existe.', [
      { field: 'regionId', message: 'Região inválida.' },
    ]);
  }
  if (requireActive && !region.active) {
    throw ApiError.badRequest('A região selecionada está inativa.', [
      { field: 'regionId', message: 'Selecione uma região ativa.' },
    ]);
  }
  return region;
}

async function assertUniqueName(regionId, name, ignoreId) {
  const existing = await prisma.logisticCenter.findFirst({
    where: {
      regionId,
      name: { equals: name, mode: 'insensitive' },
      ...(ignoreId ? { id: { not: ignoreId } } : {}),
    },
  });

  if (existing) {
    throw ApiError.conflict(
      'Já existe um centro logístico com este nome nesta região.',
      [{ field: 'name', message: 'Nome já cadastrado nesta região.' }],
    );
  }
}

export async function createLogisticCenter(data) {
  await getRegion(data.regionId, { requireActive: true });
  await assertUniqueName(data.regionId, data.name);

  return prisma.logisticCenter.create({ data, include });
}

export async function updateLogisticCenter(id, data) {
  const current = await prisma.logisticCenter.findUnique({ where: { id } });
  if (!current) throw ApiError.notFound('Centro logístico não encontrado.');

  const regionId = data.regionId ?? current.regionId;
  if (data.regionId) await getRegion(regionId);

  await assertUniqueName(regionId, data.name ?? current.name, id);
  return prisma.logisticCenter.update({ where: { id }, data, include });
}

export async function setLogisticCenterStatus(id, active) {
  const current = await prisma.logisticCenter.findUnique({ where: { id } });
  if (!current) throw ApiError.notFound('Centro logístico não encontrado.');

  return prisma.logisticCenter.update({ where: { id }, data: { active }, include });
}
