import type { Metadata } from 'next';
import { MoveMeetingPage } from '@/_pages/pick-slot';

export const metadata: Metadata = { title: 'Escolha o novo horário' };

export default async function Page({ params }: PageProps<'/encontro/[id]/horario'>) {
  return <MoveMeetingPage id={Number((await params).id)} />;
}
