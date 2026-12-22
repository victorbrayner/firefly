# Firefly

A small light guiding people through IT mentorship. A free scheduling platform
connecting mentors and students, making it simple to book sessions, manage
availability, and keep learning moving forward.

Monorepo Next.js + NestJS + PostgreSQL, desenvolvido com agentes de IA no
fluxo **issue-to-PR**.

## Stack

- Node 24 LTS, pnpm workspaces + Turborepo
- Next.js 16 + React 19
- NestJS 11 (config validada com Zod, logs JSON em produção)
- PostgreSQL 17
- Prisma 7 (client, migrations, driver adapter `pg`)

## Quickstart

1. Clone este repositório e copie `.env.example` para `.env`
2. Rode `docker compose up` — db (5432, exposto ao host para o tooling do
   Prisma), migrations, backend (8000) e frontend (3000) sobem nessa ordem,
   com healthchecks. Abra http://localhost:3000 para ver o site (dados de demonstração) e http://localhost:3000/notas para o
   exemplo de notas ligado ao banco.
3. Instale o GitHub App do OpenCode no repositório, configure o Secret
   `OPENCODE_API_KEY` e as Variables `MODEL_*` (USAGE_GUIDE §3.4)
4. Rode `bash scripts/protect-main.sh` (CI obrigatório + aprovação na `main`,
   labels do fluxo) e ajuste o dono em `.github/CODEOWNERS`
5. Rode `/setup-matt-pocock-skills` no OpenCode (cria `docs/agents/`)
6. Rode `/grill-me` localmente para preencher o `CONTEXT.md`
7. Valide o circuito completo com a feature trivial (USAGE_GUIDE §7)

O guia completo de uso do workflow é o `USAGE_GUIDE.md`.

## Desenvolvimento local (fora do Docker)

O repositório é um monorepo com **pnpm workspaces + Turborepo** (ADR 0007).
Pré-requisitos: Node 24+ e pnpm (`npm install -g pnpm` ou `corepack enable`; a
versão fica fixada no `packageManager` do `package.json` da raiz).

```bash
cp .env.example .env
pnpm install                 # instala tudo e gera o client do Prisma
docker compose up -d db      # só o Postgres
pnpm db:deploy               # aplica as migrations
pnpm dev                     # contracts (watch) + frontend :3000 + backend :8000
```

O backend valida as variáveis de ambiente no boot (`backend/src/config/env.ts`)
e não sobe com configuração inválida.

Comandos da raiz (rodam em todos os pacotes, na ordem certa, com cache):

| Comando | O que faz |
|---|---|
| `pnpm dev` | modo desenvolvimento com hot reload; mudanças no `contracts` recompilam sozinhas |
| `pnpm build` | build de produção de todos os pacotes |
| `pnpm typecheck` | `tsc --noEmit` em todos os pacotes |
| `pnpm lint` | ESLint nos apps e `steiger` (camadas do FSD) no frontend |
| `pnpm test` | testes unitários (sem banco) |
| `pnpm test:e2e` | testes e2e de API do backend, contra o Postgres real |
| `pnpm --filter frontend test:ui` | Playwright contra a stack já rodando (`BASE_URL`/`API_URL`) |
| `pnpm format` / `pnpm format:check` | Prettier nos apps |
| `pnpm db:migrate` | cria uma migration nova a partir do schema (desenvolvimento) |
| `pnpm db:deploy` | aplica as migrations pendentes |
| `pnpm db:generate` / `pnpm db:studio` | regenera o client / abre o Prisma Studio |

Os comandos `db:*` e o `test:e2e` precisam do banco de pé (`docker compose up -d db`).

Para um pacote só: `pnpm --filter backend test`. Para adicionar dependência:
`pnpm --filter frontend add <pacote>`.

## Testes e checagens

Os serviços `frontend` e `backend` rodam as imagens de produção (sem toolchain,
sem root). Os comandos de desenvolvimento (jest, eslint, prettier, tsc) rodam
nos serviços `frontend-dev` e `backend-dev`; o `backend-dev` sobe o banco e
aplica as migrations antes, então o `test:e2e` roda contra Postgres real.

```bash
# Typecheck
docker compose run --rm frontend-dev pnpm run typecheck
docker compose run --rm backend-dev pnpm run typecheck

# Unit
docker compose run --rm frontend-dev pnpm test
docker compose run --rm backend-dev pnpm test

# E2E de API do backend (com Postgres)
docker compose run --rm backend-dev pnpm run test:e2e

# Lint (erros) — formatação é papel do Prettier
docker compose run --rm frontend-dev pnpm run lint
docker compose run --rm backend-dev pnpm run lint

# Formatação
docker compose run --rm frontend-dev pnpm run format:check
docker compose run --rm backend-dev pnpm run format:check

# E2E de interface (Playwright contra frontend + backend + banco)
docker compose --profile e2e run --rm e2e
```

### CI e portões de qualidade

O `ci.yml` roda em push para `main` e `develop` e em toda PR, com três jobs em
paralelo e cache (pnpm, Turborepo e camadas Docker):

