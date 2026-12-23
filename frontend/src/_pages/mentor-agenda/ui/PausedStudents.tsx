'use client';

import { useState, useTransition } from 'react';
import type { PausedStudent } from 'contracts';
import { Button, Muted, Note, Row, toast } from 'design-system';
import { formatFullDate } from '@/shared/lib';
import { releaseStudentAction } from '../api/attendance-actions';
import css from './mentor-agenda.module.css';

export function PausedStudents({ students }: { students: PausedStudent[] }) {
  if (!students.length) return null;
  return (
    <section className={css.block}>
      <h2>Alunos em pausa</h2>
      <Muted>
        Não agendam outra mentoria grátis até você liberar. Depois disso, as faltas antigas deixam
        de contar.
      </Muted>
      <ul className={css.paused}>
        {students.map((student) => (
          <PausedRow key={student.email} student={student} />
        ))}
      </ul>
    </section>
  );
}

const dates = new Intl.ListFormat('pt-BR');

function PausedRow({ student: { email, name, missed } }: { student: PausedStudent }) {
  const [failed, setFailed] = useState(false);
  const [sending, startSending] = useTransition();
  const release = () => {
    if (sending) return;
    setFailed(false);
    startSending(async () => {
      // Sem internet, nem chega ao servidor.
      const released = await releaseStudentAction(email).catch(() => false);
      if (!released) return setFailed(true);
      toast(`${name} já pode agendar de novo.`);
    });
  };
  return (
    <li className={css.pausedItem}>
      <div className={css.who}>
        <strong>{name}</strong>
        <small>{email}</small>
        <small>
          Faltou em {dates.format(missed.map((day) => formatFullDate(Date.parse(day))))}
        </small>
        <div role="alert" className={css.warning}>
          {failed && <Note>Não foi liberado. Espere alguns segundos e tente de novo.</Note>}
        </div>
      </div>
      <Row>
        <Button
          size="small"
          aria-disabled={sending}
          aria-label={`Liberar ${name}`}
          onClick={release}
        >
          {sending ? 'Liberando…' : 'Liberar'}
        </Button>
      </Row>
    </li>
  );
}
