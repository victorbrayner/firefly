import { Suspense, type ReactNode } from 'react';
import Link from 'next/link';
import { Button, Pulse, Row } from 'design-system';
import { INSTAGRAM_URL, LINKEDIN_URL, routes } from '@/shared/config';
import { formatDay, formatTime } from '@/shared/lib';
import { loadNextOpenings } from '../api/load-next-openings';
import { SHOWN } from '../model/next-openings';
import css from './home.module.css';
import { FreshStart, SlotButton } from './SlotButton';

/* O resto da página não espera pelos horários. */
export const NextSlots = () => (
  <>
    <FreshStart />
    <Suspense fallback={<Loading />}>
      <Slots />
    </Suspense>
  </>
);

const Title = () => (
  <h2>
    <Pulse />
    Próximos horários livres
  </h2>
);

async function Slots() {
  const openings = await loadNextOpenings();
  if (!openings) return <Failed />;
  const { next, inWeek } = openings;
  if (!next.length) return <Closed />;
  return (
    <>
      <Title />
      {inWeek > 0 && (
        <Left>
          {inWeek === 1 ? 'Resta ' : 'Restam '}
          <strong>{inWeek === 1 ? '1 horário grátis' : `${inWeek} horários grátis`}</strong> nos
          próximos 7 dias
        </Left>
      )}
      <ul>
        {next.map((start) => (
          <li key={start}>
            <SlotButton start={start} />
          </li>
        ))}
      </ul>
    </>
  );
}

const Left = ({ children }: { children: ReactNode }) => <p className={css.left}>{children}</p>;

const BLANK = '\u00a0';
/* Ocupa o mesmo espaço dos horários, para nada pular quando eles chegam. */
const Loading = () => (
  <>
    <Title />
    <Left>Buscando os horários…</Left>
    <ul aria-hidden="true">
      {Array.from({ length: SHOWN }, (_, i) => (
        <li key={i}>
          <span className={css.nextItem} data-ui="nextItem">
            <span>
              <strong>{BLANK}</strong>
              <small>{BLANK}</small>
            </span>
          </span>
        </li>
      ))}
    </ul>
  </>
);

const Closed = () => (
  <>
    <h2>Nenhum horário aberto no momento</h2>
    <p className={css.notice}>
      A próxima agenda será divulgada em breve. Eu aviso no Instagram e no LinkedIn.
    </p>
    <Row>
      <Button as="a" href={INSTAGRAM_URL} target="_blank" rel="noopener">
        Instagram
      </Button>
      <Button as="a" href={LINKEDIN_URL} target="_blank" rel="noopener">
        LinkedIn
      </Button>
    </Row>
  </>
);

const Failed = () => (
  <>
    <h2>Os horários não carregaram</h2>
    <p className={css.notice}>Espere alguns segundos e tente de novo na agenda.</p>
    <Button as={Link} href={routes.pick('mentoria')}>
      Abrir a agenda
    </Button>
  </>
);

/* Última chamada, no rodapé. */
export const ClosingCall = () => (
  <>
    <h2>Vamos conversar?</h2>
    <Suspense fallback={<Invite>{ANY_TIME}</Invite>}>
      <NextInvite />
    </Suspense>
  </>
);

const ANY_TIME = 'Escolha o horário que funciona melhor para você.';

async function NextInvite() {
  const openings = await loadNextOpenings();
  if (!openings) return <Invite>{ANY_TIME}</Invite>;
  const [start] = openings.next;
  if (!start) return <p>A próxima agenda será divulgada em breve no Instagram e no LinkedIn.</p>;
  return (
    <Invite>
      O próximo horário grátis é {formatDay(start).toLowerCase()}, às {formatTime(start)}.
    </Invite>
  );
}

const Invite = ({ children }: { children: ReactNode }) => (
  <>
    <p>{children}</p>
    <Button as={Link} variant="primary" href={routes.pick('mentoria')}>
      Escolher meu horário
    </Button>
  </>
);
