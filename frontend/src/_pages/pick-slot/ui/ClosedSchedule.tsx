import { ArtPanel, Button, Row } from 'design-system';
import { INSTAGRAM_URL, LINKEDIN_URL, routes } from '@/shared/config';

export const ClosedSchedule = () => (
  <ArtPanel art="moon">
    <h2>Nenhum horário aberto no momento</h2>
    <p>A próxima agenda será divulgada em breve. Eu aviso no Instagram e no LinkedIn.</p>
    <Row>
      <Button as="a" href={INSTAGRAM_URL} target="_blank" rel="noopener">
        Instagram
      </Button>
      <Button as="a" href={LINKEDIN_URL} target="_blank" rel="noopener">
        LinkedIn
      </Button>
    </Row>
  </ArtPanel>
);

export const OpeningsFailed = () => (
  <ArtPanel art="tangle">
    <h2>Não foi possível carregar os horários</h2>
    <p>O servidor não respondeu. Espere alguns segundos e tente de novo.</p>
    {/* Recarrega a página inteira, para buscar de novo. */}
    <Button as="a" variant="primary" href={routes.pick('mentoria')}>
      Tentar de novo
    </Button>
  </ArtPanel>
);
