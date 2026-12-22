# AGENTS.md

Regras para qualquer agente (local ou nos workflows do GitHub) que trabalhe
neste repositório. Contexto de domínio em `CONTEXT.md`; decisões em `docs/adr/`.

## Fluxo issue-to-PR

1. Humano abre a issue (template Feature, Bug ou Chore) e aplica `ready-for-agent`.
2. **Spec** (`opencode-spec.yml`): o agente escreve o spec, comenta na issue e para.
3. Mantenedor comenta `/aprovar`.
4. **Implementação** (`opencode-implement.yml`): tickets, TDD, branch e PR.
5. **Review** (`opencode-review.yml`) com modelo diferente + `ci.yml` sem IA.
6. Humano revisa e faz o merge. Merge automático não existe.

Nos workflows não há humano para conversar: nunca use skills de entrevista
lá. Perguntas viram uma seção "Perguntas em aberto" no spec ou na PR.

## Regras do código

1. **Contrato primeiro.** Mudança de shape de API começa em `contracts/`
   (schema Zod) e só depois é consumida por frontend e backend. Nunca defina o
   mesmo shape duas vezes.
2. **Nada visual fora do design-system.** Componente novo nasce em
   `design-system/components/`; cor e espaçamento saem de `tokens.ts`. No
   frontend, CSS Modules só organizam o espaço de uma tela, com as variáveis do
   design-system e nunca com cor crua (ver `design-system/DESIGN.md`).
3. **Decisão arquitetural vira ADR** em `docs/adr/` (template em `0001-template.md`).
4. **`CONTEXT.md` atualizado na mesma PR** quando o domínio muda.
5. **Schema Prisma muda com migration** gerada do host (`pnpm db:migrate` na
   raiz), nunca via `docker compose run`. A migration precisa funcionar com a
   versão anterior do backend (expandir/contrair, ADR 0010): remover ou
   renomear coluna é feito em duas PRs, primeiro o código, depois o schema.
6. **Dependências só com pnpm**, a partir da raiz do workspace
   (`pnpm --filter <pacote> add <dep>`). Nunca use `npm install` nem crie
   `package-lock.json`.
7. **Frontend em Feature-Sliced Design** (ADR 0015): rotas em `frontend/app/` só
   apontam para `src/_pages`; camadas `_app`, `_pages`, `features`, `entities` e
   `shared`, cada uma importando só das que estão abaixo. Fora da fatia, importe
   do `index.ts` dela. Código nasce na tela e só desce de camada quando uma
   segunda tela precisa. Use a skill `feature-sliced-design` em caso de dúvida.
8. **TDD:** todo comportamento novo ou bug corrigido tem teste que falhava antes.
9. **Commits** no padrão Conventional Commits.

## Padrões de referência

O **login do mentor** mostra o caminho completo; copie a estrutura
dele em vez de inventar um padrão novo:

- **Contrato:** `contracts/src/auth.ts` — schemas Zod e tipos inferidos.
- **Entrada da API:** `@Body(new ZodValidationPipe(Schema))` com o schema do
  contrato (`backend/src/common/zod-validation.pipe.ts`). Não use
  class-validator nem DTOs duplicados.
- **Persistência:** service injeta `PrismaService` e converte a linha do banco
  para o shape do contrato (`backend/src/auth/auth.service.ts`).
- **Área do mentor:** toda rota da API usa `@UseGuards(MentorGuard)` e toda página
  exporta `mentorOnly(Pagina)`; chamadas levam o token da sessão (ADR 0016).
- **Configuração:** variável nova entra no `EnvSchema`
  (`backend/src/config/env.ts`) e no `.env.example`; injete com `@Inject(ENV)`.
  Nunca leia `process.env` direto no código.
- **Frontend:** dados do backend só via `request` de `@/shared/api`, que valida a
  resposta com o contrato. Mutações por server action
  (`frontend/src/_pages/mentor-login/api/`).
- **Testes:** unit com dependências mockadas; e2e de API em `backend/test/`
  contra Postgres real; fluxo de interface em `frontend/e2e/`, com o Google de
  mentira de `e2e/fake-google`.

Parte dessas regras é verificada pelo ESLint e quebra o `pnpm lint` (ADR 0009):
`process.env` fora de `backend/src/config/`, import do client gerado do Prisma
fora de `backend/src/prisma/`, `class-validator`, `fetch` fora de
`frontend/src/shared/api/request.ts`, prop `style` no frontend e import de código do
backend ou do Prisma no frontend. Se uma regra atrapalhar um caso legítimo,
proponha a mudança na regra com justificativa; não desligue com
`eslint-disable`. O `pnpm lint` do frontend também roda o `steiger`, que confere as
camadas do FSD.

## Verificação antes de abrir ou atualizar uma PR

Na raiz, a mesma suíte que o CI roda:

```bash
pnpm install
pnpm typecheck && pnpm lint && pnpm test && pnpm format:check
pnpm test:e2e   # precisa do banco: docker compose up -d db && pnpm db:deploy
```

O hook de pre-commit formata os arquivos staged com o Prettier; não o pule
com `--no-verify`.

Alternativa pelos containers (sem Node/pnpm no host):

```bash
docker compose run --rm frontend-dev pnpm run typecheck
docker compose run --rm backend-dev pnpm run typecheck
docker compose run --rm frontend-dev pnpm run lint
docker compose run --rm backend-dev pnpm run lint
docker compose run --rm frontend-dev pnpm test
docker compose run --rm backend-dev pnpm test
docker compose run --rm backend-dev pnpm run test:e2e
docker compose run --rm frontend-dev pnpm run format:check
docker compose run --rm backend-dev pnpm run format:check
```

## Skills por fase

As skills em `.claude/skills/` são mantidas no formato original (ADR 0006).
Nem todas servem para o fluxo automatizado; use este mapa.

| Fase | Skills |
|---|---|
| Spec (CI) | `to-spec` |
| Implementação (CI) | `to-tickets`, `implement`, `tdd`; `diagnosing-bugs` em issues de bug; `resolving-merge-conflicts` se houver conflito |
| Review (CI) | `code-review` |
| Stack (implementação e review) | `feature-sliced-design`, `vercel-react-best-practices`, `vercel-composition-patterns`, `nestjs-best-practices`, `prisma-database-setup`, `prisma-client-api` |
| Sessões locais e interativas (nunca no CI) | `grill-me`, `grill-with-docs`, `grilling`, `domain-modeling`, `setup-matt-pocock-skills`, `triage`, `to-questionnaire`, `handoff`, `claude-handoff`, `wait-what`, `ask-matt`, `teach`, `wayfinder`, `loop-me`, `wizard`, `research`, `prototype` |
| Engenharia sob demanda (local, quando pedido) | `codebase-design`, `improve-codebase-architecture`, `setup-pre-commit`, `setup-ts-deep-modules`, `git-guardrails-claude-code` |
| Fora do escopo deste stack (não acionar) | `migrate-to-shoehorn`, `scaffold-exercises`, `writing-beats`, `writing-fragments`, `writing-shape`, `writing-for-agents` |
