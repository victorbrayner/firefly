import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { Client } from 'pg';
import { openSchedule } from './open-schedule';
import { signIn } from './sign-in';

const apiUrl = process.env.API_URL || 'http://localhost:8000';
const db = new Client({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:dev@localhost:5432/postgres',
});
const id = randomUUID();
const email = `davi.${id}@example.com`;
const name = `Davi ${id.replace(/[^a-f]/g, '')}`;
const answers = { stage: 'Júnior', firstTime: true, source: 'YouTube' };

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeAll(async ({ browser }) => {
  await openSchedule(browser);
  await db.connect();
  // Dois encontros antigos, em um instante sorteado para não cruzar com outros.
  const first = Date.UTC(2001, 0, 1) + Math.floor(Math.random() * 5_000_000) * 60_000;
  for (const start of [first, first + 86_400_000])
    await db.query(
      `INSERT INTO meetings (id, starts_at, ends_at, name, email, answers)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), new Date(start), new Date(start + 1_800_000), name, email, answers]
    );
});
test.afterAll(async () => {
  await db.query('DELETE FROM meetings WHERE email = $1', [email]);
  await db.end();
});

test('marks missed sessions, pauses the student and releases them', async ({ page, request }) => {
  const { starts } = await (await request.get(`${apiUrl}/openings`)).json();
  /* O que o site responde a esta pessoa quando ela tenta agendar. */
  const book = () =>
    request.post(`${apiUrl}/meetings`, {
      headers: { 'x-student-ip': id },
      data: { id, name, email, start: starts.at(-3), answers },
    });
  await signIn(page);
  const menu = page.getByRole('navigation', { name: 'Área do mentor' });
  const toMark = async () =>
    Number((await menu.getByText(/para marcar/).textContent())?.match(/\d+/)?.[0]);
  const missed = page.getByRole('button', { name: `${name} faltou` });
  const undo = page.getByRole('button', { name: `Desfazer a marcação de ${name}` });
  const release = page.getByRole('button', { name: `Liberar ${name}` });
  await expect(missed).toHaveCount(2);
  const before = await toMark();

  await missed.first().click();
  await expect(undo).toHaveCount(1);
  await expect(release).toHaveCount(0);
  await missed.first().click();
  await expect(release).toBeVisible();
  await expect(page.getByText(`${name} está em pausa`)).toBeVisible();
  expect((await book()).status()).toBe(409);

  // Desfazer continua possível depois de reabrir a página, e o menu acompanha.
  await page.reload();
  await page.getByText(/^Marcadas nos últimos 7 dias/).click();
  await undo.first().click();
  await expect(release).toHaveCount(0);
  await expect(missed).toHaveCount(1);
  await expect.poll(toMark).toBe(before - 1);

  await missed.click();
  await release.click();
  await expect(page.getByText(`${name} já pode agendar de novo.`)).toBeVisible();
  await expect(release).toHaveCount(0);
  expect((await book()).ok()).toBeTruthy();
});
