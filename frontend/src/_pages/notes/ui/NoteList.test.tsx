import { render, screen } from '@testing-library/react';
import { NoteList } from './NoteList';

describe('NoteList', () => {
  it('renders an empty state', () => {
    render(<NoteList notes={[]} />);
    expect(screen.getByText('Nenhuma nota ainda.')).toBeInTheDocument();
  });

  it('renders one item per note', () => {
    render(
      <NoteList
        notes={[
          { id: '1', title: 'Primeira', createdAt: '2026-01-01T00:00:00.000Z' },
          { id: '2', title: 'Segunda', createdAt: '2026-01-02T00:00:00.000Z' },
        ]}
      />
    );
    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['Primeira', 'Segunda']);
  });
});
