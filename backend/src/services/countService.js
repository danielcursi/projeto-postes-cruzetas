import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';
import { formatDateOnly, parseDateOnly } from '../utils/dates.js';
import { getPagination, paginationMeta } from '../utils/pagination.js';

const userSelect = { id: true, name: true, email: true };

const listSelect = {
  id: true,
  clientRequestId: true,
  countDate: true,
  responsible: true,
  regionId: true,
  logisticCenterId: true,
  cityId: true,
  regionNameSnapshot: true,
  logisticCenterNameSnapshot: true,
  cityNameSnapshot: true,
  createdAt: true,
  updatedAt: true,
  createdBy: { select: userSelect },
  _count: { select: { items: true } },
};

const detailSelect = {
  ...listSelect,
  items: {
    select: {
      id: true,
      materialId: true,
      materialCodeSnapshot: true,
      materialDescriptionSnapshot: true,
      materialTypeSnapshot: true,
      materialCategorySnapshot: true,
      quantity: true,
    },
    orderBy: [
      { materialTypeSnapshot: 'asc' },
      { materialCategorySnapshot: 'asc' },
      { materialCodeSnapshot: 'asc' },
    ],
  },
};

export function serializeCount(count) {
  if (!count) return null;

  return {
    id: count.id,
    clientRequestId: count.clientRequestId,
    countDate: formatDateOnly(count.countDate),
    responsible: count.responsible,
    region: { id: count.regionId, name: count.regionNameSnapshot },
    logisticCenter: {
      id: count.logisticCenterId,
      name: count.logisticCenterNameSnapshot,
    },
    city: { id: count.cityId, name: count.cityNameSnapshot },
    createdBy: count.createdBy,
    itemsCount: count._count?.items ?? count.items?.length ?? 0,
    createdAt: count.createdAt,
    updatedAt: count.updatedAt,
    ...(count.items
      ? {
          items: count.items.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            material: {
              id: item.materialId,
              code: item.materialCodeSnapshot,
              description: item.materialDescriptionSnapshot,
              type: item.materialTypeSnapshot,
              category: item.materialCategorySnapshot,
            },
          })),
        }
      : {}),
  };
}

function buildDateWhere(query) {
  if (query.date && (query.startDate || query.endDate)) {
    throw ApiError.badRequest(
      'Use uma data específica ou um período, não os dois simultaneamente.',
    );
  }

  if (query.date) return { equals: parseDateOnly(query.date, 'data') };

  const where = {};
  let start;
  let end;

  if (query.startDate) start = parseDateOnly(query.startDate, 'data inicial');
  if (query.endDate) end = parseDateOnly(query.endDate, 'data final');

  if (start && end && start > end) {
    throw ApiError.badRequest('A data inicial não pode ser posterior à data final.');
  }

  if (start) where.gte = start;
  if (end) where.lte = end;
  return Object.keys(where).length ? where : undefined;
}

export function buildCountWhere(query) {
  const countDate = buildDateWhere(query);

  return {
    ...(countDate ? { countDate } : {}),
    ...(query.regionId ? { regionId: query.regionId } : {}),
    ...(query.logisticCenterId
      ? { logisticCenterId: query.logisticCenterId }
      : {}),
    ...(query.cityId ? { cityId: query.cityId } : {}),
    ...(query.responsible
      ? { responsible: { contains: query.responsible, mode: 'insensitive' } }
      : {}),
  };
}

