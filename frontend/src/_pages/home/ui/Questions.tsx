import { Disclosure, TallGrass } from 'design-system';
import { CONTACT_EMAIL } from '@/shared/config';
import css from './questions.module.css';

const EmailLink = ({ children }: { children: string }) => (
  <a href={`mailto:${CONTACT_EMAIL}`}>{children}</a>
);

const QUESTIONS = [
  {
    question: 'A mentoria é grátis mesmo?',
    answer: 'Sim. Você pode ter uma mentoria grátis marcada por vez, e uma a cada 15 dias.',
  },
  {
    question: 'Posso cancelar ou mudar o horário?',
    answer:
      'Pode, até 24 horas antes, pelo link que vai no e-mail de confirmação. O horário só pode mudar uma vez.',
  },
  {
    question: 'Também tem encontro presencial?',
    answer: (
      <>
        Tem, mas não por aqui: este site só agenda encontros online. Para combinar um presencial,
        escreva para <EmailLink>{CONTACT_EMAIL}</EmailLink>.
      </>
    ),
  },
  {
    question: 'E se eu me atrasar?',
    answer:
      'Há uma tolerância de até 5 minutos. Ela também vale para mim, que posso estar terminando outra mentoria.',
  },
  {
    question: 'Preciso instalar alguma coisa?',
    answer:
      'Não no computador: o encontro é pelo Google Meet, no navegador. No celular, use o aplicativo do Google Meet.',
  },
];

export const Questions = () => (
  <section className={css.questions} aria-labelledby="h-faq">
    <h2 id="h-faq">Perguntas frequentes</h2>
    <div>
      {QUESTIONS.map(({ question, answer }) => (
        <Disclosure key={question} title={question}>
          {answer}
        </Disclosure>
      ))}
    </div>
    <div className={css.grass}>
      <TallGrass />
    </div>
  </section>
);
