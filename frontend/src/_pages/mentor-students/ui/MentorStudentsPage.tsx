'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Button, Facts, Figures, Muted, Note, Panel, Subtitle, toast, unfold } from 'design-system';
import {
  answerFacts,
  KIND_NAMES,
  scheduleActions,
  useSchedule,
  type MeetingStatus,
} from '@/entities/schedule';
import { formatFullDate, formatMoney, plural, useNarrow } from '@/shared/lib';
import { PageTitle } from '@/shared/ui';
import { listStudents, type Student } from '../model/students';
import { EraseStudent } from './EraseStudent';
import css from './mentor-students.module.css';

const STATUS_NAMES: Record<MeetingStatus, string> = {
  confirmed: 'Marcado',
  attended: 'Compareceu',
  noshow: 'Faltou',
  canceled: 'Cancelado',
  canceledByMentor: 'Cancelado por você',
};

export function MentorStudentsPage() {
  const schedule = useSchedule();
  const narrow = useNarrow();
  const [picked, setPicked] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const anchor = useRef<{ button: HTMLElement; top: number } | null>(null);
  // No celular, o nome tocado não sai do lugar quando outro detalhe se fecha acima dele.
  useLayoutEffect(() => {
    if (!anchor.current) return;
    const { button, top } = anchor.current;
    anchor.current = null;
    scrollBy({ top: button.getBoundingClientRect().top - top, behavior: 'instant' });
    unfold(list.current?.querySelector('[data-detail]') ?? null);
  }, [picked]);

  const title = (
    <>
      <PageTitle>Alunos</PageTitle>
      <EraseStudent />
      <h2>Lista de alunos</h2>
      <Subtitle>Prévia com alunos fictícios, para validar o conteúdo da tela.</Subtitle>
    </>
  );
  if (!schedule) return title;

  const students = listStudents(schedule);
  // No celular os detalhes abrem logo abaixo do nome; no computador, ao lado, sempre com alguém.
  const current =
    students.find(({ email }) => email === picked) ?? (narrow ? undefined : students[0]);
  const pick = (email: string, button: HTMLElement) => {
    if (narrow) anchor.current = { button, top: button.getBoundingClientRect().top };
    setPicked(narrow && picked === email ? null : email);
  };
  return (
    <>
      {title}
      <div className={css.clients}>
        <ul ref={list}>
          {students.map((student) => {
            const { email, name, paused, meetings } = student;
            const selected = student === current;
            return (
              <li key={email}>
                <button
                  type="button"
                  className={css.client}
                  {...{ [narrow ? 'aria-expanded' : 'aria-pressed']: selected }}
                  onClick={(event) => pick(email, event.currentTarget)}
                >
                  <strong>{name}</strong>
                  <small>
                    {paused
                      ? 'Grátis pausado por faltas'
                      : plural(meetings.length, 'encontro', 'encontros')}
                  </small>
                </button>
                {narrow && selected && <StudentDetail student={student} />}
              </li>
            );
          })}
        </ul>
        {!narrow && current && <StudentDetail student={current} />}
      </div>
    </>
  );
}

function StudentDetail({ student }: { student: Student }) {
  const { name, email, attended, missed, paid, paused, meetings } = student;
  const answers = answerFacts(meetings[0].answers);
  const release = () => {
    scheduleActions.releaseStudent(email);
    toast('Horários grátis liberados.');
  };
  return (
    <Panel as="div" className={css.detail} data-detail="" aria-live="polite">
      <h2>{name}</h2>
      <Muted>{email}</Muted>
      <Figures
        items={[
          { label: 'Compareceu', value: attended },
          { label: 'Faltou', value: missed },
          { label: 'Pagou', value: formatMoney(paid) },
        ]}
      />
      {paused && (
        <Note>
          <p>Só agenda horário pago, por causa das faltas em mentorias grátis.</p>
          <Button size="small" onClick={release}>
            Liberar horários grátis
          </Button>
        </Note>
      )}
      <h3>Histórico</h3>
      <ul className={css.history}>
        {meetings.map(({ id, start, kind, status }) => (
          <li key={id}>
            <span>{formatFullDate(start)}</span>
            <span>{KIND_NAMES[kind]}</span>
            <span className={css[status]}>{STATUS_NAMES[status]}</span>
          </li>
        ))}
      </ul>
      {answers.length > 0 && (
        <>
          <h3>Últimas respostas</h3>
          <Facts items={answers} />
        </>
      )}
    </Panel>
  );
}
