'use client';

import { useState, useTransition } from 'react';
import { Button, Dialog, Hint, Panel, toast } from 'design-system';
import { releaseAction } from '../api/release-action';
import { monthsToShow, type MonthStatus } from '../model/months';
import css from './mentor-availability.module.css';

type Props = { saved: string[]; today: string; emptyWeek: boolean };

export function MonthReleases({ saved, today, emptyWeek }: Props) {
  const [released, setReleased] = useState(saved);
  const [asking, setAsking] = useState<MonthStatus | null>(null);
  const [pending, startTransition] = useTransition();
  const close = () => setAsking(null);

  const release = ({ month, name }: MonthStatus) =>
    startTransition(async () => {
      const next = await releaseAction(month).catch(() => null);
      if (next) setReleased(next);
      setAsking(null);
      toast(next ? `${name}: agenda aberta.` : 'Não foi possível liberar. Tente de novo.');
    });

  return (
    <Panel className={css.blocks} aria-labelledby="h-months">
      <h2 id="h-months">Meses da agenda</h2>
      <Hint>Os alunos só veem horários dos meses que você liberar.</Hint>
      <ul className={css.blockList}>
        {monthsToShow(today, released).map((item) => (
          <li key={item.month}>
            <div>
              <strong>{item.name}</strong>
              <small>
                {item.released
                  ? 'Aberto para agendamentos'
                  : item.next
                    ? 'Fechado. É o próximo a liberar'
                    : 'Fechado'}
              </small>
            </div>
            {!item.released && (
              <Button
                size="small"
                variant={item.next ? 'primary' : 'secondary'}
                aria-label={`Liberar ${item.name}`}
                onClick={() => setAsking(item)}
              >
                Liberar
              </Button>
            )}
          </li>
        ))}
      </ul>
      <Dialog
        open={asking !== null}
        onClose={close}
        title={`Liberar ${asking?.name.toLowerCase()}?`}
        actions={
          <>
            <Button onClick={close}>Agora não</Button>
            <Button variant="primary" disabled={pending} onClick={() => asking && release(asking)}>
              {pending ? 'Liberando…' : 'Liberar mês'}
            </Button>
          </>
        }
      >
        {emptyWeek && 'Sua semana ainda não tem horários, então nada vai aparecer para os alunos. '}
        A agenda do mês fica pública na hora, e não dá para fechá-lo de novo. Para folgar, bloqueie
        os dias.
      </Dialog>
    </Panel>
  );
}
