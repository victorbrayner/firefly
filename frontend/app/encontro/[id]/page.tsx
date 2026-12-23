import type { Metadata } from 'next';
import { MeetingManagePage, SessionManagePage } from '@/_pages/meeting-manage';

export const metadata: Metadata = { title: 'Seu encontro', robots: { index: false } };

export default async function Page({ params }: PageProps<'/encontro/[id]'>) {
  const { id } = await params;
  // Só os encontros de demonstração têm número; os da API têm um id secreto.
  return /^\d+$/.test(id) ? <MeetingManagePage id={Number(id)} /> : <SessionManagePage id={id} />;
}
