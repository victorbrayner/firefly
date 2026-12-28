import css from './Chevron.module.css';

const PATHS = { left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7' };

export const Chevron = ({ to }: { to: keyof typeof PATHS }) => (
  <svg className={css.chevron} data-ui="chevron" viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[to]} />
  </svg>
);
