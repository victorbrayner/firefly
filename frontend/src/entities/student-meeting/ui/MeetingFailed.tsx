import { ArtPanel, Button } from 'design-system';

/* O encontro existe, mas a API não respondeu. */
export const MeetingFailed = ({ href }: { href: string }) => (
  <ArtPanel art="tangle">
    <h1>Não foi possível carregar o encontro</h1>
    <p>Ele continua marcado. Espere alguns segundos e tente de novo.</p>
    {/* Recarrega a página inteira, para buscar de novo. */}
    <Button as="a" variant="primary" href={href}>
      Tentar de novo
    </Button>
  </ArtPanel>
);
