# CONTEXT.md

## O que é
Firefly: a small light guiding people through IT mentorship. Plataforma de
agendamento de um único mentor, que oferece mentorias de carreira em TI (grátis
ou em horário premium) e aulas particulares pagas, sempre online.

## Stack
Frontend: [Next.js] · Backend: [NestJS] · DB: PostgreSQL

## Modelo de domínio

### Pessoas

**Mentor**:
A única pessoa que atende e administra a agenda.
_Evite_: professor, instrutor, admin

**Aluno**:
Quem agenda um encontro. Não tem conta: é reconhecido pelo e-mail.
_Evite_: cliente, usuário, mentorado

### Encontros

**Encontro**:
O compromisso marcado entre o mentor e um aluno. É sempre uma mentoria ou uma aula.
_Evite_: agendamento, sessão, reunião

**Mentoria**:
Encontro de 30 minutos sobre carreira, grátis ou premium.
_Evite_: consultoria, conversa

**Aula**:
Encontro pago de 1 a 3 horas sobre um tema escolhido pelo aluno.
_Evite_: mentoria técnica

**Falta**:
Encontro ao qual o aluno não compareceu, marcado pelo mentor.
_Evite_: no-show, ausência

**Pausa**:
Situação do aluno com 2 faltas em mentorias grátis: só agenda horário pago até o
mentor liberar.
_Evite_: bloqueio (que é de dias), banimento

### Agenda

**Faixa**:
Período semanal em que o mentor atende, grátis ou premium.
_Evite_: disponibilidade, janela

**Horário**:
Uma vaga livre, com dia e hora, que o aluno pode escolher.
_Evite_: slot, vaga

**Premium**:
Horário mais disputado, em que a mentoria é paga.
_Evite_: horário nobre, VIP

**Bloqueio**:
Um ou mais dias inteiros sem atendimento. Impede novos encontros, mas não cancela
os já marcados.
_Evite_: folga, feriado

**Liberação**:
Ato do mentor de abrir um mês da agenda. Antes dela, nenhum horário daquele mês
aparece para os alunos.
_Evite_: publicação, abertura

**Reserva**:
Horário segurado por 5 minutos para um aluno enquanto o Pix não é confirmado.
Ainda não é um encontro.
_Evite_: pré-agendamento

## Contrato de API
Fonte de verdade em `contracts/`. Qualquer mudança de shape passa por lá primeiro.

## Sistema visual
Componentes e tokens em `design-system/`. Não crie cor/espaçamento novo
sem justificar em ADR.

## Decisões já tomadas
- Fluxo issue-to-PR orquestrado pelas skills do Matt Pocock (`to-spec`, `to-tickets`, `implement`, `tdd`, `code-review`); entrevista de domínio (`grill-me`, `grill-with-docs`) só em sessões locais. Regras e mapa de skills por fase no `AGENTS.md`.
- Pacote completo de skills mantido no formato original, sem edições locais (ADR 0006).
- Skills técnicas instaladas para as stacks principais:
  - Next.js / React: `vercel-react-best-practices`, `vercel-composition-patterns`
  - NestJS: `nestjs-best-practices`
  - Prisma: `prisma-database-setup`, `prisma-client-api`
- Skills ficam em `.claude/skills/`, lidas pelo OpenCode e pelo Claude Code (ADR 0011).
- Roteamento de modelos vive nos workflows do GitHub (GitHub Actions Variables);
  sem roteamento local por skill (ADR 0003).
- Monorepo com pnpm workspaces + Turborepo; `contracts/` compilado para `dist/`
  (nunca versionado) pelo pipeline do Turborepo (ADR 0007, substitui o 0004).
- Lint: ESLint (erros) + Prettier (estilo), com `eslint-config-prettier`
  eliminando conflitos entre os dois, nos dois apps.
- TypeScript strict ativo em todos os pacotes.
- Regras de fronteira do `AGENTS.md` verificadas pelo ESLint; pre-commit formata
  com Prettier; CI em jobs paralelos (`checks`, `api-e2e`, `e2e`) agregados no
  check `test` (ADR 0009).
