'use client';

import { useRef } from 'react';
import { cx } from '../lib';
import { useGlide } from '../motion/useGlide';
import css from './Segmented.module.css';

type Props<T extends string | number> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  small?: boolean;
} & ({ label: string; labelledBy?: never } | { labelledBy: string; label?: never });

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  small,
  label,
  labelledBy,
}: Props<T>) {
  const ref = useRef<HTMLDivElement>(null);
  useGlide(ref);
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      aria-labelledby={labelledBy}
      className={cx(css.seg, small && css.small)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
