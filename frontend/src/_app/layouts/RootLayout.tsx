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

// A prévia e o desenvolvimento ficam fora dos buscadores.
const isPublic = process.env.SITE_URL === 'https://firefly.brayner.dev';

export const metadata: Metadata = {
  // Endereço completo da imagem de compartilhamento (app/opengraph-image.png).
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : null,
  title: { default: 'Firefly: mentoria grátis de carreira em TI', template: '%s | Firefly' },
  description: 'Converse por 30 minutos, de graça, sobre a sua carreira em TI. Tudo online.',
  openGraph: { type: 'website', locale: 'pt_BR', siteName: 'Firefly' },
  twitter: { card: 'summary_large_image' },
  robots: { index: isPublic, follow: isPublic },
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
