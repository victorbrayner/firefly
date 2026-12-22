import { ConsoleLogger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ENV, type Env } from './config/env';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // Em produção, logs em JSON (uma linha por evento) para agregadores.
    logger: new ConsoleLogger({ json: process.env.NODE_ENV === 'production' }),
  });
  const env = app.get<Env>(ENV);

  app.enableCors({ origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()) });
  app.enableShutdownHooks();

  await app.listen(env.PORT);
}
void bootstrap();
