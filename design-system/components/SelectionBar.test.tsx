import { render, screen } from '@testing-library/react';
import { SelectionBar } from './SelectionBar';

it('announces the choice in a region that was already on the page', () => {
  const action = <button>Continuar</button>;
  const { rerender } = render(<SelectionBar choice={null} action={action} />);
  const region = screen.getByRole('status');
  expect(region).toBeEmptyDOMElement();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();

  const choice = { title: 'Terça, 10:00', detail: 'Mentoria grátis' };
  rerender(<SelectionBar choice={choice} action={action} />);
  expect(screen.getByRole('status')).toBe(region);
  expect(region).toHaveTextContent('Terça, 10:00. Mentoria grátis');
  expect(screen.getByRole('button')).toBeInTheDocument();
});
