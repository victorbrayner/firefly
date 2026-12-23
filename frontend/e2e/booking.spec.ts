import { expect, test, type Page } from '@playwright/test';
import { openSchedule } from './open-schedule';

// Os horários da mentoria vêm da API; a aula ainda é de demonstração e
// vive na memória da página.
test.beforeAll(({ browser }) => openSchedule(browser));
test.use({
  contextOptions: { reducedMotion: 'reduce' },
  // Cada teste vem de uma conexão, para não esbarrar no limite de tentativas.
  extraHTTPHeaders: async ({}, provide) => provide({ 'x-forwarded-for': randomIp() }),
});
const random = (max: number) => Math.floor(Math.random() * max);
const randomIp = () => `10.${random(256)}.${random(256)}.${random(256)}`;
// O aluno só pode ter uma mentoria marcada, então cada teste usa um e-mail novo.
const newEmail = () => `maria.${Date.now()}.${random(1e6)}@example.com`;

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });

async function chooseFirstSlot(page: Page) {
  await button(page, /^\d\d:\d\d/)
    .first()
    .click();
}
async function fillPerson(page: Page, email = newEmail()) {
  await page.getByLabel('Nome').fill('Maria Teste');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
}

/* Um horário dos últimos dias livres, contados do fim. Cada teste usa o seu dia, porque rodam
   ao mesmo tempo; o primeiro dia fica inteiro para o teste do teclado. */
async function chooseLateSlot(page: Page, fromEnd: number) {
  const days = button(page, /, \d+ horários?$/);
  await days.last().waitFor();
  await days.nth((await days.count()) - fromEnd).click();
  await chooseFirstSlot(page);
}
async function answerSession(page: Page) {
  await page.getByRole('radio', { name: 'Júnior' }).check();
  await page.getByRole('radio', { name: 'Sim' }).check();
  await page.getByLabel('Como você ficou sabendo destes encontros?').selectOption('LinkedIn');
}

test('books a free session, starting from the home page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Agendar mentoria grátis' }).click();
  await chooseLateSlot(page, 1);
  await button(page, 'Continuar').click();

  await button(page, 'Confirmar mentoria').click();
  await expect(page.getByText('Escreva o seu nome.')).toBeVisible();
  await expect(page.getByLabel('Nome')).toBeFocused();

  const email = newEmail();
  await fillPerson(page, email);
  await answerSession(page);
  await button(page, 'Confirmar mentoria').click();

  await expect(page.getByRole('heading', { name: 'Está marcado' })).toBeVisible();
  // O endereço continua valendo depois de recarregar.
  await page.reload();
  await expect(page.getByRole('link', { name: 'Entrar na sala do Google Meet' })).toHaveAttribute(
    'href',
    /^https:\/\/meet\.google\.com\//
  );

  // O e-mail, guardado pelo serviço de mentira, leva de volta ao encontro.
  await page.goto(`http://localhost:9000/emails?to=${encodeURIComponent(email)}`);
  await expect(page.getByText('Oi, Maria!')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Entrar na sala do Google Meet' })).toBeVisible();
  await page.getByRole('link', { name: 'Mude ou cancele' }).click();
  await expect(page.getByRole('heading', { name: 'Seu encontro' })).toBeVisible();

  // Muda o horário: o antigo volta para a agenda, e o e-mail novo vale para os dois.
  const facts = page.locator('[data-ui=facts]');
  await expect(facts).toContainText('Entrar na sala do Google Meet');
  const before = await facts.innerText();
  await page.getByRole('link', { name: 'Mudar horário' }).click();
  await chooseLateSlot(page, 1);
  await button(page, 'Confirmar novo horário').click();
  await expect(page.getByRole('heading', { name: 'Horário alterado' })).toBeVisible();
  await expect(facts).toContainText('Entrar na sala do Google Meet');
  expect(await facts.innerText()).not.toBe(before);
  await page.goto(`http://localhost:9000/emails?to=${encodeURIComponent(email)}`);
  await expect(page.getByText('O horário do nosso encontro mudou.')).toBeVisible();

  // Cancela: manter é a opção em destaque.
  await page.getByRole('link', { name: 'Mude ou cancele' }).click();
  await button(page, 'Cancelar encontro').click();
  await expect(page.getByRole('dialog').getByText('Manter encontro')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Seu encontro' })).toBeVisible();
  await button(page, 'Cancelar encontro').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar encontro' }).click();
  await expect(page.getByRole('heading', { name: 'Encontro cancelado' })).toBeVisible();
  await page.goto(`http://localhost:9000/emails?to=${encodeURIComponent(email)}`);
  await expect(page.getByText('Nosso encontro foi cancelado')).toBeVisible();
});

