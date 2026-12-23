import { unstable_rethrow } from 'next/navigation';
import { Badge } from 'design-system';
import { loadAttendance } from '@/entities/attendance';
import { plural } from '@/shared/lib';

/* Quantas presenças faltam marcar. Sem resposta do servidor, o menu aparece sem o número. */
export async function ToMark() {
  const count = await countToMark();
  if (!count) return null;
  return <Badge count={count} label={`${plural(count, 'presença', 'presenças')} para marcar`} />;
}

async function countToMark(): Promise<number> {
  try {
    const { meetings } = await loadAttendance();
    return meetings.filter(({ attendance }) => !attendance).length;
  } catch (error) {
    unstable_rethrow(error);
    console.error('As presenças para marcar não foram contadas.', error);
    return 0;
  }
}
