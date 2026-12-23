import {
  calendarAttachment,
  greeting,
  pageOf,
  roomOf,
  short,
  when,
  type BookedSession,
} from './booked-emails';
import { render } from './layout';
import type { Email } from './mailer';

/* Para quem recebeu a confirmação sem a sala, ou não recebeu nenhuma: traz tudo de novo. */
export function linkStudentEmail(session: BookedSession, siteUrl: string): Email {
  const { id, revision, email } = session;
  const page = pageOf(session, siteUrl);
  return {
    key: `${id}/link/${revision}`,
    to: email,
    subject: `Link do nosso encontro: ${short(session)}`,
    ...render([
      { p: [greeting(session.name)] },
      { p: ['A sala do nosso encontro está pronta. No dia, entre pelo link que está abaixo.'] },
      {
        facts: [
          { label: 'Encontro', value: 'Mentoria grátis' },
          ...when(session),
          { label: 'Onde', value: roomOf(session) },
        ],
      },
      { p: ['O arquivo anexo põe o encontro, já com o link, na sua agenda.'] },
      { p: ['Imprevisto? ', { text: 'Mude ou cancele', href: page }, ' até 24 horas antes.'] },
      { p: ['Até lá,\nVictor'] },
      {
        note: 'Você recebeu esta mensagem porque alguém agendou uma mentoria com este e-mail. Se não foi você, responda avisando.',
      },
    ]),
    attachment: calendarAttachment(session, page),
  };
}

type ForMentor = { mentor: string; siteUrl: string; disconnected: boolean };

/* O encontro está chegando e o aluno não tem por onde entrar. */
export function noLinkMentorEmail(
  session: BookedSession,
  { mentor, siteUrl, disconnected }: ForMentor,
): Email {
  const { id, revision, name, email } = session;
  const signIn = { text: 'Entre na área do mentor', href: `${siteUrl}/mentor` };
  return {
    key: `${id}/no-link/${revision}`,
    to: mentor,
    replyTo: email,
    subject: `Falta o link: ${name}, ${short(session)}`,
    ...render([
      { p: [`O encontro com ${name} está chegando, e o Google ainda não criou a sala.`] },
      { facts: [...when(session), { label: 'E-mail', value: email }] },
      ...(disconnected
        ? [
            {
              p: [
                'O Firefly perdeu o acesso à sua Google Agenda. ',
                signIn,
                ' e clique em Ligar de novo.',
              ],
            },
          ]
        : []),
      {
        p: [
          'Para garantir, ',
          { text: 'crie uma sala no Google Meet', href: 'https://meet.google.com/new' },
          ' e mande o link ao aluno respondendo a este e-mail.',
        ],
      },
      {
        note: 'O Firefly continua tentando a cada 30 minutos. Se conseguir, o aluno recebe o link por e-mail, e ele aparece na sua Agenda.',
      },
    ]),
  };
}
