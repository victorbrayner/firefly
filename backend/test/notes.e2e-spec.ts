import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NoteListSchema, NoteSchema } from 'contracts';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// Requer Postgres com migrations aplicadas (docker compose ou pnpm db:migrate).
describe('Notes (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.note.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /notes creates a note that GET /notes returns', async () => {
    const created = await request(app.getHttpServer())
      .post('/notes')
      .send({ title: '  Comprar café  ' })
      .expect(201);

    const note = NoteSchema.parse(created.body);
    expect(note.title).toBe('Comprar café');

    const listed = await request(app.getHttpServer()).get('/notes').expect(200);
    expect(NoteListSchema.parse(listed.body)).toEqual([note]);
  });

  it('POST /notes rejects an invalid body with 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/notes')
      .send({ title: '' })
      .expect(400);

    expect(response.body).toMatchObject({ message: 'Validation failed' });
  });
});
