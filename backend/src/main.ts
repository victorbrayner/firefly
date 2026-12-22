import { createApp } from './app.factory';
import { ENV, type Env } from './config/env';

async function bootstrap() {
  const app = await createApp({ jsonLogs: process.env.NODE_ENV === 'production' });
  app.enableShutdownHooks();
  await app.listen(app.get<Env>(ENV).PORT);
}
void bootstrap();
