// Configuração fixa dos testes de API; só o endereço do banco vem do ambiente.
Object.assign(process.env, {
  SITE_URL: 'https://firefly.test',
  MENTOR_EMAIL: 'api-test@example.com',
  GOOGLE_CLIENT_ID: 'test-client',
  GOOGLE_CLIENT_SECRET: 'test-secret',
  ENCRYPTION_KEY: Buffer.alloc(32, 'k').toString('base64'),
});
