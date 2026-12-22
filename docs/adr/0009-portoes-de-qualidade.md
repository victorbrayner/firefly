# ADR 0009 — Portões de qualidade: fronteiras no lint, pre-commit e CI paralelo

## Contexto

As regras do `AGENTS.md` (configuração só pelo `EnvSchema`, Prisma só pelo
`PrismaService`, dados do backend só pelo cliente de API, nada visual fora do
design-system) dependiam do julgamento do modelo de review. Isso é frágil: o
mesmo erro pode passar numa PR e ser barrado em outra, dependendo do modelo.

Além disso:

- o CI rodava tudo em série dentro de containers, sem cache;
- `contracts/` e `design-system/` não tinham lint nem testes, embora sejam a
  fonte de verdade do contrato e do visual;
- a formatação dependia de cada agente lembrar de rodar o Prettier;
- as actions estavam fixadas por tag, que pode ser movida.

## Decisão

- **Fronteiras verificadas pelo ESLint**, com mensagens que dizem o que fazer:
  - backend: `process.env` só em `src/config/` e `src/main.ts`; client gerado
    do Prisma só em `src/prisma/`; `class-validator`/`class-transformer`
    proibidos;
  - frontend: prop `style` proibida; `fetch` só em `src/shared/api/request.ts`; nada de
    importar código do backend ou `@prisma/*`.
- **Lint, testes e formatação em todos os pacotes**, incluindo `contracts` e
  `design-system`.
- **Pre-commit com husky + lint-staged**, só formatando com Prettier os
  arquivos de código staged. Lint e testes ficam no CI para o commit continuar
  rápido. O hook chama o `lint-staged` via `node` para funcionar igual em
  qualquer sistema, com ou sem pnpm global.
- **CI em jobs paralelos:** `checks` (nativo, com cache do pnpm e do
  Turborepo), `api-e2e` (nativo, Postgres como service container) e `e2e`
  (imagens de produção com cache de camadas do BuildKit no GitHub Actions +
  Playwright). Um job `test` agrega os três e mantém o nome do check exigido
  pela proteção da `main`.
- O Turborepo roda em modo de ambiente estrito; as variáveis de runtime
  (`DATABASE_URL`, `API_URL` etc.) ficam em `globalPassThroughEnv`.
- **Actions fixadas por SHA** com a versão em comentário; o Dependabot
  atualiza. A action do OpenCode roda com `share: false`, porque o padrão
  publica a sessão do agente em repositórios públicos.

## Consequências

- Positivas:
  - Violações de fronteira são barradas de forma determinística, igual para
    humanos e para qualquer modelo.
  - O CI fica mais rápido e aponta qual camada falhou (unit, API ou interface).
  - Diffs de PR sem ruído de formatação.
- Negativas / trade-offs:
  - Regras de lint novas precisam de manutenção quando a arquitetura muda.
  - O CI nativo não usa os containers `*-dev`; eles continuam disponíveis para
    quem não tem Node/pnpm no host.
  - Hot reload dentro do Docker ficou de fora: o modo de desenvolvimento é
    `pnpm dev` no host, com só o Postgres no Docker. Montar o workspace em
    volumes acrescentaria complexidade (e lentidão no Windows) sem ganho real.
  - Variável de ambiente nova usada por uma tarefa do Turborepo precisa entrar
    em `globalPassThroughEnv`.
