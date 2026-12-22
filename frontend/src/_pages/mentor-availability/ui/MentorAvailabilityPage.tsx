'use client';

import { Hint, Subtitle } from 'design-system';
import { useSchedule, weekCapacity } from '@/entities/schedule';
import { PageTitle } from '@/shared/ui';
import { BlockedDays } from './BlockedDays';
import css from './mentor-availability.module.css';
import { WeekPlan } from './WeekPlan';

export function MentorAvailabilityPage() {
  const schedule = useSchedule();
  if (!schedule) return <PageTitle>Horários</PageTitle>;
  const { free, premium } = weekCapacity(schedule.week);
  return (
    <>
      <PageTitle>Horários</PageTitle>
      <Subtitle>
        Sua semana abre até <strong>{free}</strong> mentorias grátis e <strong>{premium}</strong> em
        horário premium. As aulas usam as mesmas faixas.
      </Subtitle>
      <Hint>
        As mudanças valem na hora para novos agendamentos. O que já está marcado não muda.
      </Hint>
      <BlockedDays schedule={schedule} />
      <h2 className={css.weekTitle}>Sua semana</h2>
      <WeekPlan week={schedule.week} />
    </>
  );
}
