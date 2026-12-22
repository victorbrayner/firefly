/* Datas no horário de Brasília, seja qual for o fuso do aparelho. O Brasil não tem horário de
   verão desde 2019, então a diferença é sempre a mesma. */
export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
const OFFSET = -3 * HOUR;

export const startOfDay = (time: number) => Math.floor((time + OFFSET) / DAY) * DAY - OFFSET;
export const addDays = (time: number, days: number) => time + days * DAY;

/* Partes da data, como em um relógio de parede em Brasília. */
export function dateParts(time: number) {
  const local = new Date(time + OFFSET);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth(),
    day: local.getUTCDate(),
    weekday: local.getUTCDay(),
  };
}

export const dayOf = (year: number, month: number, day: number) =>
  Date.UTC(year, month, day) - OFFSET;

export const toMinutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
export const toClock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/* Valor de <input type="date">. */
export const toDateInput = (time: number) => {
  const { year, month, day } = dateParts(time);
  return [year, month + 1, day].map((n) => String(n).padStart(2, '0')).join('-');
};
export const today = () => toDateInput(Date.now());
export const fromDateInput = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return year ? dayOf(year, month - 1, day) : NaN;
};
