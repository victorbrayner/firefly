import { Button, Panel } from 'design-system';
import { findMeeting, MeetingFailed, SessionFacts } from '@/entities/student-meeting';
import { CONTACT_EMAIL, routes } from '@/shared/config';
import { PageTitle, StudentShell } from '@/shared/ui';

/* Mentoria aberta pelo link do e-mail. Mudar e cancelar ainda são feitos por mensagem. */
export async function SessionManagePage({ id }: { id: string }) {
  const meeting = await findMeeting(id);
  if (!meeting)
    return (
      <StudentShell narrow help>
        <MeetingFailed href={routes.meeting(id)} />
      </StudentShell>
    );
  return (
    <StudentShell narrow help>
      <PageTitle>Seu encontro</PageTitle>
      <Panel as="div" tone="night">
        <SessionFacts meeting={meeting} />
      </Panel>
      <p>Para mudar ou cancelar, escreva para mim até 24 horas antes.</p>
      <Button as="a" variant="primary" href={`mailto:${CONTACT_EMAIL}`}>
        Escrever para mim
      </Button>
    </StudentShell>
  );
}
