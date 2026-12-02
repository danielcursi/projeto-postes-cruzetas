import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';

export async function listRegions({ includeInactive = false, search } = {}) {
  return prisma.region.findMany({
    where: {
      ...(includeInactive ? {} : { active: true }),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    },
    include: {
      _count: { select: { logisticCenters: true, counts: true } },
    },
    orderBy: { name: 'asc' },
  });
}

async function assertUniqueName(name, ignoreId) {
  const existing = await prisma.region.findFirst({
    where: {
      name: { equals: name, mode: 'insensitive' },
      ...(ignoreId ? { id: { not: ignoreId } } : {}),
    },
  });

  if (existing) {
    throw ApiError.conflict('Já existe uma região com este nome.', [
      { field: 'name', message: 'Nome já cadastrado.' },
    ]);
  }
}

export async function createRegion(data) {
  await assertUniqueName(data.name);
  return prisma.region.create({ data });
}

export async function updateRegion(id, data) {
  const region = await prisma.region.findUnique({ where: { id } });
  if (!region) throw ApiError.notFound('Região não encontrada.');

  if (data.name) await assertUniqueName(data.name, id);
  return prisma.region.update({ where: { id }, data });
}

export async function setRegionStatus(id, active) {
  const region = await prisma.region.findUnique({ where: { id } });
  if (!region) throw ApiError.notFound('Região não encontrada.');

  return prisma.region.update({ where: { id }, data: { active } });
}
