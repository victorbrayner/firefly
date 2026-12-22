'use client';

import type { FormEvent } from 'react';
import { Button, Columns, Facts, Panel, Subtitle, TextField, toast } from 'design-system';
import { scheduleActions, useSchedule } from '@/entities/schedule';
import { formatMoney } from '@/shared/lib';
import { PageTitle } from '@/shared/ui';

const numberField = { type: 'number', min: 1, step: 0.01, inputMode: 'decimal' } as const;

export function MentorPricesPage() {
  const schedule = useSchedule();
  if (!schedule) return <PageTitle>Preços</PageTitle>;
  const { premium, lesson } = schedule.prices;

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const prices = { premium: Number(data.get('premium')), lesson: Number(data.get('lesson')) };
    if (!(prices.premium > 0) || !(prices.lesson > 0)) {
      toast('Os preços precisam ser maiores que zero.');
      return;
    }
    scheduleActions.setPrices(prices);
    toast('Preços salvos.');
  };
  return (
    <>
      <PageTitle>Preços</PageTitle>
      <Subtitle>Quem já agendou mantém o preço que pagou.</Subtitle>
      <Columns as="form" onSubmit={save} noValidate>
        <Panel>
          <h2>Mentoria de carreira</h2>
          <Facts
            items={[
              { label: 'Duração', value: '30 minutos' },
              { label: 'Horário grátis', value: formatMoney(0) },
            ]}
          />
          <TextField
            label="Preço no horário premium (R$)"
            name="premium"
            defaultValue={premium}
            {...numberField}
          />
        </Panel>
        <Panel>
          <h2>Aula particular</h2>
          <Facts
            items={[
              { label: 'Duração', value: '1, 2 ou 3 horas' },
              {
                label: 'Totais hoje',
                value: [1, 2, 3].map((hours) => formatMoney(lesson * hours)).join(', '),
              },
            ]}
          />
          <TextField
            label="Preço por hora (R$)"
            name="lesson"
            defaultValue={lesson}
            {...numberField}
          />
        </Panel>
        <div>
          <Button type="submit" variant="primary">
            Salvar preços
          </Button>
        </div>
      </Columns>
    </>
  );
}
