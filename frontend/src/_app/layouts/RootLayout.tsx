import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { Gabarito, Lexend } from 'next/font/google';
import { themeScript, Toaster } from 'design-system';
import 'design-system/styles/index.css';

const gabarito = Gabarito({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-gabarito',
});
const lexend = Lexend({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-lexend',
});

export const metadata: Metadata = {
  title: { default: 'Firefly: mentoria de carreira em TI', template: '%s | Firefly' },
  description: 'Converse por 30 minutos, de graça, sobre a sua carreira em TI. Tudo online.',
  // Sai no lançamento: por enquanto a agenda é de demonstração.
  robots: { index: false, follow: false },
};

export function RootLayout({ children }: { children: ReactNode }) {
  return (
    // O script do tema muda os atributos antes de o React assumir a página.
    <html
      lang="pt-BR"
      className={`${gabarito.variable} ${lexend.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