- Deploy: imagens `frontend`, `backend` e `backend-migrate` publicadas no GHCR
  pelo `release.yml`; migration roda como job antes do backend e precisa ser
  compatível com a versão anterior; provedor em aberto (ADR 0010).
- Persistência: Prisma + PostgreSQL como stack fixa, com `PrismaModule` global
  já ligado e migrations aplicadas pelo serviço `migrate` do compose (ADRs 0005 e 0008).
- Login do mentor com o Google, sessão de 30 dias e autorização da agenda guardada
  criptografada (ADR 0016). É o padrão de referência para os próximos recursos.
- Configuração do backend validada com Zod no boot (`backend/src/config/env.ts`).
- **Custo fixo zero:** só planos grátis. A única tarifa aceita é a do Pix, cobrada
  por recebimento.
- Entregas em etapas: (1) mentoria grátis completa; (2) Pix, com premium e aulas;
  (3) alunos e relatórios. As telas das três já existem no frontend com
  dados de demonstração; cada tarefa as liga ao backend.
- O aluno escolhe horários com no mínimo 24 horas de antecedência e até o fim do
  último mês liberado. Os horários são calculados a cada visita
  (`backend/src/openings/`), e a API não diz por que um deles falta. Se o Google não
  responder em 4 segundos, vale o que o Firefly já sabe.
- Mentoria marcada fica na tabela `meetings`, e o próprio banco recusa encontros que
  se cruzam. O pedido leva um id sorteado no navegador: repetir o envio não marca duas
  vezes, e quem tem o id abre a página do encontro, onde está o link da sala. A API
  pública nunca devolve nome, e-mail ou respostas.
- Regras da mentoria grátis, por e-mail (`backend/src/meetings/free-rules.ts`): uma
  marcada por vez; 15 dias entre uma e outra, contados em dias inteiros desde a última
  que aconteceu (sem presença marcada, conta como feita; falta não conta); com 2 faltas,
  pausa. A recusa diz o motivo e a data, nunca dados do encontro.
- Pelo link do e-mail, o aluno muda o horário ou cancela até 24 horas antes. O horário
  antigo só é solto quando o novo é confirmado, e o novo segue as mesmas regras de um
  agendamento. Encontro cancelado continua guardado, libera o horário e não conta para
  os 15 dias. Se o Google falhar, a mudança vale assim mesmo, e o e-mail do mentor avisa.
- O mentor cancela a qualquer momento, até o encontro terminar, e só o aluno recebe e-mail.
  A Agenda do mentor confere, a cada visita, se os eventos continuam no lugar no Google
  e avisa quando um foi movido ou apagado; sem resposta em 4 segundos, abre assim mesmo.
- Depois que o encontro termina, o mentor marca na Agenda se o aluno compareceu ou faltou, e
  o menu conta quantas faltam. Dá para desfazer por 7 dias. Liberar um aluno em pausa zera a
  conta: as faltas antigas ficam no histórico, e só outras 2 pausam de novo. A pausa não
  cancela um encontro já marcado.
- A cada 30 minutos (`backend/src/meetings/retries.service.ts`), o Firefly cria as salas que
  faltam e envia o link, reenvia ao aluno a confirmação que falhou e leva ao Google mudanças
  e cancelamentos que não chegaram lá. Sem sala perto das 2 horas finais, o mentor recebe um
  e-mail. Autorização do Google perdida aparece em toda a área do mentor, com o botão de religar.
- A mesma tarefa envia os lembretes (`backend/src/meetings/reminders.service.ts`), um a cada
  prazo. O de 24 horas não sai para quem recebeu outro e-mail do encontro nas últimas 12, e um
  lembrete atrasado é deixado de lado. Mudar o horário recomeça os dois.
- Uma vez por dia, a mesma tarefa guarda uma cópia do banco no Google Drive do mentor
  (`backend/src/backups/`, ADR 0018) e apaga as de mais de 30 dias. A cópia não leva sessões,
  a autorização do Google nem os códigos de conexão. Se ela falhar, o mentor recebe um e-mail
  por dia, e a área dele avisa. O passo a passo para restaurar está em `docs/restauracao.md`.
