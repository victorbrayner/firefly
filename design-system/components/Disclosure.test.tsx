import { fireEvent, render, screen } from '@testing-library/react';
import { Disclosure } from './Disclosure';

it('shows the answer only after the question is chosen', () => {
  render(<Disclosure title="É grátis?">Sim.</Disclosure>);
  const details = screen.getByRole('group');
  expect(details).not.toHaveAttribute('open');
  fireEvent.click(screen.getByText('É grátis?'));
  expect(details).toHaveAttribute('open');
  expect(screen.getByText('Sim.')).toBeInTheDocument();
});
