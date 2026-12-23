import type { Meeting } from 'contracts';
import { Facts } from 'design-system';
import { formatDay, formatTime } from '@/shared/lib';

/* O encontro como o aluno o vê, com a entrada da sala. */
export function SessionFacts({
  meeting: { start, end, meetLink, canceled },
}: {
  meeting: Meeting;
}) {
  const [from, to] = [start, end].map((text) => Date.parse(text));
  return (
    <Facts
      struck={canceled}
      items={[
        { label: 'Encontro', value: 'Mentoria grátis' },
        { label: 'Data', value: formatDay(from) },
        { label: 'Horário', value: `${formatTime(from)} às ${formatTime(to)} (Brasília)` },
        {
          label: 'Onde',
          value: canceled ? (
            'Google Meet'
          ) : meetLink ? (
            <a href={meetLink} target="_blank" rel="noopener noreferrer">
              Entrar na sala do Google Meet
            </a>
          ) : (
            'Google Meet. O link ainda não ficou pronto e vai aparecer aqui.'
          ),
        },
      ]}
    />
  );
}
