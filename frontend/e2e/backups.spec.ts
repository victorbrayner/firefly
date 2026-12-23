import { expect, test } from '@playwright/test';
import { Client } from 'pg';
import { signIn } from './sign-in';

const apiUrl = process.env.API_URL || 'http://localhost:8000';
const googleUrl = process.env.GOOGLE_URL || 'http://localhost:9000';
const db = new Client({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:dev@localhost:5432/postgres',
});

test.beforeAll(async () => {
  await db.connect();
  // A cópia de hoje e a autorização podem ter ficado de outro teste.
  await db.query('DELETE FROM backups');
  await db.query('DELETE FROM google_accounts');
});
test.afterAll(() => db.end());

test('the mentor allows Google Drive and the daily copy starts', async ({ page, request }) => {
  const alert = page.getByRole('alert').filter({ hasText: 'cópias de segurança' });
  await signIn(page, 'Entrar sem liberar o Drive');
  await expect(page).toHaveURL('/mentor');
  await expect(alert).toContainText('estão desligadas');
  await alert.getByRole('button', { name: 'Permitir no Google' }).click();
  await page.getByRole('link', { name: 'Entrar como mentor' }).click();
  await expect(page).toHaveURL('/mentor');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(alert).toHaveCount(0);

  expect((await request.post(`${apiUrl}/tasks/run`)).status()).toBe(204);
  const { files } = await (await request.get(`${googleUrl}/drive/v3/files`)).json();
  expect(files).toContainEqual(
    expect.objectContaining({ name: expect.stringMatching(/^firefly-\d{4}-\d\d-\d\d\.sql\.gz$/) })
  );
});