test('invites the slower of two students to pick again, keeping the answers', async ({
  page,
  browser,
}) => {
  const context = await browser.newContext();
  const other = await context.newPage();
  for (const student of [page, other]) {
    await student.goto('/agendar/mentoria');
    await chooseLateSlot(student, 3);
    await button(student, 'Continuar').click();
    await fillPerson(student);
    await answerSession(student);
  }
  await button(other, 'Confirmar mentoria').click();
  await expect(other.getByRole('heading', { name: 'Está marcado' })).toBeVisible();
  await context.close();

  await button(page, 'Confirmar mentoria').click();
  await expect(page.getByText('Esse horário acabou de ser ocupado.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Escolher outro horário' })).toBeVisible();
  // Sem o horário não há o que perder: sair não pergunta, e o que foi escrito continua.
  await page.getByRole('link', { name: /Firefly/ }).click();
  await page.getByRole('link', { name: 'Agendar mentoria grátis' }).click();
  await chooseLateSlot(page, 3);
  await button(page, 'Continuar').click();
  await expect(page.getByLabel('Nome')).toHaveValue('Maria Teste');
  await expect(page.getByRole('radio', { name: 'Júnior' })).toBeChecked();
  await button(page, 'Confirmar mentoria').click();
  await expect(page.getByRole('heading', { name: 'Está marcado' })).toBeVisible();
});

test('leaving is free once the session is booked', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Agendar mentoria grátis' }).click();
  await chooseLateSlot(page, 7);
  await button(page, 'Continuar').click();
  await fillPerson(page);
  await answerSession(page);
  await button(page, 'Confirmar mentoria').click();
  const booked = page.getByRole('heading', { name: 'Está marcado' });
  await expect(booked).toBeVisible();

  // Voltar não reabre o formulário já enviado: leva à escolha de horário, do zero.
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Quando vamos conversar?' })).toBeVisible();
  await expect(button(page, 'Continuar')).toBeHidden();
  await page.goForward();
  await expect(booked).toBeVisible();
  await page.getByRole('link', { name: /Firefly/ }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('refuses a second free session and says why', async ({ page }) => {
  const email = newEmail();
  for (const outcome of ['Está marcado', 'Você já tem uma mentoria grátis marcada']) {
    await page.goto('/agendar/mentoria');
    await chooseLateSlot(page, 5);
    await button(page, 'Continuar').click();
    await fillPerson(page, email);
    await answerSession(page);
    await button(page, 'Confirmar mentoria').click();
    await expect(page.getByRole('heading', { name: outcome })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Voltar ao início' }).click();
  await expect(page).toHaveURL('/');
});

test('books a lesson with Pix', async ({ page }) => {
  await page.goto('/agendar/aula');
  await button(page, /^2h/).click();
  await chooseFirstSlot(page);
  await button(page, 'Continuar').click();
  await fillPerson(page);
  await page.getByLabel('O que você quer aprender nesta aula?').fill('React');
  await button(page, 'Ir para o Pix').click();
  await expect(page.getByRole('heading', { name: 'Pague com Pix para confirmar' })).toBeVisible();
  await button(page, /Simular pagamento/).click();
  await expect(page.getByRole('heading', { name: 'Está marcado' })).toBeVisible();

  await page.getByRole('link', { name: 'Mudar ou cancelar' }).click();
  await button(page, 'Cancelar encontro').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar encontro' }).click();
  await expect(page.getByRole('link', { name: 'Agendar outro horário' })).toBeVisible();
});

test('has no sideways scroll on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/', '/agendar/mentoria', '/mentor', '/mentor/horarios', '/mentor/alunos']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(extra, path).toBeLessThanOrEqual(0);
  }
});

test('picks a real opening with the keyboard, up to the last released month', async ({ page }) => {
  await page.goto('/agendar/mentoria');
  const times = button(page, /^\d\d:\d\d/);
  await expect(times.first()).toHaveText(/^09:00.*Grátis/);
  await expect(times).toHaveCount(4);

  const days = button(page, /, 4 horários$/);
  await days.nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(days.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await times.nth(2).focus();
  await page.keyboard.press('Enter');
  await expect(times.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Continuar').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Conte um pouco sobre você' })).toBeVisible();
});
