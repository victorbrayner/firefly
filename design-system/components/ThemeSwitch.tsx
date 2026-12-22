'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { currentTheme, setTheme, subscribeTheme, type Theme } from '../theme/theme';
import css from './ThemeSwitch.module.css';

const OPTIONS: [Theme, string, ReactNode][] = [
  [
    'light',
    'Tema claro',
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5" />
    </>,
  ],
  [
    'dark',
    'Tema escuro',
    <path key="moon" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  ],
];

export function ThemeSwitch() {
  const theme = useSyncExternalStore<Theme>(subscribeTheme, currentTheme, () => 'light');
  return (
    <div className={css.themes} role="group" aria-label="Tema">
      {OPTIONS.map(([value, label, icon]) => (
        <button
          key={value}
          type="button"
          data-sweep=""
          data-theme-option={value}
          aria-pressed={theme === value}
          aria-label={label}
          title={label}
          onClick={() => setTheme(value)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {icon}
          </svg>
        </button>
      ))}
    </div>
  );
}
