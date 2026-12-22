import { describePeriod } from './describePeriod';

it.each([
  ['2027-01-06T14:00', '2027-01-06T15:30', 'Quarta, 6 de janeiro, 14:00 às 15:30'],
  ['2027-01-06T00:00', '2027-01-07T00:00', 'Quarta, 6 de janeiro, dia inteiro'],
  ['2027-01-06T00:00', '2027-01-09T00:00', '6 a 8 de janeiro, dia inteiro'],
  [
    '2027-01-06T22:00',
    '2027-01-07T01:00',
    'Quarta, 6 de janeiro, 22:00 até Quinta, 7 de janeiro, 01:00',
  ],
])('describes %s to %s', (start, end, text) => {
  expect(describePeriod(Date.parse(`${start}-03:00`), Date.parse(`${end}-03:00`))).toBe(text);
});
