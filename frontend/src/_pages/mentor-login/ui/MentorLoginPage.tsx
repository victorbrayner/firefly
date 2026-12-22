import { ArtPanel, FieldError } from 'design-system';
import { PageTitle, StudentShell } from '@/shared/ui';
import { startLoginAction } from '../api/start-login-action';
import { problemText } from '../model/problems';
import { LoginButton } from './LoginButton';

type Props = { searchParams: Promise<{ erro?: string | string[] }> };

export async function MentorLoginPage({ searchParams }: Props) {
  const problem = problemText((await searchParams).erro);
  return (
    <StudentShell narrow>
      <ArtPanel art="bridge">
        <PageTitle>Área do mentor</PageTitle>
        {problem ? (
          <FieldError role="alert">{problem}</FieldError>
        ) : (
          <p>Entre com a sua conta do Google para ver a agenda.</p>
        )}
        <form action={startLoginAction}>
          <LoginButton />
        </form>
      </ArtPanel>
    </StudentShell>
  );
}
