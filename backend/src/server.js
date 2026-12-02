import createApp from './app.js';
import env from './config/env.js';
import prisma from './config/prisma.js';

const app = createApp();
let server;
let shuttingDown = false;

async function start() {
  await prisma.$connect();

  server = app.listen(env.port, () => {
    console.log('');
    console.log('  Controle de Postes e Cruzetas — API');
    console.log(`  Ambiente: ${env.nodeEnv}`);
    console.log(`  Endereço: http://localhost:${env.port}`);
    console.log(`  Health:   http://localhost:${env.port}/api/health`);
    console.log('');
  });

  server.on('error', (error) => {
    console.error('Falha ao iniciar o servidor:', error);
    process.exitCode = 1;
  });
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${signal} recebido. Encerrando o servidor...`);

  const forceTimer = setTimeout(() => {
    console.error('Encerramento forçado após 10 segundos.');
    process.exit(1);
  }, 10_000);
  forceTimer.unref();

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  await prisma.$disconnect();
  clearTimeout(forceTimer);
  console.log('Servidor encerrado.');
  process.exit(0);
}

start().catch(async (error) => {
  console.error('Não foi possível conectar ao banco de dados ou iniciar a API.');
  console.error(error.message);
  await prisma.$disconnect().catch(() => {});
  process.exit(1);
});

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('Promessa não tratada:', reason);
});
