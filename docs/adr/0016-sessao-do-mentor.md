# ADR 0016 — Sessão do mentor e guarda da autorização do Google

## Contexto
O ADR 0012 definiu o Google como login do mentor. Faltava decidir como a sessão
funciona com o site e a API em funções separadas, sem memória entre requisições
(ADR 0014), e como guardar a autorização que dá acesso à agenda.

## Decisão
- O backend conversa com o Google e decide quem entra: só a conta de
  `MENTOR_EMAIL`, com e-mail confirmado e com a permissão da agenda concedida.
- O login pede de uma vez a identidade e o acesso `calendar.events.owned`, que vê
  e cria eventos só nas agendas do próprio mentor, e o `drive.file`, que só alcança os
  arquivos criados pelo Firefly (ADR 0018). Sem a agenda ninguém entra; sem o Drive o
  mentor entra, e um aviso pede a permissão.
- A sessão é um token aleatório de 30 dias. O navegador o guarda em um cookie que
  a página não lê (`httpOnly`), e o banco guarda só o resumo dele. Sair apaga a
  sessão no banco.
- A autorização do Google fica no banco criptografada (AES-256-GCM) com a
  `ENCRYPTION_KEY`, que só existe no ambiente da API.
- No backend, toda rota do mentor usa `MentorGuard`. No frontend, toda página da
  área passa por `mentorOnly`; o layout não basta, porque o Next.js não o executa
  de novo em cada navegação. Um teste acusa página sem a proteção.
- O desenvolvimento e os testes usam um Google de mentira (`e2e/fake-google`),
  escolhido só pelos endereços `GOOGLE_AUTH_URL` e `GOOGLE_TOKEN_URL`.

Alternativas descartadas: biblioteca de autenticação (muito código para uma única
conta e um único provedor) e token assinado sem banco (não dá para encerrar a
sessão antes do prazo).

## Consequências
- Positivas:
  - Quem copiar o banco não consegue entrar nem usar a agenda.
  - Nenhuma dependência nova.
- Negativas / trade-offs:
  - Cada página do mentor consulta o banco para conferir a sessão.
  - Se a `ENCRYPTION_KEY` for trocada, ou o acesso for revogado no Google, o
    sistema apaga a autorização guardada, e o mentor precisa entrar de novo.
