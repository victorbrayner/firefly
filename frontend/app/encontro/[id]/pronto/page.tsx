import type { Metadata } from 'next';
import { MeetingConfirmedPage, SessionConfirmedPage } from '@/_pages/meeting-confirmed';

export const metadata: Metadata = { title: 'Encontro marcado', robots: { index: false } };

export default async function Page({ params }: PageProps<'/encontro/[id]/pronto'>) {
  const { id } = await params;
  // Só os encontros de demonstração têm número; os da API têm um id secreto.
  return /^\d+$/.test(id) ? (
    <MeetingConfirmedPage id={Number(id)} />
  ) : (
    <SessionConfirmedPage id={id} />
  );
}
