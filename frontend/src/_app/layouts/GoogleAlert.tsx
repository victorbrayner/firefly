import { unstable_rethrow } from 'next/navigation';
import { CalendarStatusSchema } from 'contracts';
import { Button, Note } from 'design-system';
import { mentorRequest } from '@/entities/mentor-session';
import { startLoginAction } from '@/_pages/mentor-login';
import css from './mentor-layout.module.css';

/* Sem a autorização do Google, nada mais funciona direito: o aviso aparece em toda a área. */
export async function GoogleAlert() {
  if (!(await lostGoogle())) return null;
  return (
    <div className={css.alert} role="alert">
      <Note>
        <p>
          <strong>O Firefly perdeu o acesso à sua Google Agenda.</strong> Até você ligar de novo, os
          encontros ficam sem sala, e os seus compromissos não tiram horários da agenda.
        </p>
        <form action={startLoginAction}>
          <Button size="small" type="submit">
            Ligar de novo
          </Button>
        </form>
      </Note>
    </div>
  );
}

async function lostGoogle(): Promise<boolean> {
  try {
    const { google } = await mentorRequest('/calendar/status', CalendarStatusSchema);
    return google === 'disconnected';
  } catch (error) {
    unstable_rethrow(error);
    console.error('A ligação com o Google não foi conferida.', error);
    return false;
  }
}
