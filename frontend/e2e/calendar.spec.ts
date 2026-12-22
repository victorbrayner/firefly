import { expect, test } from '@playwright/test';
import { signIn } from './sign-in';

test('reads the calendar and creates, moves and removes a meeting', async ({ page }) => {
  await signIn(page);
  await page.goto('/mentor/google');
  await expect(page.getByRole('listitem').filter({ hasText: /14:00 às 15:30/ })).toBeVisible();

  await page.getByRole('button', { name: 'Criar encontro de teste' }).click();
  await expect(page.getByText('Encontro de teste criado.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir a sala' })).toHaveAttribute(
    'href',
    /^https:\/\/meet\.google\.com\//
  );

  await page.getByRole('button', { name: 'Mudar para 1 hora depois' }).click();
  await expect(page.getByText('Encontro mudado para 1 hora depois.')).toBeVisible();
  await page.getByRole('button', { name: 'Apagar' }).click();
  await expect(page.getByText('Encontro de teste apagado.')).toBeVisible();
});
