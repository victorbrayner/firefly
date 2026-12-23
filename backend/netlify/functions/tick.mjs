// Tarefas de horário: a cada 30 minutos, para o banco dormir entre elas (ADR 0014).
// O Netlify só a agenda em produção; o script de publicação a chama uma vez.
import server from '../../dist/netlify/server.cjs';

const apiKey = server.loadEnv().API_KEY;
const handler = server.createFetchHandler({ basePath: '/api', apiKey });

export default async () => {
  const request = new Request('https://firefly.internal/api/tasks/run', {
    method: 'POST',
    headers: { 'x-api-key': apiKey },
  });
  const { ok, status } = await handler.fetch(request);
  if (!ok) throw new Error(`As tarefas responderam ${status}.`);
};

export const config = { schedule: '*/30 * * * *' };
