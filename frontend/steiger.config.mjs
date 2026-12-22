import { defineConfig } from 'steiger';
import fsd from '@feature-sliced/steiger-plugin';

export default defineConfig([
  ...fsd.configs.recommended,
  {
    rules: {
      // Uma fatia usada por uma só tela ainda separa regra de negócio de tela.
      'fsd/insignificant-slice': 'off',
    },
  },
]);
