import type { CSSProperties } from 'react';
import css from './BarTable.module.css';
import { Panel } from './Panel';

export function BarTable({ title, rows }: { title: string; rows: [label: string, n: number][] }) {
  const max = Math.max(...rows.map(([, n]) => n));
  return (
    <Panel>
      <h2>{title}</h2>
      <table className={css.bars} data-ui="bars">
        <tbody>
          {rows.map(([label, n]) => (
            <tr key={label} title={`${label}: ${n}`}>
              <th scope="row">{label}</th>
              <td>
                <i style={{ '--w': `${(n / max) * 100}%` } as CSSProperties} />
              </td>
              <td>{n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
