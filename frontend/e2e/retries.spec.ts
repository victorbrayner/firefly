import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { Client } from 'pg';
import { openSchedule } from './open-schedule';

const apiUrl = process.env.API_URL || 'http://localhost:8000';
const db = new Client({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:dev@localhost:5432/postgres',
});
const id = randomUUID();
const email = `eva.${id}@example.com`;

test.beforeAll(async ({ browser }) => {
  // O login liga a agenda, sem a qual nada é criado.
  await openSchedule(browser);
  await db.connect();
  // Marcado há um tempo, quando o Google estava fora do ar.
  const start = Date.UTC(2090, 0, 1) + Math.floor(Math.random() * 5_000_000) * 60_000;
  await db.query(
    `INSERT INTO meetings (id, starts_at, ends_at, name, email, answers, emailed_at, updated_at)
     VALUES ($1, $2, $3, 'Eva Teste', $4, $5, now(), now() - interval '1 hour')`,
    [
      id,
      new Date(start),
      new Date(start + 1_800_000),
      email,
      { stage: 'Júnior', firstTime: true, source: 'YouTube' },
    ]
  );
});
test.afterAll(async () => {
  await db.query('DELETE FROM meetings WHERE id = $1', [id]);
  await db.end();
});

test('the student gets the link as soon as the room exists', async ({ page, request }) => {
  await page.goto(`/encontro/${id}`);
  await expect(page.getByText('O link ainda não ficou pronto')).toBeVisible();
  expect((await request.post(`${apiUrl}/tasks/run`)).status()).toBe(204);
  await page.reload();
  const room = page.getByRole('link', { name: 'Entrar na sala do Google Meet' });
  await expect(room).toBeVisible();
  await page.goto(`http://localhost:9000/emails?to=${encodeURIComponent(email)}`);
  await expect(page.getByText('A sala do nosso encontro está pronta.')).toBeVisible();
  await expect(room).toBeVisible();
});
