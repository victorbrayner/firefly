import { dateParts } from './calendar';

const formatters = new Map<string, Intl.DateTimeFormat>();
function format(time: number, options: Intl.DateTimeFormatOptions) {
  const key = JSON.stringify(options);
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: 'America/Sao_Paulo' });
    formatters.set(key, formatter);
  }
  return formatter.format(time);
}
const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

export const formatTime = (time: number) => format(time, { hour: '2-digit', minute: '2-digit' });
/* 1º de janeiro */
export const formatDate = (time: number) =>
  format(time, { day: 'numeric', month: 'long' }).replace(/^1 /, '1º ');
/* Quarta, 7 de janeiro */
export const formatDay = (time: number) =>
  capitalize(`${format(time, { weekday: 'long' }).replace('-feira', '')}, ${formatDate(time)}`);
export const formatShortDate = (time: number) => format(time, { day: '2-digit', month: '2-digit' });
export const formatFullDate = (time: number) =>
  format(time, { day: '2-digit', month: '2-digit', year: 'numeric' });
export const formatMonth = (time: number) =>
  capitalize(format(time, { month: 'long', year: 'numeric' }));

/* 24 a 27 de dezembro */
export function formatPeriod(first: number, last: number) {
  if (first === last) return formatDay(first);
  const [a, b] = [dateParts(first), dateParts(last)];
  const sameMonth = a.month === b.month && a.year === b.year;
  return `${sameMonth ? formatDate(first).split(' ')[0] : formatDate(first)} a ${formatDate(last)}`;
}

export const formatMoney = (value: number) =>
  `R$\u00a0${value.toLocaleString('pt-BR', {
    minimumFractionDigits: value % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
export const formatPrice = (value: number) => (value ? formatMoney(value) : 'Grátis');
export const formatDuration = (minutes: number) =>
  minutes < 60 ? `${minutes} minutos` : minutes === 60 ? '1 hora' : `${minutes / 60} horas`;
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
