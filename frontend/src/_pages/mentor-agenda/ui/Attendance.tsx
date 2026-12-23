'use client';

import { useState, useTransition } from 'react';
import { UNDO_ATTENDANCE_DAYS, type Attendance as Mark, type PastMeeting } from 'contracts';
import { Button, Note, Row, TextButton, toast } from 'design-system';
import { formatShortDate, formatTime } from '@/shared/lib';
import { markAttendanceAction } from '../api/attendance-actions';
import css from './mentor-agenda.module.css';

/* O que falta marcar, à vista; o que já foi marcado, recolhido. */
export function Attendance({ meetings }: { meetings: PastMeeting[] }) {
  // Quem foi marcado nesta visita continua no lugar, com o Desfazer à mão.
  const [touched, setTouched] = useState<string[]>([]);
  if (!meetings.length) return null;
  const isOpen = ({ id, attendance }: PastMeeting) => !attendance || touched.includes(id);
  const open = meetings.filter(isOpen);
  const done = meetings.filter((meeting) => !isOpen(meeting));
  const touch = (id: string) => setTouched((before) => [...before, id]);
  return (
    <section className={css.block}>
      <h2>Quem compareceu?</h2>
      {open.length > 0 && <PastMeetings meetings={open} onMark={touch} />}
      {done.length > 0 && (
        <details className={css.marked}>
          <summary>
            Marcadas nos últimos {UNDO_ATTENDANCE_DAYS} dias ({done.length})
          </summary>
          <PastMeetings meetings={done} onMark={touch} />
        </details>
      )}
    </section>
  );
}

type ListProps = { meetings: PastMeeting[]; onMark: (id: string) => void };

const PastMeetings = ({ meetings, onMark }: ListProps) => (
  <ul>
    {meetings.map((meeting) => (
      <PastMeetingRow key={meeting.id} meeting={meeting} onMark={onMark} />
    ))}
  </ul>
);

function PastMeetingRow({
  meeting: { id, start, name, email, attendance },
  onMark,
}: {
  meeting: PastMeeting;
  onMark: ListProps['onMark'];
}) {
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();
  const time = Date.parse(start);
  const mark = (next: Mark | null) => {
    if (saving) return;
    setFailed(false);
    startSaving(async () => {
      // Sem internet, nem chega ao servidor.
      const result = await markAttendanceAction(id, next).catch(() => null);
      if (!result) return setFailed(true);
      onMark(id);
      if (next === 'noshow' && result.paused)
        toast(`${name} está em pausa e não agenda outra mentoria grátis até você liberar.`);
    });
  };
  return (
    <li className={css.item}>
      <div className={css.time}>
        <strong>{formatTime(time)}</strong>
        <small>{formatShortDate(time)}</small>
      </div>
      <div className={css.who}>
        <strong>{name}</strong>
        <small>{email}</small>
        <div role="alert" className={css.warning}>
          {failed && <Note>Não foi salvo. Espere alguns segundos e tente de novo.</Note>}
        </div>
      </div>
      <Row>
        {attendance ? (
          <>
            <span className={`${css.state} ${css[attendance]}`}>
              {attendance === 'attended' ? 'Compareceu' : 'Faltou'}
            </span>
            <TextButton
              aria-disabled={saving}
              aria-label={`Desfazer a marcação de ${name}`}
              onClick={() => mark(null)}
            >
              Desfazer
            </TextButton>
          </>
        ) : (
          <>
            <Button
              size="small"
              aria-disabled={saving}
              aria-label={`${name} compareceu`}
              onClick={() => mark('attended')}
            >
              Compareceu
            </Button>
            <Button
              size="small"
              aria-disabled={saving}
              aria-label={`${name} faltou`}
              onClick={() => mark('noshow')}
            >
              Faltou
            </Button>
          </>
        )}
      </Row>
    </li>
  );
}
