// API NestJS como função do Netlify. O servidor vem de um arquivo único gerado
// por `pnpm --filter backend bundle:netlify`: o empacotador do Netlify não
// inclui as dependências instaladas pelo pnpm no backend.
import server from '../../dist/netlify/server.cjs';

const handler = server.createFetchHandler({
  basePath: '/api',
  apiKey: server.loadEnv().API_KEY,
});

export default (request) => handler.fetch(request);

export const config = { path: '/api/*' };
