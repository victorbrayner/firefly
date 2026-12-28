// Configuração fixa dos testes de API; só o endereço do banco vem do ambiente.
Object.assign(process.env, {
  SITE_URL: 'https://firefly.test',
  MENTOR_EMAIL: 'api-test@example.com',
  GOOGLE_CLIENT_ID: 'test-client',
  GOOGLE_CLIENT_SECRET: 'test-secret',
  RESEND_API_KEY: 're_test',
  // Ninguém atende aqui: nenhum teste manda e-mail de verdade.
  RESEND_URL: 'http://127.0.0.1:1',
  GOOGLE_DRIVE_URL: 'http://127.0.0.1:1',
  DAY_LIMIT: '35',
  ENCRYPTION_KEY: Buffer.alloc(32, 'k').toString('base64'),
});
