import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { AuthService } from '../src/auth/auth.service';

/* Cabeçalho aceito como sessão do mentor; qualquer outro é recusado. */
export const asMentor = { authorization: 'Bearer valid' };

/* API com a sessão do mentor simulada, para os testes que não são de login. */
export async function createMentorApp(
  change: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
): Promise<INestApplication> {
  const builder = change(Test.createTestingModule({ imports: [AppModule] }));
  const app = (await builder.compile()).createNestApplication();
  await app.init();
  const session = { email: 'api-test@example.com', expiresAt: '2030-01-01T00:00:00.000Z' };
  jest
    .spyOn(app.get(AuthService), 'findSession')
    .mockImplementation(async (token) => (token === 'valid' ? session : null));
  return app;
}
