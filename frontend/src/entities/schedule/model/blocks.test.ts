import { addBlock, isBlocked, parseBlock } from './blocks';

const now = Date.UTC(2026, 11, 22, 15); // 22/12/2026, meio-dia em Brasília
const day = (n: number) => Date.UTC(2026, 11, n, 3); // meia-noite em Brasília

describe('parseBlock', () => {
  it('reads a period, or a single day when the end is empty', () => {
    expect(parseBlock({ from: '2026-12-24', to: '2026-12-26' }, now)).toEqual({
      block: { first: day(24), last: day(26) },
    });
    expect(parseBlock({ from: '2026-12-22', to: '' }, now)).toEqual({
      block: { first: day(22), last: day(22) },
    });
  });
  it.each([
    [{ from: '', to: '' }, 'from'],
    [{ from: '2026-12-21', to: '' }, 'from'],
    [{ from: '2026-12-24', to: '2026-12-23' }, 'to'],
    [{ from: '2026-12-24', to: '2028-01-01' }, 'to'],
  ])('refuses %j, pointing at the field "%s"', (input, field) => {
    expect(parseBlock(input, now)).toMatchObject({ field });
  });
});

it('merges periods that touch or overlap, without changing the originals', () => {
  const first = { first: day(24), last: day(25) };
  expect(addBlock([first], { first: day(26), last: day(28) })).toEqual([
    { first: day(24), last: day(28) },
  ]);
  expect(first.last).toBe(day(25));
  expect(addBlock([first], { first: day(28), last: day(28) })).toHaveLength(2);
});

it('blocks both ends of the period', () => {
  const blocks = [{ first: day(24), last: day(25) }];
  expect([23, 24, 25, 26].map((n) => isBlocked(blocks, day(n)))).toEqual([
    false,
    true,
    true,
    false,
  ]);
});
