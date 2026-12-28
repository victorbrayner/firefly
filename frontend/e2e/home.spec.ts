import { expect, test, type Page } from '@playwright/test';
import { openSchedule } from './open-schedule';

test.beforeAll(({ browser }) => openSchedule(browser));

test.describe('without animations', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('takes a real opening straight to the form', async ({ page }) => {
    await page.goto('/');
    const slot = page.getByRole('button', { name: /Mentoria de 30 minutos/ }).first();
    const [, day, time] = (await slot.innerText()).match(/^(.+), (\d\d:\d\d)/)!;
    await expect(page.getByText(`O próximo horário grátis é ${day.toLowerCase()}`)).toBeVisible();
    await slot.click();
    await expect(page.getByRole('heading', { name: 'Conte um pouco sobre você' })).toBeVisible();
    await expect(page.getByRole('main')).toContainText(day);
    await expect(page.getByRole('main')).toContainText(time);
  });

  test('offers the lesson by e-mail and nothing that is paid', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Combine por e-mail' })).toHaveAttribute(
      'href',
      /^mailto:/
    );
    // Quem não tem programa de e-mail no aparelho copia o endereço.
    const lesson = page.getByRole('article').filter({ hasText: 'Aula particular' });
    await expect(lesson.getByRole('link', { name: /@/ })).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/premium|pix|R\$/i);
    for (const path of ['/agendar/aula', '/agendar/pix'])
      expect((await page.goto(path))?.status(), path).toBe(404);
  });

  test('has an image to be shared', async ({ page }) => {
    await page.goto('/');
    const url = await page.locator('meta[property="og:image"]').getAttribute('content');
    const image = await page.goto(new URL(url!).pathname);
    expect(image?.headers()['content-type']).toBe('image/png');
  });
});

/* Conta os voos do vaga-lume desde que a página abriu. */
async function countFlights(page: Page) {
  await page.addInitScript(() => {
    const counter = window as unknown as { flights: number };
    counter.flights = 0;
    new MutationObserver((changes) => {
      for (const { addedNodes } of changes)
        for (const node of addedNodes)
          if (node instanceof Element && node.matches('.flyer')) counter.flights++;
    }).observe(document, { childList: true, subtree: true });
  });
  return () => page.evaluate(() => (window as unknown as { flights: number }).flights);
}

test('the firefly lands once, and does not fly again on the way back', async ({ page }) => {
  const flights = await countFlights(page);
  await page.goto('/');
  await expect.poll(flights).toBe(1);
  await expect(page.locator('.flyer')).toHaveCount(0);
  await page.getByRole('link', { name: 'Agendar mentoria grátis' }).click();
  await page.getByRole('link', { name: /Firefly/ }).click();
  await expect(page.getByRole('heading', { name: /Uma pequena luz/ })).toBeVisible();
  // Mais do que a espera antes do primeiro voo.
  await page.waitForTimeout(1000);
  expect(await flights()).toBe(1);
});

test('the firefly stays put for who prefers less motion', async ({ page }) => {
  const flights = await countFlights(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.waitForTimeout(1000);
  expect(await flights()).toBe(0);
});
