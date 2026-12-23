import { defineConfig, devices } from '@playwright/test';

// Tira uma permissão da conta do mentor, que é a mesma em todos os testes: roda depois deles.
const ALONE = '**/backups.spec.ts';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    // No Docker, leva localhost aos contêineres (ver docker-compose.yml).
    launchOptions: {
      args: process.env.HOST_RULES ? [`--host-resolver-rules=${process.env.HOST_RULES}`] : [],
    },
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: ALONE,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'alone',
      testMatch: ALONE,
      dependencies: ['chromium'],
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
