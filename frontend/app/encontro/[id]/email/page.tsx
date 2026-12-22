import type { Metadata } from 'next';
import { MeetingEmailPage } from '@/_pages/meeting-email';

export const metadata: Metadata = { title: 'E-mail de confirmação' };

export default async function Page({ params }: PageProps<'/encontro/[id]/email'>) {
  return <MeetingEmailPage id={Number((await params).id)} />;
}
