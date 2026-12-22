import Image from 'next/image';
import Link from 'next/link';
import { Button, FinalStop, FireflyMark, TrailArt, type TrailArtName } from 'design-system';
import { CONTACT_EMAIL, routes } from '@/shared/config';
import { GardenHero, HomeShell, Lead } from '@/shared/ui';
import css from './home.module.css';
import { ClosingCall, LessonPrice, NextSlots, PremiumPrice } from './LiveSchedule';
import photo from './victor.jpg';

/* Uma palavra por elemento: na troca de tema, cada uma muda quando o céu passa por ela. */
const Words = ({ children }: { children: string }) =>
  children.split(' ').map((word, i) => (
    <span key={i}>
      {i > 0 && ' '}
      <span>{word}</span>
    </span>
  ));

const AUDIENCE: [text: string, art: TrailArtName][] = [
  ['vem de outra área e quer conhecer TI', 'bridge'],
  ['já começou a estudar, mas se perde com tanto conteúdo na internet', 'tangle'],
  ['está começando como dev e quer conversar sobre o dia a dia', 'code'],
  ['só tem curiosidade, e tudo bem', 'question'],
];

const HOW_IT_WORKS = [
  ['Escolha o horário', 'Você vê na hora o que está livre, grátis ou premium.'],
  ['Conte sobre você', 'Um formulário curto, sem criar conta nem senha.'],
  ['Receba o link', 'A confirmação e o link do Google Meet chegam por e-mail.'],
];

const EmailLink = ({ children }: { children: string }) => (
  <a href={`mailto:${CONTACT_EMAIL}`}>{children}</a>
);

const QUESTIONS = [
  {
    question: 'A mentoria é grátis mesmo?',
    answer: 'Sim. Você pode ter uma mentoria grátis marcada por vez, e uma a cada 15 dias.',
  },
  {
    question: 'O que é o horário premium?',
    answer: (
      <>
        É a mesma mentoria de 30 minutos, em horários mais disputados. Custa <PremiumPrice />.
      </>
    ),
  },
  {
    question: 'Posso cancelar ou mudar o horário?',
    answer:
      'Pode, até 24 horas antes. Se você pagou, o valor volta inteiro por Pix. Depois desse prazo, não há reembolso nem troca de horário.',
  },
  {
    question: 'Também tem encontro presencial?',
    answer: (
      <>
        Tem, mas não por aqui: este site agenda só encontros online. Para combinar um presencial,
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

export function HomePage() {
  return (
    <HomeShell closing={<ClosingCall />}>
      <GardenHero
        text={
          <>
            <h1>
              <Words>Uma pequena luz para a sua carreira em</Words> <span>TI</span>
              <FinalStop />
            </h1>
            <Lead>
              Converse comigo por 30 minutos, de graça, ou marque uma aula particular. Tudo online,
              sem criar conta.
            </Lead>
            <div className={css.actions}>
              <Button as={Link} variant="primary" href={routes.pick('mentoria')}>
                Agendar mentoria grátis
              </Button>
              <Button as={Link} href={routes.pick('aula')}>
                Agendar aula
              </Button>
            </div>
          </>
        }
        panel={<NextSlots />}
      >
        <section
          className={css.forYou}
          data-tone="night"
          data-bleed=""
          data-ground=""
          aria-labelledby="h-for"
        >
          <h2 id="h-for">A mentoria é para você que</h2>
          <ul>
            {AUDIENCE.map(([text, art]) => (
              <li key={art}>
                <TrailArt name={art} />
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </GardenHero>

      <section className={css.block} aria-labelledby="h-serv">
        <h2 id="h-serv">Como posso ajudar</h2>
        <article className={css.service} data-tone="sun">
          <div>
            <h3>Mentoria de carreira</h3>
            <p>
              Tiro suas dúvidas sobre a área e ajudo a planejar os estudos e as metas para você
              chegar lá.
            </p>
          </div>
          <dl>
            <div>
              <dt>Duração</dt>
              <dd>30 minutos</dd>
            </div>
            <div>
              <dt>Preço</dt>
              <dd>Grátis</dd>
            </div>
            <div>
              <dt>Horário premium</dt>
              <dd>
                <PremiumPrice />
              </dd>
            </div>
          </dl>
          <Button as={Link} variant="primary" href={routes.pick('mentoria')}>
            Ver horários da mentoria
          </Button>
        </article>
        <article className={css.service}>
          <div>
            <h3>Aula particular</h3>
            <p>
              Você escolhe o tema e a gente estuda junto, no seu ritmo. Prefere presencial?{' '}
              <EmailLink>Combine por e-mail</EmailLink>.
            </p>
          </div>
          <dl>
            <div>
              <dt>Duração</dt>
              <dd>1, 2 ou 3 horas</dd>
            </div>
            <div>
              <dt>Preço</dt>
              <dd>
                <LessonPrice /> por hora
              </dd>
            </div>
            <div>
              <dt>Pagamento</dt>
              <dd>Pix</dd>
            </div>
          </dl>
          <Button as={Link} href={routes.pick('aula')}>
            Ver horários da aula
          </Button>
        </article>
      </section>

      <section className={css.block} aria-labelledby="h-how">
        <h2 id="h-how">Como funciona</h2>
        <div className={css.howIt}>
          <svg
            className={css.trail}
            viewBox="0 0 1000 56"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              vectorEffect="non-scaling-stroke"
              d="M22 50C100 0 288 0 366 50C444 0 631 0 709 50C770 14 860 4 948 24"
            />
          </svg>
          <span className={css.trailEnd} aria-hidden="true">
            <FireflyMark />
          </span>
          <ol>
            {HOW_IT_WORKS.map(([title, text], i) => (
              <li key={title}>
                <b>{i + 1}</b>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        className={`${css.block} ${css.about}`}
        data-tone="night"
        data-bleed=""
        data-ground=""
        aria-labelledby="h-about"
      >
        <Image
          className={css.photo}
          src={photo}
          width={200}
          height={200}
          unoptimized
          alt="Victor sorrindo, com um microfone à frente"
        />
        <div>
          <h2 id="h-about">Prazer, eu sou Victor</h2>
          <p>
            Sou instrutor de programação e desenvolvedor web. Me apaixonei por educação durante a
            minha jornada e quero trazer cada vez mais pessoas para a área, sempre de forma sincera,
            mostrando o que realmente acontece nos bastidores, sem falsas promessas.
          </p>
          <dl className={css.since}>
            <div>
              <dt>Ensino programação desde</dt>
              <dd>2014</dd>
            </div>
            <div>
              <dt>Desenvolvo para a web desde</dt>
              <dd>2019</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className={`${css.block} ${css.split} ${css.faq}`} aria-labelledby="h-faq">
        <h2 id="h-faq">Perguntas frequentes</h2>
        <div>
          {QUESTIONS.map(({ question, answer }) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </HomeShell>
  );
}
