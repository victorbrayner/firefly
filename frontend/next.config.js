const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Raiz do monorepo: o standalone inclui os pacotes do workspace.
  outputFileTracingRoot: path.join(__dirname, '..'),
  transpilePackages: ['design-system'],
};

module.exports = nextConfig;
