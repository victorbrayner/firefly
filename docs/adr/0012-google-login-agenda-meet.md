# ADR 0012 — Google como login do mentor, agenda e sala de cada encontro

## Contexto
O mentor é a única pessoa que entra na plataforma e já organiza a vida na Google
Agenda, numa conta pessoal (sem Workspace). Os encontros acontecem no Google
Meet. Precisamos de login, de evitar conflito com outros compromissos e de um
link por encontro.

## Decisão
- O mentor entra com o Google, e só a conta dele é aceita. Não há senha própria.
- Cada encontro cria um evento na Google Agenda do mentor, com uma sala do Meet
  só dele.
- Compromissos da Google Agenda tiram os horários correspondentes da oferta.
- O acesso é pelo OAuth do próprio mentor.

Alternativas descartadas: link fixo do Meet (um aluno adiantado entraria no
encontro anterior), senha própria (mais uma credencial para proteger) e bloquear
conflitos à mão.

## Consequências
- Positivas:
  - Uma única autorização cobre login, agenda e Meet.
  - Reduz a necessidade de bloquear partes do dia.
- Negativas / trade-offs:
  - Dependência do Google em três funções; trocar de fornecedor afeta todas.
  - Projeto OAuth em "Testing" recebe refresh token que expira em 7 dias; o de
    produção precisa sair desse modo. App de um único usuário dispensa a
    verificação do Google.
  - A autorização pode ser revogada ou expirar: o sistema precisa avisar o mentor.
