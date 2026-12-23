const DAY = 86_400_000;
// O Brasil não tem horário de verão desde 2019: a diferença é sempre a mesma.
const OFFSET = -3 * 3_600_000;

/* Dias como texto (2027-01-31): comparar o texto é comparar as datas. */
export const dayInBrasilia = (instant: Date): string =>
  new Date(instant.getTime() + OFFSET).toISOString().slice(0, 10);

export const instantInBrasilia = (day: string, clock: string): Date =>
  new Date(`${day}T${clock}:00-03:00`);

export const addDays = (day: string, count: number): string =>
  new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);

/* Meses como texto (2027-01). */
export const monthInBrasilia = (instant: Date): string => dayInBrasilia(instant).slice(0, 7);

export const addMonths = (month: string, count: number): string => {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + count)).toISOString().slice(0, 7);
};
