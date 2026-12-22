import { monthsToShow } from './months';

const show = (released: string[]) =>
  monthsToShow('2026-12-22', released).map((item) => [item.name, item.released, item.next]);

it('starts with every month closed and the current one as the next', () => {
  expect(show([])).toEqual([
    ['Dezembro de 2026', false, true],
    ['Janeiro de 2027', false, false],
    ['Fevereiro de 2027', false, false],
  ]);
});

it('suggests the month after the last released one', () => {
  expect(show(['2027-01'])).toEqual([
    ['Dezembro de 2026', false, false],
    ['Janeiro de 2027', true, false],
    ['Fevereiro de 2027', false, true],
  ]);
  expect(show(['2026-12', '2027-01', '2027-02']).some(([, , next]) => next)).toBe(false);
});
