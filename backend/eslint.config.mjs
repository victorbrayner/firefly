import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'coverage/**', 'src/generated/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Fronteiras do AGENTS.md verificadas por máquina.
  {
    files: ['src/**/*.ts', 'test/**/*.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'env',
          message:
            'Leia configuração pelo EnvSchema (src/config/env.ts) injetado com @Inject(ENV), não por process.env.',
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'class-validator',
              message: 'Valide entrada com ZodValidationPipe e os schemas de contracts/.',
            },
            {
              name: 'class-transformer',
              message: 'Valide entrada com ZodValidationPipe e os schemas de contracts/.',
            },
          ],
          patterns: [
            {
              group: ['**/generated/**', '**/generated'],
              message: 'Use o PrismaService (src/prisma/) em vez de importar o client gerado.',
            },
          ],
        },
      ],
    },
  },
  // Exceções: onde a configuração e o client gerado são de fato carregados.
  {
    files: ['src/config/**/*.ts', 'src/main.ts', 'test/setup-env.ts'],
    rules: { 'no-restricted-properties': 'off' },
  },
  {
    files: ['src/prisma/**/*.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },

  prettier,
);
