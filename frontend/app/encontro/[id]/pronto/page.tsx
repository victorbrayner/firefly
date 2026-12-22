import type { Metadata } from 'next';
import { MeetingConfirmedPage } from '@/_pages/meeting-confirmed';

export const metadata: Metadata = { title: 'Encontro marcado' };

export default async function Page({ params }: PageProps<'/encontro/[id]/pronto'>) {
  return <MeetingConfirmedPage id={Number((await params).id)} />;
}
