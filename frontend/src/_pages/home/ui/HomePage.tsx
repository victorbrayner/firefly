import Link from 'next/link';
import { Button, FinalStop } from 'design-system';
import { routes } from '@/shared/config';
import { GardenHero, HomeShell, Lead } from '@/shared/ui';
import css from './home.module.css';
import { HowItWorks } from './HowItWorks';
import { Journey } from './Journey';
import { ClosingCall, NextSlots } from './NextSlots';
import { Questions } from './Questions';
import { LESSON_MAIL, Services } from './Services';

/* Uma palavra por elemento: na troca de tema, cada uma muda quando o céu passa por ela. */
const Words = ({ children }: { children: string }) =>
  children.split(' ').map((word, i) => (
    <span key={i}>
      {i > 0 && ' '}
      <span>{word}</span>
    </span>
  ));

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
              Converse comigo por 30 minutos, de graça, sobre a área, os estudos e os próximos
              passos. Tudo online, sem criar conta.
            </Lead>
            <div className={css.actions}>
              <Button as={Link} variant="primary" href={routes.pick('mentoria')}>
                Agendar mentoria grátis
              </Button>
              <Button as="a" href={LESSON_MAIL}>
                Combinar uma aula
              </Button>
            </div>
          </>
        }
        panel={<NextSlots />}
      >
        <Journey />
      </GardenHero>

      <Services />
      <HowItWorks />
      <Questions />
    </HomeShell>
  );
}
