import { fireEvent, render, screen } from '@testing-library/react';
import { RadioField, TextField } from './Field';

describe('TextField', () => {
  it('links the label and the error to the field', () => {
    render(<TextField label="Nome" name="name" error="Escreva o seu nome." />);
    const field = screen.getByRole('textbox', { name: 'Nome' });
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription('Escreva o seu nome.');
  });

  it('has no error state by default', () => {
    render(<TextField label="Nome" name="name" />);
    expect(screen.getByRole('textbox', { name: 'Nome' })).toBeValid();
  });
});

describe('RadioField', () => {
  it('names the group and reports the choice', () => {
    const onChange = jest.fn();
    render(
      <RadioField
        label="Primeira vez?"
        name="firstTime"
        options={['Sim', 'Não']}
        value={undefined}
        onChange={onChange}
      />
    );
    expect(screen.getByRole('group', { name: 'Primeira vez?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Não' }));
    expect(onChange).toHaveBeenCalledWith('Não');
  });
});
