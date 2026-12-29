import { expect, test, type Page } from '@playwright/test';
import { openSchedule } from './open-schedule';

// Sair no meio do agendamento da mentoria. Nenhum destes testes gasta o primeiro dia livre.
test.beforeAll(({ browser }) => openSchedule(browser));
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const logo = (page: Page) => page.getByRole('link', { name: /Firefly/ });
const chosen = (page: Page) => button(page, /^10:00/);
const home = (page: Page) => page.getByRole('heading', { name: /Uma pequena luz/ });
const picker = (page: Page) => page.getByRole('heading', { name: 'Quando vamos conversar?' });
const form = (page: Page) => page.getByRole('heading', { name: 'Conte um pouco sobre você' });

/* Chega como um aluno: da página inicial, para o voltar ter aonde ir. */
async function openPicker(page: Page) {
  await page.goto('/');
  await page.getByRole('link', { name: 'Agendar mentoria grátis' }).click();
  await expect(chosen(page)).toBeVisible();
}
async function choose(page: Page) {
  await openPicker(page);
  await chosen(page).click();
}
async function openForm(page: Page) {
  await choose(page);
  await button(page, 'Continuar').click();
  await expect(form(page)).toBeVisible();
  await page.getByLabel('Nome').fill('Maria Teste');
}

test('leaving is free before a time is chosen', async ({ page }) => {
  await openPicker(page);
  await logo(page).click();
  await expect(home(page)).toBeVisible();
  await page.goBack();
  await expect(picker(page)).toBeVisible();
  await page.goBack();
  await expect(home(page)).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('a link asks first; Enter and Esc keep the student on the page', async ({ page }) => {
  await choose(page);
  const dialog = page.getByRole('dialog', { name: 'Sair sem agendar?' });
  for (const key of ['Enter', 'Escape']) {
    await logo(page).click();
    await expect(dialog.getByRole('button', { name: 'Continuar agendando' })).toBeFocused();
    await page.keyboard.press(key);
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/agendar\/mentoria$/);
    await expect(chosen(page)).toHaveAttribute('aria-pressed', 'true');
  }
  await logo(page).click();
  await button(page, 'Sair sem agendar').click();
  await expect(home(page)).toBeVisible();
});

test('the back button asks every time, and leaves when told to', async ({ page }) => {
  await choose(page);
  const dialog = page.getByRole('dialog', { name: 'Sair sem agendar?' });
  for (let i = 0; i < 2; i++) {
    await page.goBack();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/agendar\/mentoria$/);
    await expect(chosen(page)).toHaveAttribute('aria-pressed', 'true');
  }
  await page.goBack();
  await button(page, 'Sair sem agendar').click();
  await expect(home(page)).toBeVisible();
  await expect(page).toHaveURL('/');
});

test('going back from the form to the times keeps the time and the answers', async ({ page }) => {
  await openForm(page);
  const back = [
    () => page.goBack(),
    () => page.getByRole('link', { name: 'Trocar horário' }).click(),
  ];
  for (const step of back) {
    await step();
    await expect(picker(page)).toBeVisible();
    await expect(chosen(page)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('dialog')).toBeHidden();
    await button(page, 'Continuar').click();
    await expect(page.getByLabel('Nome')).toHaveValue('Maria Teste');
  }
});

test('leaving from the form asks, and staying keeps what was typed', async ({ page }) => {
  await openForm(page);
  await logo(page).click();
  await button(page, 'Continuar agendando').click();
  await expect(form(page)).toBeVisible();
  await expect(page.getByLabel('Nome')).toHaveValue('Maria Teste');

  // Voltar uma etapa não pergunta; sair do agendamento, sim.
  await page.goBack();
  await expect(chosen(page)).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await expect(page.getByRole('dialog', { name: 'Sair sem agendar?' })).toBeVisible();
});

test('closing the tab in the middle makes the browser ask', async ({ page }) => {
  await openForm(page);
  const asked = page.waitForEvent('dialog');
  await page.close({ runBeforeUnload: true });
  const dialog = await asked;
  expect(dialog.type()).toBe('beforeunload');
  await dialog.dismiss();
  await expect(page.getByLabel('Nome')).toHaveValue('Maria Teste');
});

test('reloading keeps the time and the answers', async ({ page }) => {
  await openForm(page);
  const summary = page.getByRole('complementary');
  const before = await summary.innerText();
  page.on('dialog', (dialog) => void dialog.accept());
  await page.reload();
  await expect(page.getByLabel('Nome')).toHaveValue('Maria Teste');
  expect(await summary.innerText()).toBe(before);

  // No calendário, volta ao dia do horário escolhido, que não é o primeiro.
  await page.getByRole('link', { name: 'Trocar horário' }).click();
  const day = button(page, /, \d+ horários?$/).last();
  await day.click();
  await button(page, /^\d\d:\d\d/)
    .first()
    .click();
  await page.reload();
  await expect(day).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, /^\d\d:\d\d/).first()).toHaveAttribute('aria-pressed', 'true');
});
