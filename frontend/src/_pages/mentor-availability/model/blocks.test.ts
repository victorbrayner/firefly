import { covers, describeBlock, parseBlock } from './blocks';

const today = '2026-12-22';

describe('parseBlock', () => {
  it('reads a period, or a single day when the end is empty', () => {
    expect(parseBlock({ from: '2026-12-24', to: '2026-12-26' }, today)).toEqual({
      block: { first: '2026-12-24', last: '2026-12-26' },
    });
    expect(parseBlock({ from: today, to: '' }, today)).toEqual({
      block: { first: today, last: today },
    });
  });
  it.each([
    [{ from: '', to: '' }, 'from'],
    [{ from: '2026-12-21', to: '' }, 'from'],
    [{ from: '2026-12-24', to: '2026-12-23' }, 'to'],
    [{ from: '2026-12-24', to: '2027-12-23' }, 'to'],
    [{ from: '2027-12-23', to: '' }, 'from'],
  ])('refuses %j, pointing at the field "%s"', (input, field) => {
    expect(parseBlock(input, today)).toMatchObject({ field });
  });
});

it('covers both ends of the period, in Brasília time', () => {
  const block = { first: '2026-12-24', last: '2026-12-25' };
  const at = (time: string) => covers(block, Date.parse(`${time}-03:00`));
  expect(at('2026-12-24T00:00')).toBe(true);
  expect(at('2026-12-25T23:30')).toBe(true);
  expect(at('2026-12-23T23:30')).toBe(false);
  expect(at('2026-12-26T00:00')).toBe(false);
});

it('names a single day and a period', () => {
  expect(describeBlock({ first: '2026-12-24', last: '2026-12-24' })).toBe('Quinta, 24 de dezembro');
  expect(describeBlock({ first: '2026-12-24', last: '2026-12-26' })).toBe('24 a 26 de dezembro');
});
