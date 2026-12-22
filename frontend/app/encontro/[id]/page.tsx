import type { Metadata } from 'next';
import { MeetingManagePage } from '@/_pages/meeting-manage';

export const metadata: Metadata = { title: 'Seu encontro' };

export default async function Page({ params }: PageProps<'/encontro/[id]'>) {
  return <MeetingManagePage id={Number((await params).id)} />;
}
