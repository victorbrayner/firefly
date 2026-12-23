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

test('keeps blocked days after reloading, joins neighbours and opens them again', async ({
  page,
}) => {
  await page.goto('/mentor/horarios');
  const block = page.getByRole('button', { name: 'Bloquear', exact: true });
  const unblocks = page.getByRole('button', { name: /^Desbloquear/ });
  // Restos de uma execução interrompida.
  for (let left = await unblocks.count(); left > 0; left--) {
    await unblocks.first().click();
    await expect(unblocks).toHaveCount(left - 1);
  }
  await block.click();
  await expect(page.getByText('Escolha o dia que você quer bloquear.')).toBeVisible();

  const inDays = (days: number) =>
    new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel('Dia', { exact: true }).fill(inDays(200));
  await page.getByLabel('Até (opcional)').fill(inDays(202));
  await block.click();
  await expect(unblocks).toHaveCount(1);
  const name = await unblocks.getAttribute('aria-label');
  await page.reload();
  await expect(page.getByRole('button', { name: name! })).toBeVisible();

  await page.getByLabel('Dia', { exact: true }).fill(inDays(203));
  await block.click();
  await expect(page.getByRole('button', { name: name! })).toHaveCount(0);
  await expect(unblocks).toHaveCount(1);

  await unblocks.click();
  await expect(unblocks).toHaveCount(0);
  await page.reload();
  await expect(block).toBeVisible();
  await expect(unblocks).toHaveCount(0);
});

test('releases a month only after confirming', async ({ page }) => {
  await page.goto('/mentor/horarios');
  const months = page.locator('section', {
    has: page.getByRole('heading', { name: 'Meses da agenda' }),
  });
  const last = months.getByRole('listitem').last();
  // Um mês liberado não fecha: no banco local, uma execução anterior pode já tê-lo aberto.
  if (await last.getByRole('button').count()) {
    await last.getByRole('button', { name: /^Liberar/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('fica pública na hora');
    await dialog.getByRole('button', { name: 'Agora não' }).click();
    await expect(last).toContainText('Fechado');

    await last.getByRole('button', { name: /^Liberar/ }).click();
    await dialog.getByRole('button', { name: 'Liberar mês' }).click();
    await expect(last).toContainText('Aberto para agendamentos');
  }
  await page.reload();
  await expect(last).toContainText('Aberto para agendamentos');
  await expect(last.getByRole('button')).toHaveCount(0);
});

test('remembers the theme', async ({ page }) => {
  await page.goto('/mentor');
  await page.getByRole('button', { name: /escuro/i }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
