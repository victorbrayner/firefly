'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Badge, Brand, TextButton, ThemeSwitch } from 'design-system';
import { useSchedule } from '@/entities/schedule';
import { routes } from '@/shared/config';
import { plural } from '@/shared/lib';
import { signOutAction } from './sign-out-action';
import css from './mentor-layout.module.css';

/* No celular o menu vira uma barra embaixo, com ícone: os nomes precisam ser curtos. */
const NAV: [href: string, label: string, icon: ReactNode][] = [
  [routes.mentor, 'Agenda', <path key="i" d="M4 6h16v14H4zM4 11h16M8 3v5M16 3v5" />],
  [
    routes.mentorHours,
    'Horários',
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" />
    </>,
  ],
  [
    routes.mentorStudents,
    'Alunos',
    <>
      <circle cx="9" cy="8" r="4" />
      <path d="M2 20a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M19 14a7 7 0 0 1 3 6" />
    </>,
  ],
  [
    routes.mentorPrices,
    'Preços',
    <>
      <path d="M3 4h9l9 9-8 8-10-9z" />
      <circle cx="8" cy="9" r="1" />
    </>,
  ],
  [routes.mentorReports, 'Relatórios', <path key="i" d="M4 20h16M7 16v-5M12 16V5M17 16V9" />],
];

export function MentorLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const schedule = useSchedule();
  const toMark =
    schedule?.meetings.filter(({ status, start }) => status === 'confirmed' && start < schedule.now)
      .length ?? 0;
  return (
    <div className={css.admin} data-app="" data-density="dense">
      <nav className={css.side} aria-label="Área do mentor">
        <div className={css.sideTop}>
          <Brand as={Link} href={routes.mentor} />
          <div className={css.tools}>
            <ThemeSwitch />
            <form action={signOutAction}>
              <TextButton type="submit">Sair</TextButton>
            </form>
          </div>
        </div>
        <ul>
          {NAV.map(([href, label, icon]) => (
            <li key={href}>
              <Link href={href} aria-current={href === path ? 'page' : undefined}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {icon}
                </svg>
                <span>{label}</span>
                {href === routes.mentor && toMark > 0 && (
                  <Badge
                    count={toMark}
                    label={`${plural(toMark, 'presença', 'presenças')} para marcar`}
                  />
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <main>{children}</main>
    </div>
  );
}
