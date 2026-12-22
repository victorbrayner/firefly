import { test, expect } from '@playwright/test';

const apiUrl = process.env.API_URL || 'http://localhost:8000';

test('backend health returns ok', async ({ request }) => {
  const health = await request.get(`${apiUrl}/health`);
  expect(health.ok()).toBeTruthy();
  await expect(health.json()).resolves.toEqual({ status: 'ok' });
});
