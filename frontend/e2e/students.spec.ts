import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { Client } from 'pg';
import { openSchedule } from './open-schedule';
import { signIn } from './sign-in';

const db = new Client({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:dev@localhost:5432/postgres',
});
const [past, next] = [randomUUID(), randomUUID()];
const email = `lia.${past}@example.com`;
const starts: Date[] = [];
const answers = { stage: 'Júnior', firstTime: true, source: 'YouTube' };

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeAll(async ({ browser }) => {
  await openSchedule(browser);
  await db.connect();
  // Instantes sorteados, para não cruzar com outros testes.
  const shift = Math.floor(Math.random() * 5_000_000) * 60_000;
  for (const [id, year] of [
    [past, 2011],
    [next, 2070],
  ] as const) {
    const start = Date.UTC(year, 0, 1) + shift;
    starts.push(new Date(start));
    await db.query(
      `INSERT INTO meetings (id, starts_at, ends_at, name, email, answers, emailed_at, meet_link)
       VALUES ($1, $2, $3, 'Lia Teste', $4, $5, now(), 'https://meet.google.com/abc')`,
      [id, new Date(start), new Date(start + 1_800_000), email, answers]
    );
  }
});
test.afterAll(async () => {
  // Sem nome nem e-mail, só o horário ainda diz quais eram.
  await db.query('DELETE FROM meetings WHERE starts_at = ANY($1)', [starts]);
  await db.end();
});

test('erases a student who asked for it, after confirming', async ({ page }) => {
  await signIn(page);
  await page.goto('/mentor/alunos');
  const field = page.getByLabel('E-mail do aluno');
  const search = page.getByRole('button', { name: 'Procurar' });
  await field.fill('lia');
  await search.click();
  await expect(page.getByText('Digite um e-mail completo')).toBeVisible();

  await field.fill(email.toUpperCase());
  await search.click();
  const dialog = page.getByRole('dialog', { name: 'Apagar os dados de Lia Teste?' });
  await expect(dialog).toContainText('2 encontros');
  await expect(dialog).toContainText('será cancelado');
  await dialog.getByRole('button', { name: 'Manter dados' }).click();
  await expect(dialog).toBeHidden();

  await search.click();
  await dialog.getByRole('button', { name: 'Apagar para sempre' }).click();
  await expect(page.getByText('Os dados de Lia Teste foram apagados.')).toBeVisible();
  await field.fill(email);
  await search.click();
  await expect(page.getByText('Não há nenhum dado guardado com este e-mail.')).toBeVisible();

  // O link que a pessoa recebeu não abre mais nada, mas o cancelamento foi avisado.
  await page.goto(`/encontro/${next}`);
  await expect(page.getByText('Lia')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Entrar na sala do Google Meet' })).toHaveCount(0);
  await page.goto(`http://localhost:9000/emails?to=${encodeURIComponent(email)}`);
  await expect(page.getByText(/cancel/i).first()).toBeVisible();
});
