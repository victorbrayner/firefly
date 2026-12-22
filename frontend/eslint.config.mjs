import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';

const config = [
  {
    ignores: ['.next/**', 'node_modules/**', 'out/**', 'coverage/**', 'next-env.d.ts'],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    files: ['*.config.js', 'jest.setup.js'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },

  // Fronteiras do AGENTS.md verificadas por máquina.
  {
    files: ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}'],
    rules: {
      // Nada visual fora do design-system: sem estilo inline nos componentes do app.
      'react/forbid-dom-props': [
        'error',
        { forbid: [{ propName: 'style', message: 'Estilo vem do design-system.' }] },
      ],
      'react/forbid-component-props': [
        'error',
        { forbid: [{ propName: 'style', message: 'Estilo vem do design-system.' }] },
      ],
      // Dados do backend só pelo cliente de API, que valida com o contrato.
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Chame o backend por src/shared/api (request).' },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/backend/**', '@prisma/*'],
              message: 'O frontend fala com o backend só pela API (src/shared/api).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/shared/api/request.ts'],
    rules: { 'no-restricted-globals': 'off' },
  },

  prettier,
];

export default config;
