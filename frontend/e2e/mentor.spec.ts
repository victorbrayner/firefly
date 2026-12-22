import { expect, test } from '@playwright/test';
import { signIn } from './sign-in';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(({ page }) => signIn(page));

test('marks attendance and undoes it', async ({ page }) => {
  await page.goto('/mentor');
  const pending = page.locator('section', { hasText: 'Quem compareceu?' });
  await expect(page.getByText('2 presenças para marcar')).toBeAttached();
  await pending.getByRole('button', { name: 'Faltou' }).first().click();
  await expect(page.getByText('1 presença para marcar')).toBeAttached();
  await pending.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByText('2 presenças para marcar')).toBeAttached();
});

test('keeps the week after reloading, and never saves a wrong range', async ({ page }) => {
  await page.goto('/mentor/horarios');
  const saturday = page.locator('section', { has: page.getByRole('heading', { name: 'Sábado' }) });
  const removes = saturday.getByRole('button', { name: /Remover faixa/ });
  while (await removes.count()) await removes.first().click();
  await saturday.getByRole('button', { name: 'Adicionar faixa' }).click();
  const end = saturday.getByLabel('Fim, Sábado');
  await end.selectOption('11:30');
  await expect(saturday.getByText('Salvo.')).toBeVisible();

  await end.selectOption('08:00');
  await expect(saturday.getByText('O fim precisa ser depois do início.')).toBeVisible();
  await expect(saturday.getByText(/só é salvo depois da correção/)).toBeVisible();
  await page.reload();
  await expect(end).toHaveValue('11:30');

  await removes.click();
  await expect(saturday.getByText('Salvo.')).toBeVisible();
  await page.reload();
  await expect(saturday.getByText('Sem atendimento.')).toBeVisible();
});

test('refuses to block without a date, then blocks a period', async ({ page }) => {
  await page.goto('/mentor/horarios');
  const block = page.getByRole('button', { name: 'Bloquear', exact: true });
  await block.click();
  await expect(page.getByText('Escolha o dia que você quer bloquear.')).toBeVisible();
  const inDays = (days: number) =>
    new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel('Dia', { exact: true }).fill(inDays(10));
  await page.getByLabel('Até (opcional)').fill(inDays(12));
  await block.click();
  await expect(page.getByRole('button', { name: /^Desbloquear/ })).toBeVisible();
});

test('remembers the theme', async ({ page }) => {
  await page.goto('/mentor');
  await page.getByRole('button', { name: /escuro/i }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
