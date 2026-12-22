import { test, expect } from '@playwright/test';

const apiUrl = process.env.API_URL || 'http://localhost:8000';

test('backend health returns ok', async ({ request }) => {
  const health = await request.get(`${apiUrl}/health`);
  expect(health.ok()).toBeTruthy();
  await expect(health.json()).resolves.toEqual({ status: 'ok' });
});

test('the footer opens the privacy page without leaving the current one', async ({ page }) => {
  await page.goto('/');
  const opened = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'Privacidade' }).click();
  await expect((await opened).getByRole('heading', { name: 'Privacidade' })).toBeVisible();
  await expect(page).toHaveURL('/');
});
