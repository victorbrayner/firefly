# CONTEXT.md

## O que é
Firefly: A small light guiding people through IT mentorship. Plataforma gratuita
de agendamento que conecta mentores e alunos, facilitando marcar sessões,
gerenciar disponibilidade e manter o aprendizado em movimento.

<!-- Refinar na primeira sessão de /grill-me -->

## Stack
Frontend: [Next.js] · Backend: [NestJS] · DB: PostgreSQL

## Modelo de domínio
[preenchido conforme features chegam]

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
- Recurso de exemplo `notes` é o padrão de referência (contrato, validação com
  Zod, Prisma, cliente de API, server action, testes). Apagar quando houver
  recurso real (ADR 0008).
- Configuração do backend validada com Zod no boot (`backend/src/config/env.ts`).

## Fora de escopo (por agora)
- [preenchido durante o projeto]

## ADRs
Ver `docs/adr/` — uma decisão arquitetural por arquivo, numerado.
