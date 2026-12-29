import type { bookingActions as Actions, useDraft as UseDraft } from './draft';

/* Cada carregamento do módulo é uma visita nova à página, na mesma aba. */
async function openPage() {
  jest.resetModules();
  const { renderHook } = await import('@testing-library/react/pure');
  const { bookingActions, useDraft } = (await import('./draft')) as {
    bookingActions: typeof Actions;
    useDraft: typeof UseDraft;
  };
  return { actions: bookingActions, draft: () => renderHook(() => useDraft()).result.current };
}
const slot = { start: Date.UTC(2027, 0, 12, 13), kind: 'free' as const };

beforeEach(() => sessionStorage.clear());

it('keeps the time, the answers and the request id after a reload', async () => {
  const { actions } = await openPage();
  actions.quick('mentoria', slot);
  actions.write('name', 'Maria');
  const id = actions.sessionId();

  const reloaded = await openPage();
  expect(reloaded.draft()).toMatchObject({ slot, form: { name: 'Maria' }, sessionId: id });
});

it('forgets everything once the meeting is booked', async () => {
  const { actions } = await openPage();
  actions.quick('mentoria', slot);
  actions.write('email', 'maria@example.com');
  actions.finish();
  expect(sessionStorage).toHaveLength(0);

  const reloaded = await openPage();
  expect(reloaded.draft()).toMatchObject({ slot: null, form: {}, done: false });
});

it('starts empty when what was stored cannot be read', async () => {
  const { actions } = await openPage();
  actions.write('name', 'Maria');
  sessionStorage.setItem(sessionStorage.key(0)!, '{');
  expect((await openPage()).draft().form).toEqual({});
});

it('still works when the browser refuses to store', async () => {
  const refuse = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('QuotaExceededError');
  });
  const { actions, draft } = await openPage();
  actions.write('name', 'Maria');
  expect(draft().form.name).toBe('Maria');
  refuse.mockRestore();
});
