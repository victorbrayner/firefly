import { test, expect } from '@playwright/test';

const apiUrl = process.env.API_URL || 'http://localhost:8000';

test('backend health returns ok', async ({ request }) => {
  const health = await request.get(`${apiUrl}/health`);
  expect(health.ok()).toBeTruthy();
  await expect(health.json()).resolves.toEqual({ status: 'ok' });
});

test('no page can be framed, or run code from elsewhere', async ({ page }) => {
  const blocked: string[] = [];
  page.on('console', (message) => {
    if (/Content Security Policy/.test(message.text())) blocked.push(message.text());
  });
  for (const path of ['/', '/privacidade', '/mentor/entrar', '/agendar/mentoria']) {
    const headers = (await page.goto(path))!.headers();
    expect(headers['content-security-policy'], path).toContain("frame-ancestors 'none'");
    expect(headers['referrer-policy'], path).toBe('same-origin');
    expect(headers, path).not.toHaveProperty('x-powered-by');
    await page.waitForLoadState('networkidle');
  }
  expect(blocked).toEqual([]);
});

test('the footer opens the privacy page without leaving the current one', async ({ page }) => {
  await page.goto('/');
  const opened = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'Privacidade' }).click();
  await expect((await opened).getByRole('heading', { name: 'Privacidade' })).toBeVisible();
  await expect(page).toHaveURL('/');
});
