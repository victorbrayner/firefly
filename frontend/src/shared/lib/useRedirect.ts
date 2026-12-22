'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/* Para telas que não fazem sentido sem um passo anterior. */
export function useRedirect(when: boolean, to: string) {
  const router = useRouter();
  useEffect(() => {
    if (when) router.replace(to);
  }, [when, to, router]);
}
