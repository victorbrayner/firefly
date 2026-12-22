/**
 * @jest-environment node
 */
import { createNoteAction } from './create-note-action';

afterEach(() => delete process.env.HIDE_EXAMPLE);

it('writes nothing on the published site, even when called without the page', async () => {
  process.env.HIDE_EXAMPLE = 'true';
  global.fetch = jest.fn();
  const form = new FormData();
  form.set('title', 'Visitante');

  await expect(createNoteAction({ error: null }, form)).resolves.toEqual({
    error: 'Indisponível.',
  });
  expect(global.fetch).not.toHaveBeenCalled();
});
