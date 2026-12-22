const DAY = 86_400_000;
// O Brasil não tem horário de verão desde 2019: a diferença é sempre a mesma.
const OFFSET = -3 * 3_600_000;

/* Dias como texto (2027-01-31): comparar o texto é comparar as datas. */
export const dayInBrasilia = (instant: Date): string =>
  new Date(instant.getTime() + OFFSET).toISOString().slice(0, 10);

export const addDays = (day: string, count: number): string =>
  new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);
