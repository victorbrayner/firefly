import type { Metadata } from 'next';
import { MoveMeetingPage, MoveSessionPage } from '@/_pages/pick-slot';

export const metadata: Metadata = { title: 'Escolha o novo horário', robots: { index: false } };

export default async function Page({ params }: PageProps<'/encontro/[id]/horario'>) {
  const { id } = await params;
  // Só os encontros de demonstração têm número; os da API têm um id secreto.
  return /^\d+$/.test(id) ? <MoveMeetingPage id={Number(id)} /> : <MoveSessionPage id={id} />;
}
