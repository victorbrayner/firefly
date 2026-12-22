/* Motivos para o login não terminar. A chave aparece no endereço: ?erro=conta */
export const PROBLEMS = {
  conta: 'Essa conta do Google não tem acesso à área do mentor. Entre com a conta do mentor.',
  agenda:
    'Faltou liberar o acesso à Google Agenda. Tente de novo e marque essa permissão na tela do Google.',
  cancelado: 'Você saiu da tela do Google antes de terminar. Quando quiser, tente de novo.',
  expirado: 'Essa tentativa de entrar não vale mais. Tente de novo.',
  falha: 'Não foi possível falar com o Google agora. Tente de novo em alguns minutos.',
} as const;

export type Problem = keyof typeof PROBLEMS;

export const problemText = (key: unknown): string | undefined =>
  typeof key === 'string' && Object.hasOwn(PROBLEMS, key) ? PROBLEMS[key as Problem] : undefined;
