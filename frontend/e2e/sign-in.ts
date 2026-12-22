import { expect, type Page } from '@playwright/test';

/* Entra pelo Google de mentira (e2e/fake-google). */
export async function signIn(page: Page, choice = 'Entrar como mentor') {
  await page.goto('/mentor');
  await page.getByRole('button', { name: 'Entrar com o Google' }).click();
  await page.getByRole('link', { name: choice }).click();
  if (choice === 'Entrar como mentor') await expect(page).toHaveURL('/mentor');
}
