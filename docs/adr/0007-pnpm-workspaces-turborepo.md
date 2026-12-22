# ADR 0007 — Monorepo com pnpm workspaces + Turborepo

## Contexto

Os quatro pacotes (`frontend`, `backend`, `contracts`, `design-system`) eram
projetos npm independentes ligados por `file:../`. Isso exigia:

- quatro `package-lock.json`;
- `npm install --install-links` nos apps, porque o Turbopack do Next 16 não
  resolvia o symlink de um pacote fora da raiz do projeto;
- um `prepare` com `npm install` aninhado para o `contracts` se compilar no
  install (ADR 0004);
- reinstalar os apps a cada mudança no `contracts`, porque o `--install-links`
  copia o pacote em vez de linká-lo;
- o mesmo bloco de install repetido nos três Dockerfiles.

Para uma casca de projetos que serão desenvolvidos por meses, isso é atrito
diário para pessoas e agentes.

## Decisão

- **pnpm workspaces** com um único `pnpm-lock.yaml` na raiz. Pacotes internos
  são referenciados com `workspace:*`. A versão do pnpm fica fixada no
  `packageManager` do `package.json` da raiz.
- **Turborepo** orquestra as tarefas (`build`, `dev`, `typecheck`, `lint`,
  `test`, `format`). Toda tarefa depende do `build` dos pacotes de que depende
  (`^build`), então o `contracts` sempre compila antes de ser consumido.
- O `contracts` continua distribuído compilado em `dist/` (o backend executa
  JavaScript puro em Node), mas sem `prepare`: `pnpm dev` roda `tsc --watch` e
  as mudanças chegam aos apps sem reinstalar.
- Com o lockfile na raiz, o Next detecta a raiz do monorepo e o Turbopack
  resolve os pacotes linkados; `outputFileTracingRoot` aponta para a raiz e o
  standalone espelha a árvore do workspace (`frontend/server.js`).
- Os Dockerfiles copiam os manifests, rodam
  `pnpm install --frozen-lockfile --filter <app>...` e
  `pnpm --filter <app>... run build`, instalando e compilando só o app e suas
  dependências internas.
- Scripts de build de dependências são bloqueados por padrão pelo pnpm; os
  autorizados ficam em `allowBuilds` no `pnpm-workspace.yaml` (hoje, só o
  Prisma).
- Este ADR substitui o ADR 0004.

## Consequências

- Positivas:
  - Um lockfile, um comando de install e comandos únicos na raiz
    (`pnpm dev`, `pnpm test`, `pnpm typecheck`...), com cache do Turborepo.
  - Mudança no `contracts` aparece nos apps em modo dev sem reinstalar.
  - O pnpm não deixa um pacote importar dependência que não declarou, o que
    evita imports acidentais por hoisting.
  - Dockerfiles mais simples e com cache de camadas por manifest.
- Negativas / trade-offs:
  - pnpm passa a ser pré-requisito (instalável via `npm install -g pnpm` ou
    `corepack enable`).
  - Rodar `npm install` dentro de um pacote quebra o workspace; a regra está no
    `AGENTS.md`.
  - Dependência nova com script de build precisa ser autorizada em
    `allowBuilds`.
  - A versão do pnpm aparece também nos Dockerfiles e precisa acompanhar o
    `packageManager`.
