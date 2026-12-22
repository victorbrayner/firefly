'use client';

import Link from 'next/link';
import { Wordmark } from 'design-system';
import { MeetingFacts, useMeeting } from '@/entities/schedule';
import { routes } from '@/shared/config';
import { formatShortDate, formatTime } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';
import css from './meeting-email.module.css';

/* Prévia do e-mail de confirmação: referência para quando ele for enviado de verdade. */
export function MeetingEmailPage({ id }: { id: number }) {
  const found = useMeeting(id);
  if (!found) return <StudentShell narrow>{null}</StudentShell>;
  const { meeting } = found;
  return (
    <StudentShell narrow help>
      <div className={css.title}>
        <PageTitle>Prévia do e-mail de confirmação</PageTitle>
      </div>
      <div className={css.mail} data-tone="paper">
        <div className={css.mailHead}>
          <p>
            <b>De:</b> Firefly
          </p>
          <p>
            <b>Para:</b> {meeting.email}
          </p>
          <p>
            <b>Assunto:</b> Está marcado: {formatShortDate(meeting.start)} às{' '}
            {formatTime(meeting.start)}
          </p>
        </div>
        <div className={css.mailBody}>
          <div>
            <Wordmark />
          </div>
          <p>Oi, {meeting.name.split(' ')[0]}!</p>
          <p>
            Nosso encontro está marcado. No dia, entre pelo link do Google Meet que está abaixo.
          </p>
          <MeetingFacts meeting={meeting} where="meet.google.com/exemplo" />
          <p>
            Imprevisto? <Link href={routes.meeting(id)}>Mude ou cancele o horário</Link> até 24
            horas antes.
          </p>
          <p>
            Até lá,
            <br />
            Victor
          </p>
        </div>
      </div>
    </StudentShell>
  );
}
