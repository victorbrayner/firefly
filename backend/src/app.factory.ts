import { ConsoleLogger, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ENV, type Env } from './config/env';

// Montagem única da aplicação, usada pelo servidor (main.ts) e pela função
// do Netlify (serverless.ts).
export async function createApp(options: { jsonLogs: boolean }): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, {
    // Logs em JSON (uma linha por evento) para agregadores.
    logger: new ConsoleLogger({ json: options.jsonLogs }),
    // Sem isto o Nest encerra o processo quando a montagem falha.
    abortOnError: false,
  });
  const env = app.get<Env>(ENV);
  app.enableCors({ origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()) });
  return app;
}
