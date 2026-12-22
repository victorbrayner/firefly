import { fireEvent, render, screen } from '@testing-library/react';
import { Segmented } from './Segmented';

it('marks the current option and reports a new one', () => {
  const onChange = jest.fn();
  render(
    <Segmented
      label="Tipo"
      value="free"
      onChange={onChange}
      options={[
        { value: 'free', label: 'Grátis' },
        { value: 'premium', label: 'Premium' },
      ]}
    />
  );
  expect(screen.getByRole('button', { name: 'Grátis' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Premium' }));
  expect(onChange).toHaveBeenCalledWith('premium');
});
