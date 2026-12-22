import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Notas',
  description: 'Next.js frontend scaffold',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