| Job | O que roda |
|---|---|
| `checks` | `typecheck`, `lint`, `test` e `format:check` dos 5 pacotes |
| `api-e2e` | migrations + e2e de API do backend contra um Postgres de serviço |
| `e2e` | build das imagens de produção + Playwright contra a stack completa |
| `test` | agrega os três; é o check exigido pela proteção da `main` |
| `deploy` | só em push e com `test` verde: publica no Netlify, `develop` na prévia e `main` em produção (ADR 0014) |

Outros portões:

- **Pre-commit** (husky + lint-staged): formata os arquivos staged com o
  Prettier de cada pacote. Instalado pelo `pnpm install`.
- **Fronteiras no ESLint** (ADR 0009): regras do `AGENTS.md` que quebram o
  `pnpm lint` (configuração só via `EnvSchema`, Prisma só via `PrismaService`,
  `fetch` só no cliente de API, sem estilo inline no frontend etc.).
- **Actions fixadas por SHA**, atualizadas pelo Dependabot.

## Estrutura

- `frontend/` — Next.js em Feature-Sliced Design (ADR 0015): rotas em `app/`, camadas em `src/` (server standalone em produção; toolchain via `frontend-dev`)
- `backend/` — NestJS (config em `src/config/`, Prisma em `src/prisma/` e `prisma/`; client gerado em `src/generated/`)
- `contracts/` — schemas compartilhados (Zod), pacote do workspace compilado para `dist/` (build/watch via Turborepo)
- `design-system/` — cores, temas, animações e componentes visuais (`DESIGN.md`), pacote local consumido via `transpilePackages`
- `e2e/` — imagem Docker do Playwright (os testes ficam em `frontend/e2e/`)
- `AGENTS.md` — regras para agentes e mapa de skills por fase
- `.github/workflows/` — workflows do OpenCode e CI
- `.claude/skills/` — skills do OpenCode e do Claude Code (processo e stack)
- `docs/adr/` — decisões arquiteturais
- `docs/harness-log.md` — registro de custo/sucesso por PR do fluxo de agentes
- `scripts/` — utilitários (bootstrap de projeto novo, proteção da `main`)
- `deploy/` — deploy de referência com as imagens publicadas (ADR 0010)
- `USAGE_GUIDE.md` — guia completo de uso do workflow

## Workflow de agentes

O ciclo de uma feature: issue + label `ready-for-agent` → spec automático que
comenta na issue e **para** → `/aprovar` (humano) → implementação com TDD que
abre PR → review automático de modelo diferente + CI → **merge manual**. Só
mantenedores (owner, member ou collaborator) conseguem disparar o `/aprovar`, e
falhas de agente são avisadas na própria issue com o label `agent-failed`. O
passo a passo detalhado, o setup de projeto novo e o troubleshooting estão no
`USAGE_GUIDE.md`.

As regras que o review cobra estão no `AGENTS.md`: mudança de shape começa em
`contracts/`; nada visual fora de `design-system/`; decisão arquitetural vira
ADR em `docs/adr/`; `CONTEXT.md` atualizado quando o domínio muda.

## Skills instaladas

As skills vivem em `.claude/skills/` e são carregadas pelo OpenCode e pelo Claude Code. O pacote
completo (41 skills, fontes em `skills-lock.json`) é mantido no formato
original, sem edições locais (ADR 0006). Quais skills cada fase usa está no
mapa do `AGENTS.md` e nos prompts dos workflows.

### Fluxo issue-to-PR (Matt Pocock)

- `to-spec` — transformar a issue em spec (fase de spec)
- `to-tickets` — quebrar o spec em fatias verticais
- `implement` — executar tickets com disciplina
- `tdd` — red-green-refactor
- `diagnosing-bugs` — reproduzir e isolar bugs antes de corrigir
- `code-review` — review de qualidade (fase de review)
- `grill-me` / `grill-with-docs` — entrevista de domínio, **só em sessões locais**

### Stack técnica

- `vercel-react-best-practices` — performance React/Next.js (oficial Vercel)
- `vercel-composition-patterns` — padrões de componentes escaláveis (oficial Vercel)
- `nestjs-best-practices` — arquitetura, DI, segurança e performance NestJS
- `prisma-database-setup` — configuração Prisma com PostgreSQL (oficial Prisma)
- `prisma-client-api` — queries, CRUD e transações com Prisma Client (oficial Prisma)
- `feature-sliced-design` — organização do frontend em camadas (oficial FSD)

Para instalar/atualizar, use `npx skills@latest add <source>`. Como as skills vivem em
`.claude/skills/` (ADR 0011), skills instaladas em `.agents/skills/` pelo CLI
universal devem ser movidas manualmente para `.claude/skills/`.

## Roteamento de modelos

As variáveis abaixo devem ser configuradas em **GitHub Actions Variables**
(`Settings → Secrets and variables → Actions → Variables`).

A lógica de escolha importa mais do que o valor exato — o valor muda sempre
que o OpenCode Go reprecificar.

