import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';

const ORDER = [{ type: 'asc' }, { category: 'asc' }, { code: 'asc' }];

export async function listMaterials({
  includeInactive = false,
  type,
  category,
  search,
} = {}) {
  return prisma.material.findMany({
    where: {
      ...(includeInactive ? {} : { active: true }),
      ...(type ? { type } : {}),
      ...(category ? { category } : {}),
      ...(search
        ? {
            OR: [
              { code: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    orderBy: ORDER,
  });
}

async function assertUniqueCode(code, ignoreId) {
  const existing = await prisma.material.findFirst({
    where: {
      code: { equals: code, mode: 'insensitive' },
      ...(ignoreId ? { id: { not: ignoreId } } : {}),
    },
  });

  if (existing) {
    throw ApiError.conflict('Já existe um material com este código.', [
      { field: 'code', message: 'Código já cadastrado.' },
    ]);
  }
}

export async function createMaterial(data) {
  await assertUniqueCode(data.code);
  return prisma.material.create({ data });
}

export async function updateMaterial(id, data) {
  const material = await prisma.material.findUnique({ where: { id } });
  if (!material) throw ApiError.notFound('Material não encontrado.');

  if (data.code && data.code !== material.code) {
    await assertUniqueCode(data.code, id);
  }

  return prisma.material.update({ where: { id }, data });
}

export async function setMaterialStatus(id, active) {
  const material = await prisma.material.findUnique({ where: { id } });
  if (!material) throw ApiError.notFound('Material não encontrado.');

  return prisma.material.update({ where: { id }, data: { active } });
}
