'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArtPanel, Button, Row, type TrailArtName } from 'design-system';
import { RULES, useSchedule, type FreeRefusal } from '@/entities/schedule';
import { bookingActions, useDraft } from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { formatDate, formatMoney, formatShortDate, useRedirect } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';

type Copy = { art: TrailArtName; title: string; text: string; actions: ReactNode };

export function BookingNoticePage() {
  const router = useRouter();
  const schedule = useSchedule();
  const { refusal } = useDraft();
  const [ready] = useState(Boolean(refusal));
  useRedirect(!ready, routes.home);
  if (!schedule || !refusal) return <StudentShell narrow>{null}</StudentShell>;

  const look = (filter: 'free' | 'premium', from?: number) => {
    bookingActions.lookFor(filter, from);
    router.push(routes.pick('mentoria'));
  };
  const premium = formatMoney(schedule.prices.premium);
  const { art, title, text, actions } = describe(refusal, premium, look);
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

function describe(
  refusal: FreeRefusal,
  premium: string,
  look: (filter: 'free' | 'premium', from?: number) => void
): Copy {
  const seePremium = (
    <Button variant="primary" onClick={() => look('premium')}>
      Ver horários premium
    </Button>
  );
  switch (refusal.reason) {
    case 'paused':
      return {
        art: 'pause',
        title: 'Os horários grátis estão pausados para você',
        text: `Foram ${RULES.maxNoShows} faltas em mentorias grátis. Você ainda pode agendar um horário premium por ${premium}. Se houve um engano, responda a qualquer e-mail que enviamos.`,
        actions: seePremium,
      };
    case 'alreadyBooked':
      return {
        art: 'calendar',
        title: 'Você já tem uma mentoria grátis marcada',
        text: `Os detalhes estão no seu e-mail. Dá para ter uma grátis por vez. Para conversar antes, escolha um horário premium por ${premium}.`,
        actions: (
          <>
            {seePremium}
            <Button as={Link} href={routes.meetingEmail(refusal.meetingId)}>
              Reenviar o link por e-mail
            </Button>
          </>
        ),
      };
    case 'tooSoon':
      return {
        art: 'clock',
        title: 'Ainda não deu o intervalo de 15 dias',
        text: `É uma mentoria grátis a cada 15 dias. A sua próxima pode ser a partir de ${formatDate(refusal.from)}, ou antes disso em horário premium, por ${premium}.`,
        actions: (
          <>
            <Button variant="primary" onClick={() => look('free', refusal.from)}>
              Ver grátis a partir de {formatShortDate(refusal.from)}
            </Button>
            <Button onClick={() => look('premium')}>Ver horários premium</Button>
          </>
        ),
      };
  }
}
