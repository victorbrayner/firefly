import { unstable_rethrow } from 'next/navigation';
import { ApiError } from '@/shared/api';

/* Explica a falha do Google; o redirecionamento para o login segue adiante. */
export function calendarProblem(error: unknown): string {
  unstable_rethrow(error);
  console.error('A Google Agenda não respondeu como esperado.', error);
  if (error instanceof ApiError && error.status === 404)
    return 'Esse encontro não está mais na sua Google Agenda.';
  if (error instanceof ApiError && error.body.includes('"disconnected"'))
    return 'O Firefly perdeu o acesso à sua Google Agenda. Clique em Sair e entre de novo para religar.';
  return 'Não foi possível falar com a Google Agenda agora. Tente de novo em alguns minutos.';
}
