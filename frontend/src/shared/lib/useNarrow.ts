'use client';

import { useSyncExternalStore } from 'react';

const QUERY = '(max-width: 860px)';
const subscribe = (listener: () => void) => {
  const media = matchMedia(QUERY);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
};

/* Mesmo limite dos estilos: abaixo dele, uma coluna. */
export const useNarrow = () =>
  useSyncExternalStore(
    subscribe,
    () => matchMedia(QUERY).matches,
    () => false
  );