- Cada conexão faz até 10 pedidos de agendamento por hora. O banco guarda só um código
  derivado do endereço IP, apagado depois disso.
- Contra abusos, o site também recusa novos agendamentos de um e-mail que cancelou 2 vezes em
  24 horas, ou quando agendamentos e cancelamentos do dia somam `DAY_LIMIT` (35), para não
  esgotar os 100 e-mails diários do Resend. Um encontro só muda de horário uma vez. Cancelar
  dentro do prazo nunca é recusado.
- Google para login do mentor, agenda e sala do Meet (ADR 0012). Só eventos
  "Ocupado" da agenda principal, inclusive de dia inteiro, tiram horários. O
  Firefly é a fonte de verdade: mudar o evento no Google não muda o encontro, só
  gera um alerta para o mentor. Se o Google falhar, o encontro é confirmado e o
  link segue depois; sem link até 2 horas antes, o mentor é avisado.
- Pix pelo Mercado Pago (ADR 0013). Pix pago após a reserva vencer confirma o
  encontro se o horário ainda estiver livre; senão, é devolvido por inteiro.
- Site em `firefly.brayner.dev`; e-mails de `firefly@brayner.dev`, com arquivo de agenda
  (ADR 0017). As respostas chegam na caixa do mentor. E-mail que falha não desfaz o
  encontro, e a página de confirmação avisa.
  Aluno: confirmação, mudança, cancelamento e lembretes de 24 horas e 1 hora antes.
  Mentor: novo encontro, mudança e cancelamento.
- Dados pessoais do aluno são apagados 12 meses após o último encontro, ou a
  pedido. Sobram só números para relatórios: data, presença e como a pessoa chegou.
- A pedido, o mentor apaga pelo e-mail, em Alunos (`backend/src/meetings/erasure.service.ts`).
  Um encontro marcado é cancelado antes, com aviso ao aluno. O id do encontro é trocado, porque
  está no link do aluno, e os eventos saem do Google; se ele falhar, a tarefa de 30 minutos
  termina. Quem teve os dados apagados recomeça do zero: sem intervalo nem faltas.
- Só maiores de 18 anos são atendidos. O uso dos dados está em `/privacidade`; se ele
  mudar, a página muda na mesma entrega.
- Hospedagem no Netlify, com banco no Neon e e-mails pelo Resend (ADR 0014).
- As faixas da semana são salvas por dia, de meia em meia hora, no horário de
  Brasília. Dia com faixa inválida não é salvo. Na etapa 1 todas são grátis.
- O mentor libera o mês atual ou um dos dois seguintes, em qualquer ordem. Mês
  liberado não fecha de novo: para folgar, bloqueia os dias.
- Bloqueios são guardados por dia, até um ano à frente. Só a agenda principal do
  Google do mentor conta como compromisso.
- Na etapa 1 o site só agenda mentoria grátis; aula aparece como "combine por
  e-mail" e premium não aparece.
- A página inicial mostra o primeiro horário livre de cada um dos próximos dias, com até um
  minuto de atraso: no Netlify, uma cópia da página atende as visitas desse minuto. As telas
  de aula e de Pix continuam no código, sem endereço, até a etapa 2.
- O evento da mentoria se chama "Carreira em TI: {aluno} e Victor Brayner", o mesmo nome
  na agenda do mentor e no arquivo de agenda do aluno.
- O aluno não é convidado no evento do Google: recebe o link por e-mail e o mentor
  o deixa entrar na sala.
- Repositório público: segredos, dados de alunos, plano de entregas e
  decisões de negócio nunca entram nele. Os dois últimos ficam em `docs/privado/`,
  fora do Git.
- Funcionalidades entram por PR na `develop`; a `develop` vai para a `main` quando
  uma etapa estiver pronta para publicar.

## Fora de escopo (por agora)
- Encontros presenciais: combinados por e-mail, fora da plataforma.
- Vários mentores.
- Conta ou senha para o aluno.
- Bloqueio de parte do dia.

## ADRs
Ver `docs/adr/` — uma decisão arquitetural por arquivo, numerado.