| Variável | Função | Lógica de escolha | Reavaliar quando |
|---|---|---|---|
| `MODEL_SPEC` | `/to-spec` | Modelo mais forte disponível para especificação | Sempre que o Go reprecificar |
| `MODEL_IMPLEMENT` | `/to-tickets`, `/implement`, `/tdd` | Modelo com melhor equilíbrio entre coding e volume de saída | Se o workhorse atual subir muito de preço |
| `MODEL_REVIEW` | `/code-review` | Modelo diferente do implement, especialista em tool-use/diff | Raramente muda |

O roteamento acontece **nos workflows** de `.github/workflows/`, que recebem as
variáveis via `${{ vars.MODEL_* }}` — trocar de modelo é alterar um valor no
GitHub, sem mexer em YAML. Não existe roteamento de modelo por skill em sessões
locais do OpenCode: na interação local, o modelo é o que você escolher na TUI
(ver ADR 0003).

## Persistência (Prisma)

Stack fixa: Prisma 7 + PostgreSQL (ADRs 0005 e 0008). O `PrismaModule` global
já expõe o `PrismaService` (adapter `PrismaPg`), e o model `Note` é o recurso
de exemplo. No compose, o serviço `migrate` aplica as migrations versionadas
antes do backend subir. Para mudar o schema:

1. Edite `backend/prisma/schema.prisma`.
2. Com o banco de pé (`docker compose up -d db`), gere a migration **do host**:
   `pnpm db:migrate` na raiz. Os arquivos de migration precisam persistir no
   checkout — nunca rode `prisma migrate dev` via `docker compose run` (o
   container é efêmero e a migration se perde).
3. O client é regenerado pelo `db:migrate` e pelo `pnpm install`; se precisar,
   rode `pnpm db:generate`.
4. Injete o `PrismaService` no service do módulo, como em
   `backend/src/notes/notes.service.ts`.

## Recurso de exemplo (notas)

O repositório traz um recurso completo que serve de **padrão de referência** para
humanos e agentes:

| Camada | Arquivo |
|---|---|
| Contrato | `contracts/src/notes.ts` (`NoteSchema`, `CreateNoteSchema`) |
| Banco | `backend/prisma/schema.prisma` + `backend/prisma/migrations/` |
| API | `backend/src/notes/` (controller com `ZodValidationPipe`, service com Prisma) |
| Cliente | `frontend/src/shared/api/request.ts` (valida toda resposta com o contrato) |
| Interface | `frontend/src/_pages/notes/` (chamadas e server action em `api/`, telas em `ui/`), rota `/notas` |
| Testes | unit em cada pacote, `backend/test/notes.e2e-spec.ts`, `frontend/e2e/smoke.spec.ts` |

Quando o primeiro recurso real existir, apague o exemplo (model + migration
nova removendo a tabela, módulo, contrato, telas e testes).

## Deploy

O repositório não escolhe provedor; ele define o contrato (ADR 0010) e publica
os artefatos. A cada push na `main` (e a cada tag `vX.Y.Z`), o
`release.yml` publica no GHCR:

| Imagem | Papel |
|---|---|
| `ghcr.io/<dono>/<repo>/backend-migrate` | aplica as migrations; roda até terminar, antes do backend |
| `ghcr.io/<dono>/<repo>/backend` | API (`DATABASE_URL`, `CORS_ORIGIN`; healthcheck `/health`) |
| `ghcr.io/<dono>/<repo>/frontend` | Next standalone (`API_URL`; healthcheck `/`) |

Implante sempre por `sha-<commit>` ou por versão, para o rollback ser exato.
Para um host único (VPS), use o `deploy/compose.prod.yml`:

```bash
cp deploy/.env.example deploy/.env   # preencha imagens, tag e segredos
docker compose -f deploy/compose.prod.yml --env-file deploy/.env pull
docker compose -f deploy/compose.prod.yml --env-file deploy/.env up -d --wait
```

Migrations precisam ser compatíveis com a versão anterior do backend
(expandir/contrair), porque rodam antes dele e o rollback volta só o código.

## Checklist de uso

- [ ] `docker compose up` sobe frontend (standalone) + backend + db com healthchecks
- [ ] `pnpm install` e `pnpm typecheck && pnpm lint && pnpm test` passam na raiz
- [ ] Teste E2E passa (`docker compose --profile e2e run --rm e2e`)
- [ ] `CONTEXT.md` foi preenchido via `/grill-me`
- [ ] `/setup-matt-pocock-skills` foi executado
- [ ] Skills técnicas de Next.js, NestJS e Prisma estão em `.claude/skills/`
- [ ] GitHub App do OpenCode instalado, Secret `OPENCODE_API_KEY` e Variables `MODEL_*` configurados
- [ ] `scripts/protect-main.sh` executado e `.github/CODEOWNERS` com o dono correto
- [ ] Circuito GitHub validado com a feature trivial (USAGE_GUIDE §7)

## Licença

Todos os direitos reservados (ver `LICENSE`): o código está público para consulta,
sem permissão de uso. O boilerplate de origem e as skills de terceiros mantêm a
licença deles (ver `THIRD_PARTY_NOTICES.md`).
