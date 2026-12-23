import { unstable_rethrow } from 'next/navigation';
import { BackupStatusSchema, type BackupStatus } from 'contracts';
import { Button, Note } from 'design-system';
import { mentorRequest } from '@/entities/mentor-session';
import { startLoginAction } from '@/_pages/mentor-login';
import css from './mentor-layout.module.css';

/* Cópia de segurança parada. Sem ligação nenhuma com o Google, quem avisa é o GoogleAlert. */
export async function BackupAlert() {
  const backup = await loadStatus();
  if (backup?.status === 'notAllowed')
    return (
      <div className={css.alert} role="alert">
        <Note>
          <p>
            <strong>As cópias de segurança estão desligadas.</strong> Falta deixar o Firefly guardar
            arquivos no seu Google Drive. Ele só enxerga os que ele mesmo criar.
          </p>
          <form action={startLoginAction}>
            <Button size="small" type="submit">
              Permitir no Google
            </Button>
          </form>
        </Note>
      </div>
    );
  if (backup?.status === 'late')
    return (
      <div className={css.alert} role="alert">
        <Note>
          <p>
            <strong>A cópia de segurança está atrasada.</strong>{' '}
            {backup.lastDay
              ? `A última é de ${backup.lastDay.split('-').reverse().join('/')}.`
              : 'Nenhuma foi feita ainda.'}{' '}
            Veja se há espaço no seu Google Drive.
          </p>
        </Note>
      </div>
    );
  return null;
}

async function loadStatus(): Promise<BackupStatus | null> {
  try {
    return await mentorRequest('/backups/status', BackupStatusSchema);
  } catch (error) {
    unstable_rethrow(error);
    console.error('A cópia de segurança não foi conferida.', error);
    return null;
  }
}
