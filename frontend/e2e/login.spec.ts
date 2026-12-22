import { expect, test } from '@playwright/test';
import { signIn } from './sign-in';

const areas = ['', '/horarios', '/alunos', '/precos', '/relatorios'];

for (const area of areas) {
  test(`/mentor${area} asks for the login`, async ({ page }) => {
    await page.goto(`/mentor${area}`);
    await expect(page).toHaveURL('/mentor/entrar');
    await expect(page.getByRole('navigation', { name: 'Área do mentor' })).toHaveCount(0);
  });
}

test('keeps the mentor signed in until signing out', async ({ page, context }) => {
  await signIn(page);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page).toHaveURL('/mentor');
  const cookie = (await context.cookies()).find(({ name }) => name === 'mentor_session');
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax' });

  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL('/mentor/entrar');
  // O token antigo não volta a valer, mesmo se alguém o tiver guardado.
  await context.addCookies([cookie!]);
  await page.goto('/mentor');
  await expect(page).toHaveURL('/mentor/entrar');
});

for (const [choice, message] of [
  ['Entrar com outra conta', /não tem acesso à área do mentor/],
  ['Entrar sem liberar a agenda', /Faltou liberar o acesso à Google Agenda/],
  ['Cancelar', /saiu da tela do Google/],
] as const) {
  test(`explains the refusal: ${choice}`, async ({ page }) => {
    await signIn(page, choice);
    await expect(page.getByRole('alert').filter({ hasText: message })).toBeVisible();
    await page.goto('/mentor');
    await expect(page).toHaveURL(/\/mentor\/entrar$/);
  });
}
