import type { Metadata } from 'next';

export { PickSessionPage as default } from '@/_pages/pick-slot';
export const metadata: Metadata = { title: 'Escolha o horário' };
// Os horários livres mudam a cada agendamento.
export const dynamic = 'force-dynamic';
