import { PrismaClient } from '@prisma/client';
import env from './env.js';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__controlePostesPrisma ||
  new PrismaClient({
    log: env.isProduction ? ['error'] : ['warn', 'error'],
  });

if (!env.isProduction) {
  globalForPrisma.__controlePostesPrisma = prisma;
}

export default prisma;