export async function listCounts(query) {
  const { page, limit, skip } = getPagination(query);
  const where = buildCountWhere(query);

  const [counts, total] = await Promise.all([
    prisma.count.findMany({
      where,
      select: listSelect,
      orderBy: [{ countDate: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.count.count({ where }),
  ]);

  return {
    data: counts.map(serializeCount),
    pagination: paginationMeta(total, page, limit),
  };
}

export async function getCountById(id) {
  const count = await prisma.count.findUnique({
    where: { id },
    select: detailSelect,
  });

  if (!count) throw ApiError.notFound('Contagem não encontrada.');
  return serializeCount(count);
}

async function resolveLocation(regionId, logisticCenterId, cityId) {
  const [region, center, city] = await Promise.all([
    prisma.region.findUnique({ where: { id: regionId } }),
    prisma.logisticCenter.findUnique({ where: { id: logisticCenterId } }),
    prisma.city.findUnique({ where: { id: cityId } }),
  ]);

  if (!region) {
    throw ApiError.badRequest('A região informada não existe.', [
      { field: 'regionId', message: 'Região inválida.' },
    ]);
  }
  if (!center) {
    throw ApiError.badRequest('O centro logístico informado não existe.', [
      { field: 'logisticCenterId', message: 'Centro logístico inválido.' },
    ]);
  }
  if (!city) {
    throw ApiError.badRequest('A cidade informada não existe.', [
      { field: 'cityId', message: 'Cidade inválida.' },
    ]);
  }

  if (!region.active) {
    throw ApiError.badRequest('A região selecionada está inativa.', [
      { field: 'regionId', message: 'Região inativa.' },
    ]);
  }
  if (!center.active) {
    throw ApiError.badRequest('O centro logístico selecionado está inativo.', [
      { field: 'logisticCenterId', message: 'Centro logístico inativo.' },
    ]);
  }
  if (!city.active) {
    throw ApiError.badRequest('A cidade selecionada está inativa.', [
      { field: 'cityId', message: 'Cidade inativa.' },
    ]);
  }

  if (center.regionId !== region.id) {
    throw ApiError.badRequest(
      'O centro logístico selecionado não pertence à região informada.',
      [{ field: 'logisticCenterId', message: 'Centro não pertence à região.' }],
    );
  }

  if (city.logisticCenterId !== center.id) {
    throw ApiError.badRequest(
      'A cidade selecionada não pertence ao centro logístico informado.',
      [{ field: 'cityId', message: 'Cidade não pertence ao centro logístico.' }],
    );
  }

  return { region, center, city };
}

async function findExistingRequest(clientRequestId, userId) {
  const existing = await prisma.count.findUnique({
    where: { clientRequestId },
    select: { id: true, createdById: true },
  });

  if (!existing) return null;
  if (existing.createdById !== userId) {
    throw ApiError.conflict(
      'Este identificador de envio já foi utilizado. Recarregue o formulário.',
      undefined,
      'DUPLICATE_REQUEST',
    );
  }

  return getCountById(existing.id);
}

export async function createCount(data, user) {
  const duplicate = await findExistingRequest(data.clientRequestId, user.id);
  if (duplicate) return { count: duplicate, duplicate: true };

  const { region, center, city } = await resolveLocation(
    data.regionId,
    data.logisticCenterId,
    data.cityId,
  );

  const activeMaterials = await prisma.material.findMany({
    where: { active: true },
    orderBy: [{ type: 'asc' }, { category: 'asc' }, { code: 'asc' }],
  });

  if (activeMaterials.length === 0) {
    throw ApiError.conflict(
      'Não há materiais ativos cadastrados. Procure o administrador.',
      undefined,
      'NO_ACTIVE_MATERIALS',
    );
  }

  const activeById = new Map(activeMaterials.map((material) => [material.id, material]));
  const receivedIds = new Set(data.items.map((item) => item.materialId));
  const missing = activeMaterials.filter((material) => !receivedIds.has(material.id));
  const unknown = data.items.filter((item) => !activeById.has(item.materialId));

  if (unknown.length > 0) {
    throw ApiError.badRequest(
      'A contagem contém materiais inativos ou inexistentes. Atualize a página.',
      unknown.map((item) => ({
        field: `items.${item.materialId}`,
        message: 'Material inválido para uma nova contagem.',
      })),
    );
  }

  if (missing.length > 0) {
    throw ApiError.badRequest(
      `Preencha a quantidade de todos os ${activeMaterials.length} materiais ativos.`,
      missing.map((material) => ({
        field: `items.${material.id}`,
        message: `Quantidade de ${material.code} não informada.`,
      })),
    );
  }

  const quantities = new Map(
    data.items.map((item) => [item.materialId, item.quantity]),
  );

  try {
    const created = await prisma.count.create({
      data: {
        clientRequestId: data.clientRequestId,
        countDate: parseDateOnly(data.countDate, 'data da contagem'),
        responsible: data.responsible,
        regionId: region.id,
        logisticCenterId: center.id,
        cityId: city.id,
        createdById: user.id,
        regionNameSnapshot: region.name,
        logisticCenterNameSnapshot: center.name,
        cityNameSnapshot: city.name,
        items: {
          create: activeMaterials.map((material) => ({
            materialId: material.id,
            materialCodeSnapshot: material.code,
            materialDescriptionSnapshot: material.description,
            materialTypeSnapshot: material.type,
            materialCategorySnapshot: material.category,
            quantity: quantities.get(material.id),
          })),
        },
      },
      select: { id: true },
    });

    return { count: await getCountById(created.id), duplicate: false };
  } catch (error) {
    if (error?.code === 'P2002') {
      const existing = await findExistingRequest(data.clientRequestId, user.id);
      if (existing) return { count: existing, duplicate: true };
    }
    throw error;
  }
}
