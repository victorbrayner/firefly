import css from './DayBar.module.css';

const FROM = 7 * 60;
const TO = 22 * 60;
const percent = (minutes: number) => ((minutes - FROM) / (TO - FROM)) * 100;

/* Desenho do dia, das 7h às 22h, com as faixas de atendimento (em minutos). */
export function DayBar({ ranges }: { ranges: { start: number; end: number; premium: boolean }[] }) {
  return (
    <>
      <div className={css.bar} aria-hidden="true">
        {ranges.map(({ start, end, premium }) => (
          <i
            key={start}
            className={premium ? css.premium : undefined}
            style={{ left: `${percent(start)}%`, width: `${percent(end) - percent(start)}%` }}
          />
        ))}
      </div>
      <div className={css.barScale} aria-hidden="true">
        <span>7h</span>
        <span>12h</span>
        <span>17h</span>
        <span>22h</span>
      </div>
    </>
  );
}
