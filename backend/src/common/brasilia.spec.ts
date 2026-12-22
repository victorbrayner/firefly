import { addDays, addMonths, dayInBrasilia } from './brasilia';

it('changes the day at midnight in Brasília, not in UTC', () => {
  expect(dayInBrasilia(new Date('2027-01-01T02:59:59Z'))).toBe('2026-12-31');
  expect(dayInBrasilia(new Date('2027-01-01T03:00:00Z'))).toBe('2027-01-01');
});

it('adds days across months and leap years', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
});

it('adds months across years', () => {
  expect(addMonths('2026-12', 2)).toBe('2027-02');
  expect(addMonths('2027-01', -1)).toBe('2026-12');
});
