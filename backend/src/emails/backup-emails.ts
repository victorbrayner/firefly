import { render } from './layout';
import type { Email } from './mailer';

/* `disconnected`: o Google desligou o Firefly. `notAllowed`: falta a permissão do Drive. */
export type BackupProblem = 'disconnected' | 'notAllowed' | 'failed';

/* No máximo um por dia, enquanto a cópia não dá certo. */
export function backupFailedEmail(
  day: string,
  problem: BackupProblem,
  { mentor, siteUrl }: { mentor: string; siteUrl: string },
): Email {
  const { hostname } = new URL(siteUrl);
  const signIn = { text: 'Entre na área do mentor', href: `${siteUrl}/mentor` };
  const [year, month, date] = day.split('-');
  const steps = {
    disconnected: [
      'O Firefly perdeu o acesso à sua conta do Google. ',
      signIn,
      ' e clique em Ligar de novo.',
    ],
    notAllowed: [
      'Falta a permissão para guardar arquivos no seu Google Drive. ',
      signIn,
      ' e clique em Permitir no Google.',
    ],
    failed: [
      'O arquivo não chegou ao seu Google Drive. Costuma ser passageiro, mas veja se ainda há espaço na sua conta.',
    ],
  };
  return {
    key: `backup/${hostname}/${day}/${problem}`,
    to: mentor,
    subject: `Cópia de segurança não foi feita: ${date}/${month}`,
    ...render([
      { p: [`A cópia de segurança de ${date}/${month}/${year} ainda não foi feita.`] },
      { p: steps[problem] },
      {
        note: `Os dados continuam no ar em ${hostname}. O Firefly tenta de novo a cada 30 minutos e só volta a avisar se a cópia de amanhã também falhar.`,
      },
    ]),
  };
}
