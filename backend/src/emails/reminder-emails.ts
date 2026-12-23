import { dayInBrasilia } from '../common/brasilia';
import { clock, greeting, pageOf, roomOf, when, type BookedSession } from './booked-emails';
import { render } from './layout';
import type { Email } from './mailer';

export type Reminder = 'day' | 'hour';
type Context = { siteUrl: string; now: Date };

const LATE_LINK = 'A sala ainda não ficou pronta: o link chega em outro e-mail.';

/* `day` sai na véspera; `hour`, pouco antes de começar. O prazo para mudar já passou. */
export function reminderEmail(
  kind: Reminder,
  session: BookedSession,
  { siteUrl, now }: Context,
): Email {
  const { id, revision, email, name, start, meetLink } = session;
  const today = dayInBrasilia(start) === dayInBrasilia(now);
  const opening =
    kind === 'day'
      ? `Passando para lembrar do nosso encontro. ${meetLink ? 'Na hora, entre pelo link que está abaixo.' : LATE_LINK}`
      : `Nosso encontro começa às ${clock(start)}. ${meetLink ? 'Entre pelo link que está abaixo e espere um instante, que eu libero a sua entrada.' : LATE_LINK}`;
  return {
    key: `${id}/reminder/${kind}/${revision}`,
    to: email,
    subject: `${today ? 'Hoje' : 'Amanhã'} às ${clock(start)}: nosso encontro`,
    ...render([
      { p: [greeting(name)] },
      { p: [opening] },
      { facts: [...when(session), { label: 'Onde', value: roomOf(session) }] },
      { p: [{ text: 'Ver a página do encontro', href: pageOf(session, siteUrl) }] },
      { p: ['Não vai conseguir vir? Responda a este e-mail avisando.'] },
      { p: [kind === 'day' ? 'Até lá,\nVictor' : 'Até já,\nVictor'] },
    ]),
  };
}
