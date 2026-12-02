import prisma from '../config/prisma.js';
import env from '../config/env.js';
import { parseDateOnly, todayInTimezone } from '../utils/dates.js';
import { serializeCount } from './countService.js';

const latestSelect = {
  id: true,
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
  createdBy: { select: { id: true, name: true, email: true } },
  _count: { select: { items: true } },
};

export async function getDashboard(user) {
  const today = parseDateOnly(todayInTimezone(env.timezone));

  const [
    totalCounts,
    todayCounts,
    totalLogisticCenters,
    activeLogisticCenters,
    totalCities,
    activeCities,
    activeMaterials,
    latestCounts,
  ] = await Promise.all([
    prisma.count.count(),
    prisma.count.count({ where: { countDate: today } }),
    prisma.logisticCenter.count(),
    prisma.logisticCenter.count({ where: { active: true } }),
    prisma.city.count(),
    prisma.city.count({ where: { active: true } }),
    prisma.material.count({ where: { active: true } }),
    prisma.count.findMany({
      select: latestSelect,
      orderBy: [{ createdAt: 'desc' }],
      take: 6,
    }),
  ]);

  return {
    user: {
      name: user.name,
      role: user.role,
    },
    summary: {
      totalCounts,
      todayCounts,
      totalLogisticCenters,
      activeLogisticCenters,
      totalCities,
      activeCities,
      activeMaterials,
    },
    latestCounts: latestCounts.map(serializeCount),
    generatedAt: new Date(),
  };
}
