const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Raiz do monorepo: o standalone inclui os pacotes do workspace.
  outputFileTracingRoot: path.join(__dirname, '..'),
  transpilePackages: ['design-system'],
  // A página inicial mostra horários do banco e do Google: no Netlify, uma cópia por minuto
  // atende todas as visitas. Quem confirma se o horário está livre é o agendamento.
  headers: async () => [
    {
      source: '/',
      headers: [{ key: 'Netlify-CDN-Cache-Control', value: 'public, max-age=60' }],
    },
  ],
};

module.exports = nextConfig;
