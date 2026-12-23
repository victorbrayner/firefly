import { backupFailedEmail } from './backup-emails';

const to = { mentor: 'm@example.com', siteUrl: 'https://firefly.test' };

it('tells the mentor which copy is missing', () => {
  const email = backupFailedEmail('2027-01-05', 'failed', to);
  expect(email).toMatchObject({
    key: 'backup/firefly.test/2027-01-05/failed',
    to: 'm@example.com',
    subject: 'Cópia de segurança não foi feita: 05/01',
  });
  expect(email.text).toContain('05/01/2027');
  expect(email.text).not.toContain('/mentor');
});

it.each([
  ['disconnected', 'Ligar de novo'],
  ['notAllowed', 'Permitir no Google'],
] as const)('says what to click when the problem is %s', (problem, button) => {
  const { text } = backupFailedEmail('2027-01-05', problem, to);
  expect(text).toContain(button);
  expect(text).toContain('https://firefly.test/mentor');
});
