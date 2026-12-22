'use client';

import { useState } from 'react';
import type { TimeRange, Week } from 'contracts';
import { Hint, Subtitle } from 'design-system';
import { useSchedule } from '@/entities/schedule';
import { plural } from '@/shared/lib';
import { PageTitle } from '@/shared/ui';
import { weekCapacity } from '../model/ranges';
import { BlockedDays } from './BlockedDays';
import css from './mentor-availability.module.css';
import { WeekPlan } from './WeekPlan';

export function Availability({ saved }: { saved: Week }) {
  const [week, setWeek] = useState(saved);
  // Os bloqueios ainda são de demonstração.
  const schedule = useSchedule();
  const capacity = weekCapacity(week);
  const change = (weekday: number, ranges: TimeRange[]) =>
    setWeek((current) => current.map((day, i) => (i === weekday ? ranges : day)));
  return (
    <>
      <PageTitle>Horários</PageTitle>
      <Subtitle>
        {capacity ? (
          <>
            Sua semana abre até <strong>{plural(capacity, 'mentoria', 'mentorias')}</strong> de 30
            minutos.
          </>
        ) : (
          'Sua semana ainda não tem horários. Adicione a primeira faixa em “Sua semana”.'
        )}
      </Subtitle>
      <Hint>
        As mudanças são salvas na hora e valem para novos agendamentos. O que já está marcado não
        muda.
      </Hint>
      {schedule && <BlockedDays schedule={schedule} />}
      <h2 className={css.weekTitle}>Sua semana</h2>
      <WeekPlan week={week} onChange={change} />
    </>
  );
}
