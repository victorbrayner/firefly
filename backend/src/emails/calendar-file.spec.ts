import { calendarFile } from './calendar-file';

const file = calendarFile({
  id: 'abc',
  start: new Date('2027-01-08T12:00:00.000Z'),
  end: new Date('2027-01-08T12:30:00.000Z'),
  revision: 2,
  changedAt: new Date('2026-12-23T10:00:00.000Z'),
  title: 'Carreira em TI: Ana; e, Victor',
  description: `Sala: https://meet.google.com/abc\n${'ção '.repeat(40)}`,
  location: 'Google Meet',
});

it('describes the event in UTC, escaping what the format reserves', () => {
  expect(file).toContain('DTSTART:20270108T120000Z\r\nDTEND:20270108T123000Z\r\n');
  expect(file).toContain('SEQUENCE:2\r\n');
  expect(file).toContain('SUMMARY:Carreira em TI: Ana\\; e\\, Victor\r\n');
  expect(file).toContain('abc\\nção');
});

it('folds long lines without breaking a letter', () => {
  const lines = file.split('\r\n');
  expect(Math.max(...lines.map((line) => Buffer.byteLength(line)))).toBeLessThanOrEqual(75);
  expect(file.replaceAll('\r\n ', '')).toContain('ção '.repeat(40));
});
