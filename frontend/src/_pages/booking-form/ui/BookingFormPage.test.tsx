import { fireEvent, render, screen } from '@testing-library/react';
import { bookingActions } from '@/features/book-meeting';
import { BookingFormPage } from './BookingFormPage';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/agendar/dados',
}));
jest.mock('../api/book-session-action', () => ({ bookSessionAction: jest.fn() }));

it('removes each error as soon as its field is right', () => {
  bookingActions.quick('mentoria', { start: Date.UTC(2027, 0, 12, 13), kind: 'free' });
  render(<BookingFormPage />);
  const name = screen.getByLabelText('Nome');
  const email = screen.getByLabelText('E-mail');

  // Antes do primeiro envio, ninguém é corrigido enquanto escreve.
  fireEvent.change(email, { target: { value: 'maria' } });
  expect(email).not.toHaveAttribute('aria-invalid', 'true');

  fireEvent.click(screen.getByRole('button', { name: 'Confirmar mentoria' }));
  expect(screen.getByText('Escreva o seu nome.')).toBeInTheDocument();
  expect(email).toHaveAttribute('aria-invalid', 'true');

  fireEvent.change(name, { target: { value: 'Maria' } });
  expect(screen.queryByText('Escreva o seu nome.')).not.toBeInTheDocument();
  expect(email).toHaveAttribute('aria-invalid', 'true');

  fireEvent.change(email, { target: { value: 'maria@example.com' } });
  expect(email).not.toHaveAttribute('aria-invalid', 'true');

  fireEvent.click(screen.getByRole('radio', { name: 'Sim' }));
  expect(screen.queryByText('Escolha sim ou não.')).not.toBeInTheDocument();
});
