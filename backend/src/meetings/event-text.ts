import type { BookSession } from 'contracts';

type Details = Pick<BookSession, 'name' | 'email' | 'answers'>;

// A descrição do evento aceita HTML: o que o aluno escreve vale só como texto.
const plain = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/* Como o encontro aparece na agenda do mentor. O título é o mesmo para o aluno, então
   precisa fazer sentido para os dois. */
export function eventText({ name, email, answers }: Details) {
  const lines = [
    `E-mail: ${email}`,
    `Momento: ${answers.stage}`,
    `Primeira vez: ${answers.firstTime ? 'Sim' : 'Não'}`,
    `Como ficou sabendo: ${answers.source}`,
    ...(answers.motivation ? [`Motivação: ${answers.motivation}`] : []),
  ];
  return {
    title: `Carreira em TI: ${name} e Victor Brayner`,
    description: plain(lines.join('\n')),
  };
}
