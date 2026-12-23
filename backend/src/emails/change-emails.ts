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

type Site = { siteUrl: string };
type ForMentor = {
  mentor: string;
  // Falso quando o Google não respondeu: o evento ficou para trás.
  eventUpdated: boolean;
};

const adjustEvent = {
  p: [
    'O evento na sua Google Agenda ainda não pôde ser atualizado. O Firefly tenta de novo a cada 30 minutos; se tiver pressa, ajuste por lá.',
  ],
};

export function movedStudentEmail(session: BookedSession, { siteUrl }: Site): Email {
  const { id, revision, email, meetLink } = session;
  const page = pageOf(session, siteUrl);
  return {
    key: `${id}/moved/${revision}`,
    to: email,
    subject: `Novo horário: ${short(session)}`,
    ...render([
      { p: [greeting(session.name)] },
      {
        p: [
          meetLink
            ? 'O horário do nosso encontro mudou. Vale o que está abaixo, com o link da sala.'
            : 'O horário do nosso encontro mudou. A sala do Google Meet ainda não ficou pronta: o link chega depois, por e-mail, e também vai aparecer na página do encontro.',
        ],
      },
      {
        facts: [
          { label: 'Encontro', value: 'Mentoria grátis' },
          ...when(session),
          { label: 'Onde', value: roomOf(session) },
        ],
      },
      { p: ['Se você tinha salvo o encontro na sua agenda, abra o arquivo anexo para atualizar.'] },
      { p: ['Imprevisto? ', { text: 'Mude ou cancele', href: page }, ' até 24 horas antes.'] },
      { p: ['Até lá,\nVictor'] },
    ]),
    attachment: calendarAttachment(session, page),
  };
}

export function movedMentorEmail(
  session: BookedSession,
  previous: Date,
  { mentor, eventUpdated }: ForMentor,
): Email {
  const { id, revision, name, email } = session;
  return {
    key: `${id}/moved/${revision}/mentor`,
    to: mentor,
    replyTo: email,
    subject: `Mudou de horário: ${name}, ${short(session)}`,
    ...render([
      { p: [`${name} mudou o horário da mentoria.`] },
      {
        facts: [
          { label: 'Antes', value: short({ start: previous }) },
          ...when(session),
          { label: 'Onde', value: roomOf(session) },
        ],
      },
      ...(eventUpdated ? [] : [adjustEvent]),
      { note: 'Para falar com o aluno, responda a este e-mail.' },
    ]),
  };
}

export function canceledStudentEmail(session: BookedSession, { siteUrl }: Site): Email {
  const { id, email } = session;
  const again = { text: 'escolha outro horário', href: `${siteUrl}/agendar/mentoria` };
  return {
    key: `${id}/canceled`,
    to: email,
    subject: `Encontro cancelado: ${short(session)}`,
    ...render([
      { p: [greeting(session.name)] },
      { p: ['Nosso encontro foi cancelado, como você pediu. Nada foi cobrado.'] },
      { facts: when(session) },
      { p: ['Se você tinha salvo o encontro na sua agenda, apague-o por lá.'] },
      { p: ['Quando quiser conversar, ', again, '.'] },
      { p: ['Um abraço,\nVictor'] },
    ]),
  };
}

export function canceledMentorEmail(
  session: BookedSession,
  { mentor, eventUpdated }: ForMentor,
): Email {
  const { id, name, email } = session;
  return {
    key: `${id}/canceled/mentor`,
    to: mentor,
    replyTo: email,
    subject: `Cancelado: ${name}, ${short(session)}`,
    ...render([
      { p: [`${name} cancelou a mentoria. O horário voltou para a agenda.`] },
      { facts: when(session) },
      ...(eventUpdated ? [] : [adjustEvent]),
      { note: 'Para falar com o aluno, responda a este e-mail.' },
    ]),
  };
}

/* O mentor cancelou: quem precisa saber é só o aluno. */
export function canceledByMentorEmail(session: BookedSession, { siteUrl }: Site): Email {
  const { id, email } = session;
  const again = { text: 'Escolha outro horário', href: `${siteUrl}/agendar/mentoria` };
  return {
    key: `${id}/canceled`,
    to: email,
    subject: `Precisei cancelar nosso encontro: ${short(session)}`,
    ...render([
      { p: [greeting(session.name)] },
      { p: ['Tive um imprevisto e precisei cancelar o nosso encontro. Desculpe pelo transtorno.'] },
      { facts: when(session) },
      { p: [again, ' quando quiser. Este cancelamento não conta para o intervalo de 15 dias.'] },
      { p: ['Se você tinha salvo o encontro na sua agenda, apague-o por lá.'] },
      { p: ['Um abraço,\nVictor'] },
    ]),
  };
}
