import Link from 'next/link';
import { ArtPanel, Button } from 'design-system';
import type { Service } from '@/entities/schedule';
import { routes } from '@/shared/config';

/* `other` é a outra opção de encontro; sem ela, a pessoa está mudando um horário. */
export const NoSlots = ({ other }: { other?: Service }) => (
  <ArtPanel art="moon">
    <h2>Nenhum horário livre nos próximos 30 dias</h2>
    <p>
      {other
        ? 'Novos horários aparecem aqui todos os dias. Volte em breve ou veja a outra opção de encontro.'
        : 'Seu horário atual continua marcado.'}
    </p>
    {other && (
      <Button as={Link} href={routes.pick(other)}>
        Ver {other === 'aula' ? 'aula particular' : 'mentoria'}
      </Button>
    )}
  </ArtPanel>
);
