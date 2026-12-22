import css from './Badge.module.css';

export function Badge({ count, label }: { count: number; label: string }) {
  return (
    <span data-ui="badge" className={css.badge}>
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">, {label}</span>
    </span>
  );
}
