import { Suspense, type ReactNode } from 'react';
import { BackupAlert } from './BackupAlert';
import { GoogleAlert } from './GoogleAlert';
import { MentorMenu } from './MentorMenu';
import { ToMark } from './ToMark';
import css from './mentor-layout.module.css';

export function MentorLayout({ children }: { children: ReactNode }) {
  // A página não espera pela contagem.
  const toMark = (
    <Suspense fallback={null}>
      <ToMark />
    </Suspense>
  );
  return (
    <div className={css.admin} data-app="" data-density="dense">
      <MentorMenu toMark={toMark} />
      <main>
        <Suspense fallback={null}>
          <GoogleAlert />
        </Suspense>
        <Suspense fallback={null}>
          <BackupAlert />
        </Suspense>
        {children}
      </main>
    </div>
  );
}
