import { createHash, timingSafeEqual } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import inject, { type DispatchFunc, type InjectOptions } from 'light-my-request';
import { createApp } from './app.factory';

export { loadEnv } from './config/env';

// Executa a API NestJS dentro de uma função (Request → Response), sem abrir
// porta. A aplicação é montada na primeira requisição e reaproveitada.

type Options = {
  // Prefixo público da função, removido antes de chegar às rotas do Nest.
  basePath: string;
  // Só o servidor do frontend conhece a chave. Conferida antes de montar a
  // aplicação, para visitas indevidas não acordarem o banco.
  apiKey: string | undefined;
};

export type FetchHandler = {
  fetch(request: Request): Promise<Response>;
  close(): Promise<void>;
};

const digest = (value: string) => createHash('sha256').update(value).digest();

export function createFetchHandler({ basePath, apiKey }: Options): FetchHandler {
  if (!apiKey) {
    throw new Error('API_KEY é obrigatória para publicar a API como função.');
  }
  const expectedKey = digest(apiKey);
  let starting: Promise<INestApplication> | undefined;

  const getApp = () => {
    starting ??= createApp({ jsonLogs: true })
      .then((app) => app.init())
      .catch((error: unknown) => {
        // A próxima requisição tenta de novo.
        starting = undefined;
        throw error;
      });
    return starting;
  };

  return {
    async fetch(request) {
      const url = new URL(request.url);
      if (!url.pathname.startsWith(`${basePath}/`)) {
        return Response.json({ message: 'Not Found' }, { status: 404 });
      }
      if (!timingSafeEqual(digest(request.headers.get('x-api-key') ?? ''), expectedKey)) {
        return Response.json({ message: 'Unauthorized' }, { status: 401 });
      }

      const app = await getApp();
      const dispatch = app.getHttpAdapter().getInstance() as DispatchFunc;
      const result = await inject(dispatch, {
        method: request.method as InjectOptions['method'],
        url: url.pathname.slice(basePath.length) + url.search,
        headers: Object.fromEntries(request.headers),
        payload: request.body ? Buffer.from(await request.arrayBuffer()) : undefined,
      });

      const headers = new Headers();
      for (const [name, value] of Object.entries(result.headers)) {
        for (const item of [value].flat()) {
          if (item !== undefined) headers.append(name, String(item));
        }
      }
      // Estes status não aceitam corpo no construtor de Response.
      const empty = [204, 205, 304].includes(result.statusCode);
      return new Response(empty ? null : new Uint8Array(result.rawPayload), {
        status: result.statusCode,
        headers,
      });
    },

    async close() {
      await (await starting)?.close();
    },
  };
}
