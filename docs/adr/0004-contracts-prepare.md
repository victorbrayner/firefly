# ADR 0004 — `contracts/` é sempre compilado via `prepare` auto-suficiente

> **Substituído pelo ADR 0007** (pnpm workspaces + Turborepo). O `prepare` e o
> `--install-links` descritos aqui não existem mais; o registro fica como histórico.

## Contexto

`contracts/package.json` aponta o entrypoint para `./dist/index.js`, mas `dist/`
está no `.gitignore`. Em um clone limpo, o pacote não resolvia até alguém rodar
`npm run build` manualmente — armadilha silenciosa no desenvolvimento local (os
Dockerfiles compilam dentro da imagem e mascaravam o problema).

Alternativas avaliadas:

- **Exportar source** (`main: ./index.ts`), como o `design-system` faz: inviável
  — o `design-system` só é consumido pelo Next (via `transpilePackages`), mas o
  backend executa o `contracts` em Node puro (`nest build` + runtime), que não
  compila TypeScript de `node_modules`.
- **Versionar `dist/`**: elimina o passo de build, mas introduz dist velho e
  ruído de merge — e um agente que edite o schema sem rebuild seria consumido
  silenciosamente com shape antigo. Pior que o problema atual.
- **`prepare` do npm**: roda durante o pack do pacote quando um app instala via
  `file:../contracts` + `npm install --install-links` (o pack copia a pasta
  inteira, incluindo `dist`).

O teste empírico em cópia limpa (sem `node_modules` nem `dist` em `contracts`)
mostrou o detalhe decisivo: o npm roda o `prepare` **sem** instalar as devDeps do
pacote antes — `tsc` não existe nesse momento e o install do app aborta. Um
`prepare: "tsc"` piora o cenário limpo em vez de resolvê-lo.

## Decisão

- `contracts` é **sempre distribuído compilado**: `dist/` é o entrypoint e nunca
  versionado.
- O `prepare` é **auto-suficiente**:

  ```json
  "prepare": "npm install --ignore-scripts --no-audit --no-fund && tsc"
  ```

  O install interno (com `--ignore-scripts`, que evita recursão de `prepare`)
  garante o `typescript` local antes de compilar. Validado em clone limpo: o
  `dist` nasce no source e vai junto na cópia instalada pelo app.
- Os Dockerfiles mantêm `npm install && npm run build` explícito dentro de
  `contracts` (idempotente e alinhado ao `prepare`).
- Desenvolvimento local continua com `npm install --install-links` nos apps —
  cópia em vez de symlink é requisito do Turbopack do Next 16.

## Consequências

- Positivas:
  - Clone limpo funciona sem passo manual: install dos apps dispara o build.
  - Fonte única de shape (schema Zod) compilada para os dois consumidores.
  - O caso "editou o schema e esqueceu de compilar" também se auto-corrige no
    próximo install.
- Negativas / trade-offs:
  - O `prepare` aninha um `npm install` (rápido — só `zod` + `typescript`, com
    lockfile) durante o pack.
  - O primeiro install de um clone limpo baixa as deps do `contracts` duas
    vezes (interna e resolução do app) — irrelevante em latência para um pacote
    deste tamanho.
