import { FireflyMark } from 'design-system';
import css from './how-it-works.module.css';

const STEPS = [
  ['Escolha o horário', 'Você vê na hora o que está livre.'],
  ['Conte sobre você', 'Um formulário curto, sem criar conta nem senha.'],
  ['Receba o link', 'A confirmação e o link do Google Meet chegam por e-mail.'],
];

/* Os passos sobem com o voo; no celular, o rastro desce de um número ao outro. */
export const HowItWorks = () => (
  <section className={css.how} aria-labelledby="h-how">
    <h2 id="h-how">Como funciona</h2>
    <div className={css.flight}>
      <svg
        className={css.trail}
        viewBox="0 0 1120 200"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          vectorEffect="non-scaling-stroke"
          d="M24 150C90 40 310 36 408 96C480 -10 700 -20 792 42C870 90 990 80 1066 30"
        />
      </svg>
      <span className={css.firefly} aria-hidden="true">
        <FireflyMark />
      </span>
      <ol>
        {STEPS.map(([title, text], i) => (
          <li key={title}>
            <b>{i + 1}</b>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);
