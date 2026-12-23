import { Logger } from '@nestjs/common';
import type { Env } from '../config/env';
import { CalendarUnavailable } from './calendar';
import type { GoogleAccess } from './google-access';
import { GoogleCalendar } from './google-calendar';

const access = { token: jest.fn(async () => 'access'), forget: jest.fn() };
const calendar = new GoogleCalendar(
  { GOOGLE_CALENDAR_URL: 'https://calendar.test' } as Env,
  access as unknown as GoogleAccess,
);
const fetchMock = jest.spyOn(global, 'fetch');
const answer = (body: object | null, status = 200) =>
  fetchMock.mockResolvedValueOnce(
    body ? Response.json(body, { status }) : new Response(null, { status }),
  );
const sent = (call = 0) => {
  const [url, init] = fetchMock.mock.calls[call];
  return { url: String(url), method: init?.method, body: JSON.parse(String(init?.body ?? 'null')) };
};

const id = '7f1b2c3d-0000-4000-8000-0123456789ab';
const when = {
  start: new Date('2027-01-05T22:00:00.000Z'),
  end: new Date('2027-01-05T22:30:00.000Z'),
};
const timed = (day: string) => ({
  start: { dateTime: `${day}T19:00:00-03:00` },
  end: { dateTime: `${day}T20:00:00-03:00` },
});
const withLink = {
  conferenceData: {
    entryPoints: [{ entryPointType: 'video', uri: 'https://meet.google.com/abc' }],
  },
};

beforeEach(() => {
  fetchMock.mockReset();
  jest.spyOn(Logger.prototype, 'warn').mockImplementation();
});

it('counts busy events, whole days included, from every page', async () => {
  answer({
    items: [
      timed('2027-01-05'),
      { start: { date: '2027-01-06' }, end: { date: '2027-01-08' } },
      { ...timed('2027-01-09'), transparency: 'transparent' },
      { ...timed('2027-01-10'), status: 'cancelled' },
      { ...timed('2027-01-11'), attendees: [{ self: true, responseStatus: 'declined' }] },
    ],
    nextPageToken: 'more',
  });
  answer({ items: [{ ...timed('2027-01-12'), attendees: [{ responseStatus: 'declined' }] }] });

  const periods = await calendar.busy(when);
  expect(periods.map(({ start, end }) => [start.toISOString(), end.toISOString()])).toEqual([
    ['2027-01-05T22:00:00.000Z', '2027-01-05T23:00:00.000Z'],
    ['2027-01-06T03:00:00.000Z', '2027-01-08T03:00:00.000Z'],
    ['2027-01-12T22:00:00.000Z', '2027-01-12T23:00:00.000Z'],
  ]);
  expect(sent(1).url).toContain('pageToken=more');
});

it('creates the event with its own room and invites nobody', async () => {
  answer(withLink);
  const event = { id, ...when, title: 'Mentoria', description: 'Texto' };
  await expect(calendar.create(event)).resolves.toEqual({
    meetLink: 'https://meet.google.com/abc',
  });
  const { url, body } = sent();
  expect(url).toContain('conferenceDataVersion=1');
  expect(url).toContain('sendUpdates=none');
  expect(body).toMatchObject({
    id: '7f1b2c3d0000400080000123456789ab',
    summary: 'Mentoria',
    start: { dateTime: '2027-01-05T22:00:00.000Z' },
    conferenceData: { createRequest: { requestId: id } },
  });
  expect(body).not.toHaveProperty('attendees');
});

it('waits for a room that is not ready, and gives up without failing', async () => {
  answer({});
  answer(withLink);
  const event = { id, ...when, title: 'Mentoria', description: '' };
  await expect(calendar.create(event)).resolves.toEqual({
    meetLink: 'https://meet.google.com/abc',
  });

  fetchMock.mockImplementation(async () => Response.json({}));
  await expect(calendar.create(event)).resolves.toEqual({ meetLink: null });
});

it('reuses the event when a previous attempt already created it', async () => {
  answer({}, 409);
  answer(withLink);
  await expect(
    calendar.create({ id, ...when, title: 'Mentoria', description: '' }),
  ).resolves.toEqual({ meetLink: 'https://meet.google.com/abc' });
});

it('moves an event and tells when it is no longer there', async () => {
  answer({ status: 'confirmed' });
  await expect(calendar.move(id, when)).resolves.toBe(true);
  expect(sent()).toMatchObject({
    method: 'PATCH',
    body: { end: { dateTime: when.end.toISOString() } },
  });
  answer({ status: 'cancelled' });
  await expect(calendar.move(id, when)).resolves.toBe(false);
  answer({}, 404);
  await expect(calendar.move(id, when)).resolves.toBe(false);
});

it('locates events moved out of the period or deleted, asking only for those', async () => {
  const [kept, moved, deleted, gone] = ['a', 'b', 'c', 'd'].map((letter) => ({
    id: id.replace('7f', `${letter}f`),
    ...when,
  }));
  answer({ items: [{ id: kept.id.replaceAll('-', ''), ...timed('2027-01-05') }] });
  answer({ status: 'confirmed', ...timed('2027-02-01') });
  answer({ status: 'cancelled', ...timed('2027-01-05') });
  answer({}, 404);
  const found = await calendar.locate([kept, moved, deleted, gone]);
  expect(fetchMock).toHaveBeenCalledTimes(4);
  expect(found.get(kept.id)?.start).toEqual(when.start);
  expect(found.get(moved.id)?.start.toISOString()).toBe('2027-02-01T22:00:00.000Z');
  expect([found.get(deleted.id), found.get(gone.id)]).toEqual([null, null]);
});

it('removes an event, even one already gone', async () => {
  answer(null, 204);
  await calendar.remove(id);
  expect(sent().method).toBe('DELETE');
  answer({}, 410);
  await calendar.remove(id);
});

it('reports a Google failure as unavailable and drops a refused access', async () => {
  answer({ error: { errors: [{ reason: 'authError' }] } }, 401);
  await expect(calendar.busy(when)).rejects.toThrow(CalendarUnavailable);
  expect(access.forget).toHaveBeenCalled();
  fetchMock.mockRejectedValueOnce(new Error('offline'));
  await expect(calendar.remove(id)).rejects.toThrow(CalendarUnavailable);
});
