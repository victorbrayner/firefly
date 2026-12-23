'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FREE_INTERVAL_DAYS, MAX_NO_SHOWS } from 'contracts';
import { ArtPanel, Button, Row, type TrailArtName } from 'design-system';
import { bookingActions, useDraft, type PersonRefusal } from '@/features/book-meeting';
import { CONTACT_EMAIL, routes } from '@/shared/config';
import { calendar, formatDate, formatShortDate, useRedirect } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';

type Copy = { art: TrailArtName; title: string; text: string; actions: ReactNode };

/* A pessoa não pode ter uma mentoria grátis agora: por quê, e a partir de quando pode. */
export function BookingNoticePage() {
  const router = useRouter();
  const { refusal } = useDraft();
  const [ready] = useState(Boolean(refusal));
  useRedirect(!ready, routes.home);
  if (!refusal) return <StudentShell narrow>{null}</StudentShell>;

  const lookFrom = (from: number) => {
    bookingActions.lookFrom(from);
    router.push(routes.pick('mentoria'));
  };
  const { art, title, text, actions } = describe(refusal, lookFrom);
  return (
    <StudentShell narrow>
      <ArtPanel art={art}>
        <PageTitle>{title}</PageTitle>
        <p>{text}</p>
        <Row>{actions}</Row>
      </ArtPanel>
    </StudentShell>
  );
}

function describe(refusal: PersonRefusal, lookFrom: (from: number) => void): Copy {
  const home = (
    <Button as={Link} href={routes.home}>
      Voltar ao início
    </Button>
  );
  const write = (
    <Button as="a" variant="primary" href={`mailto:${CONTACT_EMAIL}`}>
      Escrever para mim
    </Button>
  );
  switch (refusal.reason) {
    case 'paused':
      return {
        art: 'pause',
        title: 'Os horários grátis estão pausados para você',
        text: `Foram ${MAX_NO_SHOWS} faltas em mentorias grátis. Se houve um engano, ou se você quer outra chance, escreva para mim.`,
        actions: (
          <>
            {write}
            {home}
          </>
        ),
      };
    case 'alreadyBooked':
      return {
        art: 'calendar',
        title: 'Você já tem uma mentoria grátis marcada',
        text: `Dá para ter uma por vez, com ${FREE_INTERVAL_DAYS} dias entre uma e outra. Depois que ela acontecer, você pode marcar a próxima. Se não foi você quem marcou, escreva para mim.`,
        actions: (
          <>
            {write}
            {home}
          </>
        ),
      };
    case 'tooSoon': {
      const from = calendar.fromDateInput(refusal.from);
      return {
        art: 'clock',
        title: `Ainda não deu o intervalo de ${FREE_INTERVAL_DAYS} dias`,
        text: `É uma mentoria grátis a cada ${FREE_INTERVAL_DAYS} dias. A sua próxima pode ser a partir de ${formatDate(from)}.`,
        actions: (
          <>
            <Button variant="primary" onClick={() => lookFrom(from)}>
              Ver horários a partir de {formatShortDate(from)}
            </Button>
            {home}
          </>
        ),
      };
    }
  }
}
