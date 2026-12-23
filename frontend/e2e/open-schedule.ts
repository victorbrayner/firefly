import { expect, type Browser } from '@playwright/test';
import { signIn } from './sign-in';

const apiUrl = process.env.API_URL || 'http://localhost:8000';

/* Deixa horários livres para o aluno: dias úteis das 9h às 11h no mês que vem. Pode rodar
   mais de uma vez. O sábado e o último mês ficam para os testes do mentor. */
export async function openSchedule(browser: Browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page);
  const token = (await context.cookies()).find(({ name }) => name === 'mentor_session')!.value;
  const headers = { authorization: `Bearer ${token}` };
  const ranges = [{ start: '09:00', end: '11:00' }];
  for (const weekday of [1, 2, 3, 4, 5]) {
    const saved = await context.request.put(`${apiUrl}/availability/${weekday}`, {
      headers,
      data: { ranges },
    });
    expect(saved.ok()).toBeTruthy();
  }
  const today = new Date(Date.now() - 3 * 3_600_000);
  const next = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1));
  const released = await context.request.post(`${apiUrl}/releases`, {
    headers,
    data: { month: next.toISOString().slice(0, 7) },
  });
  expect(released.ok()).toBeTruthy();
  await context.close();
}
