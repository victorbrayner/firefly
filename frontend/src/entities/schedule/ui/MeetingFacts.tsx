import type { ReactNode } from 'react';
import { Facts } from 'design-system';
import { calendar, formatDay, formatMoney, formatTime } from '@/shared/lib';
import { KIND_NAMES, type Meeting } from '../model/meeting';

type Props = {
  meeting: Pick<Meeting, 'kind' | 'start' | 'minutes' | 'price'>;
  where?: ReactNode;
  struck?: boolean;
};

export function MeetingFacts({
  meeting: { kind, start, minutes, price },
  where = 'Google Meet, com o link no seu e‑mail',
  struck,
}: Props) {
  const end = start + minutes * calendar.MINUTE;
  return (
    <Facts
      struck={struck}
      items={[
        { label: 'Encontro', value: KIND_NAMES[kind] },
        { label: 'Data', value: formatDay(start) },
        { label: 'Horário', value: `${formatTime(start)} às ${formatTime(end)} (Brasília)` },
        { label: 'Onde', value: where },
        { label: 'Valor', value: price ? `${formatMoney(price)}, pago com Pix` : 'Grátis' },
      ]}
    />
  );
}
