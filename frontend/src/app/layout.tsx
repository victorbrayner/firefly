import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Notas',
  description: 'A free scheduling platform connecting mentors and students.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
