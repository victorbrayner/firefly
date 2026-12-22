import { test, expect } from '@playwright/test';

const apiUrl = process.env.API_URL || 'http://localhost:8000';

test('backend health returns ok', async ({ request }) => {
  const health = await request.get(`${apiUrl}/health`);
  expect(health.ok()).toBeTruthy();
  await expect(health.json()).resolves.toEqual({ status: 'ok' });
});

test('a note created through the API is listed on the page', async ({ page, request }) => {
  const title = `Nota via API ${Date.now()}`;
  const created = await request.post(`${apiUrl}/notes`, { data: { title } });
  expect(created.status()).toBe(201);

  await page.goto('/notas');
  await expect(page.getByRole('heading', { name: 'Notas' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: title })).toBeVisible();
});

test('a note created through the form appears in the list', async ({ page }) => {
  const title = `Nota via formulário ${Date.now()}`;

  await page.goto('/notas');
  await page.getByLabel('Título').fill(title);
  await page.getByRole('button', { name: 'Adicionar' }).click();

  await expect(page.getByRole('listitem').filter({ hasText: title })).toBeVisible();
});
