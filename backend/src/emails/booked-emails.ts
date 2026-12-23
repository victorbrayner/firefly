import type { SessionAnswers } from 'contracts';
import { calendarFile } from './calendar-file';
import { render, type Link } from './layout';
import type { Email } from './mailer';

export type BookedSession = {
  id: string;
  start: Date;
  end: Date;
  createdAt: Date;
  name: string;
  email: string;
  answers: SessionAnswers;
  meetLink: string | null;
  // Mesmo nome do evento na agenda do mentor.
  title: string;
};

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: 'America/Sao_Paulo' });
  return (date: Date) => formatter.format(date);
};
const clock = format({ hour: '2-digit', minute: '2-digit' });
const shortDate = format({ day: '2-digit', month: '2-digit' });
const weekday = format({ weekday: 'long' });
const dayAndMonth = format({ day: 'numeric', month: 'long' });

/* Sexta, 8 de janeiro */
function fullDate(date: Date): string {
  const day = weekday(date).replace('-feira', '');
  return `${day[0].toUpperCase()}${day.slice(1)}, ${dayAndMonth(date).replace(/^1 /, '1º ')}`;
}

const when = ({ start, end }: BookedSession) => [
  { label: 'Data', value: fullDate(start) },
  { label: 'Horário', value: `${clock(start)} às ${clock(end)} (Brasília)` },
];
const short = ({ start }: BookedSession) => `${shortDate(start)} às ${clock(start)}`;

/* Quem digita o e-mail pode não ser o dono dele: só um nome comum entra na saudação. */
function greeting(name: string): string {
  const first = name.trim().split(/\s+/)[0];
  return /^[\p{L}\p{M}'’-]{1,30}$/u.test(first) ? `Oi, ${first}!` : 'Oi!';
}

/* Confirmação para o aluno, com o arquivo de agenda. */
export function studentEmail(session: BookedSession, siteUrl: string): Email {
  const { id, meetLink, email, start, end, createdAt, title } = session;
  const page = `${siteUrl}/encontro/${id}`;
  const room: string | Link = meetLink
    ? { text: 'Entrar na sala do Google Meet', href: meetLink }
    : 'Google Meet';
  return {
    key: `${id}/confirmation`,
    to: email,
    subject: `Está marcado: ${short(session)}`,
    ...render([
      { p: [greeting(session.name)] },
      {
        p: [
          meetLink
            ? 'Nosso encontro está marcado. No dia, entre pelo link do Google Meet que está abaixo.'
            : 'Nosso encontro está marcado. A sala do Google Meet ainda não ficou pronta: o link chega depois, por e-mail, e também vai aparecer na página do encontro.',
        ],
      },
      {
        facts: [
          { label: 'Encontro', value: 'Mentoria grátis' },
          ...when(session),
          { label: 'Onde', value: room },
        ],
      },
      {
        p: ['Imprevisto? ', { text: 'Mude ou cancele', href: page }, ' até 24 horas antes.'],
      },
      { p: ['Até lá,\nVictor'] },
      {
        note: 'Você recebeu esta mensagem porque alguém agendou uma mentoria com este e-mail. Se não foi você, responda avisando.',
      },
    ]),
    attachment: {
      filename: 'encontro.ics',
      content: calendarFile({
        ...{ id, start, end, createdAt, title },
        description: [
          meetLink ? `Sala: ${meetLink}` : 'O link da sala chega por e-mail.',
          `Mudar ou cancelar: ${page}`,
        ].join('\n'),
        location: meetLink ?? 'Google Meet',
      }),
    },
  };
}

/* Aviso para o mentor. Responder a ele escreve para o aluno. */
export function mentorEmail(session: BookedSession, mentor: string): Email {
  const { id, name, email, answers, meetLink } = session;
  return {
    key: `${id}/mentor`,
    to: mentor,
    replyTo: email,
    subject: `Nova mentoria: ${name}, ${short(session)}`,
    ...render([
      { p: [`${name} agendou uma mentoria grátis.`] },
      {
        facts: [
          ...when(session),
          {
            label: 'Onde',
            value: meetLink
              ? { text: 'Entrar na sala do Google Meet', href: meetLink }
              : 'O Google ainda não criou a sala',
          },
          { label: 'E-mail', value: email },
          { label: 'Momento', value: answers.stage },
          { label: 'Primeira vez', value: answers.firstTime ? 'Sim' : 'Não' },
          { label: 'Como ficou sabendo', value: answers.source },
        ],
      },
      ...(answers.motivation ? [{ p: [`Motivação:\n${answers.motivation}`] }] : []),
      { note: 'Para falar com o aluno, responda a este e-mail.' },
    ]),
  };
}
