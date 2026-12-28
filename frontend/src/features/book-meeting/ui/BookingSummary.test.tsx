import { render, screen } from '@testing-library/react';
import { BookingSummary } from './BookingSummary';

const start = Date.UTC(2027, 0, 6, 13); // 10:00 em Brasília

it('does not repeat that a free meeting is free', () => {
  render(
    <BookingSummary kind="free" start={start} minutes={30} price={0}>
      Trocar
    </BookingSummary>
  );
  expect(screen.getByText('10:00 às 10:30')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Mentoria grátis' })).toBeInTheDocument();
  expect(screen.queryByText('Grátis')).not.toBeInTheDocument();
});

it('shows the price of a paid meeting', () => {
  render(
    <BookingSummary kind="premium" start={start} minutes={30} price={50}>
      Trocar
    </BookingSummary>
  );
  expect(screen.getByText(/R\$\s50/)).toBeInTheDocument();
});
