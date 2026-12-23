import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { openSchedule } from './open-schedule';
import { signIn } from './sign-in';

const apiUrl = process.env.API_URL || 'http://localhost:8000';
// O navegador e o teste podem chegar ao Google de mentira por endereços diferentes.
const googleUrl = process.env.GOOGLE_URL || 'http://localhost:9000';

test.beforeAll(({ browser }) => openSchedule(browser));
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('shows a booked session, warns when its event is deleted, and cancels it', async ({
  page,
  request,
}) => {
  const { starts } = await (await request.get(`${apiUrl}/openings`)).json();
  const book = async (id: string, name: string, email: string, start: string) => {
    const answers = {
      stage: 'Júnior',
      firstTime: true,
      source: 'YouTube',
      motivation: 'Virar dev',
    };
    const headers = { 'x-student-ip': id };
    const data = { id, name, email, start, answers };
    const booked = await request.post(`${apiUrl}/meetings`, { headers, data });
    expect(booked.ok()).toBeTruthy();
  };
  // Os últimos horários livres: os outros testes usam os primeiros de cada dia. Com um encontro
  // antes, o deste teste aparece sempre na lista, nunca no destaque.
  const before = randomUUID();
  await book(before, 'Caio Antes', `caio.${before}@example.com`, starts.at(-2));
  const id = randomUUID();
  const name = `Bia ${id.replace(/[^a-f]/g, '')}`;
  const email = `bia.${id}@example.com`;
  await book(id, name, email, starts.at(-1));

  await signIn(page);
  const cancel = page.getByRole('button', { name: `Cancelar o encontro com ${name}` });
  const item = page.getByRole('listitem').filter({ has: cancel });
  await item.getByText('Ver respostas').click();
  await expect(item.getByText('Virar dev')).toBeVisible();
  await expect(item.getByText('foi apagado')).toHaveCount(0);

  await request.delete(`${googleUrl}/calendars/primary/events/${id.replaceAll('-', '')}`);
  await page.reload();
  await expect(item.getByText('O evento foi apagado da sua Google Agenda.')).toBeVisible();

  await cancel.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Manter encontro' }).click();
  await expect(cancel).toBeVisible();
  await cancel.click();
  await dialog.getByRole('button', { name: 'Cancelar encontro' }).click();
  await expect(cancel).toHaveCount(0);
  await expect(page.getByText(`${name} recebeu um e-mail avisando`)).toBeVisible();

  await page.goto(`http://localhost:9000/emails?to=${encodeURIComponent(email)}`);
  await expect(page.getByText('precisei cancelar o nosso encontro')).toBeVisible();
  await page.goto(`/encontro/${id}`);
  await expect(page.getByRole('heading', { name: 'Encontro cancelado' })).toBeVisible();
  await request.delete(`${apiUrl}/meetings/${before}`);
});
