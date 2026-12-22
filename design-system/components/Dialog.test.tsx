import { fireEvent, render, screen } from '@testing-library/react';
import { Button } from './Button';
import { Dialog } from './Dialog';

beforeAll(() => {
  // O jsdom não implementa showModal.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

const ui = (open: boolean, onClose = () => {}) => (
  <div data-density="dense">
    <Dialog open={open} onClose={onClose} title="Sair?" actions={<Button>Ficar</Button>}>
      Você perde o horário.
    </Dialog>
  </div>
);

it('opens with a name, outside the area that opened it, focusing the safe action', () => {
  render(ui(true));
  const dialog = screen.getByRole('dialog', { name: 'Sair?' });
  expect(dialog.parentElement).toBe(document.body);
  expect(screen.getByRole('button', { name: 'Ficar' })).toHaveFocus();
});

it('asks to close on Esc and closes when told to', () => {
  const onClose = jest.fn();
  const { rerender } = render(ui(true, onClose));
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
  expect(onClose).toHaveBeenCalledTimes(1);
  rerender(ui(false));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
