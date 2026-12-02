import prisma from '../config/prisma.js';
import ApiError from '../utils/ApiError.js';
import { formatDateOnly, parseDateOnly } from '../utils/dates.js';

const reportCountSelect = {
  id: true,
  countDate: true,
  responsible: true,
  createdAt: true,
  regionId: true,
  logisticCenterId: true,
  cityId: true,
  regionNameSnapshot: true,
  logisticCenterNameSnapshot: true,
  cityNameSnapshot: true,
  createdBy: { select: { name: true, email: true } },
  items: {
    select: {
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

export function formatDateBR(dateString) {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
}

function buildWhere(filters) {
  let start;
  let end;

  if (filters.startDate) start = parseDateOnly(filters.startDate, 'data inicial');
  if (filters.endDate) end = parseDateOnly(filters.endDate, 'data final');

  if (start && end && start > end) {
    throw ApiError.badRequest('A data inicial não pode ser posterior à data final.', [
      { field: 'startDate', message: 'Data inicial posterior à data final.' },
    ]);
  }

  return {
    ...(start || end
      ? { countDate: { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } }
      : {}),
    ...(filters.regionId ? { regionId: filters.regionId } : {}),
    ...(filters.logisticCenterId
      ? { logisticCenterId: filters.logisticCenterId }
      : {}),
    ...(filters.cityId ? { cityId: filters.cityId } : {}),
  };
}

function groupItems(items) {
  const result = {
    CONCRETO: { POSTE: [], CRUZETA: [] },
    FIBRA: { POSTE: [], CRUZETA: [] },
  };

  for (const item of items) {
    result[item.materialTypeSnapshot][item.materialCategorySnapshot].push({
      materialId: item.materialId,
      code: item.materialCodeSnapshot,
      description: item.materialDescriptionSnapshot,
      quantity: item.quantity,
    });
  }

  return result;
}

function sumItems(items) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

function buildPeriodLabel(startDate, endDate) {
  if (startDate && endDate) {
    return startDate === endDate
      ? formatDateBR(startDate)
      : `${formatDateBR(startDate)} até ${formatDateBR(endDate)}`;
  }
  if (startDate) return `A partir de ${formatDateBR(startDate)}`;
  if (endDate) return `Até ${formatDateBR(endDate)}`;
  return 'Todo o período';
}

async function getFilterLabels(filters) {
  const [region, center, city] = await Promise.all([
    filters.regionId
      ? prisma.region.findUnique({
          where: { id: filters.regionId },
          select: { id: true, name: true },
        })
      : null,
    filters.logisticCenterId
      ? prisma.logisticCenter.findUnique({
          where: { id: filters.logisticCenterId },
          select: { id: true, name: true },
        })
      : null,
    filters.cityId
      ? prisma.city.findUnique({
          where: { id: filters.cityId },
          select: { id: true, name: true },
        })
      : null,
  ]);

  if (filters.regionId && !region) {
    throw ApiError.badRequest('A região selecionada não existe.');
  }
  if (filters.logisticCenterId && !center) {
    throw ApiError.badRequest('O centro logístico selecionado não existe.');
  }
  if (filters.cityId && !city) {
    throw ApiError.badRequest('A cidade selecionada não existe.');
  }

  return {
    region: region || null,
    logisticCenter: center || null,
    city: city || null,
  };
}

export async function buildHistoryReport(filters) {
  const where = buildWhere(filters);
  const selected = await getFilterLabels(filters);
  const counts = await prisma.count.findMany({
    where,
    select: reportCountSelect,
    orderBy: [{ countDate: 'desc' }, { createdAt: 'desc' }],
  });

  const centerGroups = new Map();
  const allMaterialCodes = new Set();
  const allCenterIds = new Set();
  const allCityIds = new Set();
  let totalUnits = 0;

  for (const count of counts) {
    totalUnits += sumItems(count.items);

    for (const item of count.items) {
      allMaterialCodes.add(item.materialCodeSnapshot);
    }
    allCenterIds.add(count.logisticCenterId);
    allCityIds.add(count.cityId);

    const centerKey = `${count.logisticCenterId}::${count.logisticCenterNameSnapshot}`;
    if (!centerGroups.has(centerKey)) {
      centerGroups.set(centerKey, {
        id: count.logisticCenterId,
        name: count.logisticCenterNameSnapshot,
        cities: new Map(),
      });
    }

    const centerGroup = centerGroups.get(centerKey);
    const cityKey = `${count.cityId}::${count.cityNameSnapshot}`;
    if (!centerGroup.cities.has(cityKey)) {
      centerGroup.cities.set(cityKey, {
        id: count.cityId,
        name: count.cityNameSnapshot,
        counts: [],
      });
    }

    const cityGroup = centerGroup.cities.get(cityKey);
    cityGroup.counts.push({
      id: count.id,
      countDate: formatDateOnly(count.countDate),
      responsible: count.responsible,
      createdAt: count.createdAt,
      registeredBy: count.createdBy,
      regionName: count.regionNameSnapshot,
      logisticCenterName: count.logisticCenterNameSnapshot,
      cityName: count.cityNameSnapshot,
      items: groupItems(count.items),
      groupTotals: {
        concretoPostes: {
          items: count.items.filter(
            (item) =>
              item.materialTypeSnapshot === 'CONCRETO' &&
              item.materialCategorySnapshot === 'POSTE',
          ).length,
          units: count.items
            .filter(
              (item) =>
                item.materialTypeSnapshot === 'CONCRETO' &&
                item.materialCategorySnapshot === 'POSTE',
            )
            .reduce((sum, item) => sum + item.quantity, 0),
        },
        concretoCruzetas: {
          items: count.items.filter(
            (item) =>
              item.materialTypeSnapshot === 'CONCRETO' &&
              item.materialCategorySnapshot === 'CRUZETA',
          ).length,
          units: count.items
            .filter(
              (item) =>
                item.materialTypeSnapshot === 'CONCRETO' &&
                item.materialCategorySnapshot === 'CRUZETA',
            )
            .reduce((sum, item) => sum + item.quantity, 0),
        },
        fibraPostes: {
          items: count.items.filter(
            (item) =>
              item.materialTypeSnapshot === 'FIBRA' &&
              item.materialCategorySnapshot === 'POSTE',
          ).length,
          units: count.items
            .filter(
              (item) =>
                item.materialTypeSnapshot === 'FIBRA' &&
                item.materialCategorySnapshot === 'POSTE',
            )
            .reduce((sum, item) => sum + item.quantity, 0),
        },
        fibraCruzetas: {
          items: count.items.filter(
            (item) =>
              item.materialTypeSnapshot === 'FIBRA' &&
              item.materialCategorySnapshot === 'CRUZETA',
          ).length,
          units: count.items
            .filter(
              (item) =>
                item.materialTypeSnapshot === 'FIBRA' &&
                item.materialCategorySnapshot === 'CRUZETA',
            )
            .reduce((sum, item) => sum + item.quantity, 0),
        },
        totalUnits: sumItems(count.items),
      },
    });
  }

  const groups = [...centerGroups.values()]
    .map((center) => ({
      ...center,
      cities: [...center.cities.values()]
        .map((city) => ({
          ...city,
          counts: city.counts.sort(
            (a, b) =>
              b.countDate.localeCompare(a.countDate) ||
              new Date(b.createdAt) - new Date(a.createdAt),
          ),
        }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  const periodLabel = buildPeriodLabel(filters.startDate, filters.endDate);

  return {
    generatedAt: new Date(),
    filters: {
      startDate: filters.startDate || null,
      endDate: filters.endDate || null,
      periodLabel,
      region: selected.region,
      logisticCenter: selected.logisticCenter,
      city: selected.city,
      labels: {
        region: selected.region?.name || 'Todas',
        logisticCenter: selected.logisticCenter?.name || 'Todos',
        city: selected.city?.name || 'Todas',
      },
    },
    summary: {
      totalCounts: counts.length,
      totalCenters: allCenterIds.size,
      totalCities: allCityIds.size,
      totalMaterials: allMaterialCodes.size,
      totalUnits,
    },
    groups,
  };
}

export function buildReportFileName(report) {
  const { startDate, endDate } = report.filters;
  let period = 'completo';

  if (startDate && endDate) {
    period = startDate === endDate ? startDate : `${startDate}_a_${endDate}`;
  } else if (startDate) {
    period = `a_partir_de_${startDate}`;
  } else if (endDate) {
    period = `ate_${endDate}`;
  }

  return `Relatorio_Contagem_Materiais_${period.replace(/[^0-9A-Za-z_-]/g, '')}.xlsx`;
}
