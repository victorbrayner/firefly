const path = require('path');

const isDev = process.env.NODE_ENV === 'development';

// O Next.js e o script do tema usam código dentro da página, daí o 'unsafe-inline'; o que vem de
// outros endereços é recusado. O login sai por um formulário que termina no Google.
const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: policy },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // O endereço do encontro é secreto: outros sites não ficam sabendo dele.
  { key: 'Referrer-Policy', value: 'same-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  // Raiz do monorepo: o standalone inclui os pacotes do workspace.
  outputFileTracingRoot: path.join(__dirname, '..'),
  transpilePackages: ['design-system'],
  // A página inicial mostra horários do banco e do Google: no Netlify, uma cópia por minuto,
  // dividida entre os servidores (`durable`), atende todas as visitas. Quem confirma se o horário está livre é o agendamento.
  headers: async () => [
    { source: '/:path*', headers: securityHeaders },
    {
      source: '/',
      headers: [{ key: 'Netlify-CDN-Cache-Control', value: 'public, durable, max-age=60' }],
    },
  ],
};

module.exports = nextConfig;
