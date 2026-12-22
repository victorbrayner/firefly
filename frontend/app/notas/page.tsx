import type { Metadata } from 'next';

export { NotesPage as default } from '@/_pages/notes';
export const metadata: Metadata = { title: 'Notas' };
// Os dados vêm do backend a cada request; não há o que pré-renderizar no build.
export const dynamic = 'force-dynamic';
