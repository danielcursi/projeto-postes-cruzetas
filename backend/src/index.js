import createApp from './app.js';

// Entrypoint serverless do Vercel: exporta o app sem abrir uma porta.
// O servidor HTTP local continua sendo iniciado por src/server.js.
const app = createApp();

export default app;
