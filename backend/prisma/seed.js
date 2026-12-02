import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const INITIAL_MATERIALS = [
  { code: '231228', description: 'Poste 300/9', type: 'CONCRETO', category: 'POSTE' },
  { code: '231235', description: 'Poste 600/9', type: 'CONCRETO', category: 'POSTE' },
  { code: '231233', description: 'Poste 600/12', type: 'CONCRETO', category: 'POSTE' },
  { code: '231238', description: 'Poste 1000/12', type: 'CONCRETO', category: 'POSTE' },
  { code: '231248', description: 'Poste 1500/14', type: 'CONCRETO', category: 'POSTE' },
  { code: '231257', description: 'Cruzeta BECO', type: 'CONCRETO', category: 'CRUZETA' },
  { code: '231260', description: 'Cruzeta MEIO BECO', type: 'CONCRETO', category: 'CRUZETA' },
  { code: '231253', description: 'Cruzeta NORMAL', type: 'CONCRETO', category: 'CRUZETA' },
  { code: '231345', description: 'Poste 300/9', type: 'FIBRA', category: 'POSTE' },
  { code: '231351', description: 'Poste 600/12', type: 'FIBRA', category: 'POSTE' },
  { code: '231413', description: 'Poste 1000/12', type: 'FIBRA', category: 'POSTE' },
  { code: '231353', description: 'Cruzeta BECO', type: 'FIBRA', category: 'CRUZETA' },
  { code: '231342', description: 'Cruzeta MEIO BECO', type: 'FIBRA', category: 'CRUZETA' },
  { code: '231341', description: 'Cruzeta NORMAL', type: 'FIBRA', category: 'CRUZETA' },
  { code: '164943', description: 'Cruzeta RETA', type: 'FIBRA', category: 'CRUZETA' },
];

async function seedMaterials() {
  let created = 0;
  let preserved = 0;

  for (const material of INITIAL_MATERIALS) {
    const existing = await prisma.material.findUnique({ where: { code: material.code } });
    if (existing) {
      preserved += 1;
      continue;
    }

    await prisma.material.create({ data: material });
    created += 1;
  }

  console.log(`Materiais: ${created} criado(s), ${preserved} preservado(s).`);
}

async function seedAdmin() {
  const name = process.env.SEED_ADMIN_NAME?.trim() || 'Administrador';
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@postes.local').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!password) {
    console.log('Administrador: SEED_ADMIN_PASSWORD não definida; etapa ignorada.');
    return;
  }

  if (password.length < 10 || password.length > 72) {
    throw new Error('SEED_ADMIN_PASSWORD deve ter entre 10 e 72 caracteres.');
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error('SEED_ADMIN_PASSWORD deve conter letras e números.');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Administrador: ${email} já existe; nenhuma alteração feita.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: 'ADMIN',
      active: true,
      canViewReports: true,
      canExportReports: true,
    },
  });

  console.log(`Administrador criado: ${email}`);
}

async function main() {
  await seedMaterials();
  await seedAdmin();
}

main()
  .catch((error) => {
    console.error('Falha no seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
