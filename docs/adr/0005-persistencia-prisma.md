# ADR 0005 — Persistência: Prisma + PostgreSQL como stack fixa

> **Revisado pelo ADR 0008:** o `PrismaModule`/`PrismaService` e um model de
> exemplo agora vêm no template. O restante desta decisão continua válido.

## Contexto

O compose já sobe PostgreSQL 17 e as skills `prisma-database-setup` e
`prisma-client-api` estão instaladas (ADR 0002), mas não havia ORM nem fio de
conexão no template. Sem isso, todo projeto clonado repetiria duas decisões: a
escolha do ORM e o wiring inicial (schema, client, migrations, connection
string). O BUILD_GUIDE §12 fixa o princípio que decide o caso: "cada template é
uma stack, não um menu".

O oposto — deixar sem ORM "de propósito" — também custa caro: mantém as skills
de Prisma instaladas sem lastro real, o que é exatamente o tipo de contradição
que a ADR 0003 eliminou com o `agents.json`.

A configuração segue o padrão Prisma 7 documentado nas skills instaladas
(`prisma-database-setup`): schema sem `url`, `prisma.config.ts` com a connection
string, generator `prisma-client` com output explícito e driver adapter
(`@prisma/adapter-pg`) na instanciação do client.

## Decisão

- ORM fixo: **Prisma 7 + PostgreSQL**. `backend/prisma/schema.prisma` com
  provider `postgresql` (sem `url` no schema — formato Prisma 7).
- `backend/prisma.config.ts` resolve `DATABASE_URL` via dotenv (`.env` do
  backend ou da raiz) usando `process.env` direto — o helper `env()` do
  `prisma/config` lança erro quando a variável não existe, o que quebraria o
  `prisma generate` em contextos sem `.env` (ex.: build Docker).
- Generator `prisma-client` com `output = "../src/generated"` — dentro de `src/`
  de propósito: preserva o layout do Nest (`dist/main.js`; output fora de `src`
  deslocaria o rootDir da compilação). Import via `./generated/client` ou
  `../generated/client` conforme a pasta do módulo.
- `prisma generate` roda no `postinstall` do backend — o client está sempre
  gerado, sem passo manual. `src/generated/` é gerado e ignorado pelo git.
- `DATABASE_URL` no `.env.example` (host `localhost`) com **override no
  compose** para o host `db` (rede interna). O serviço `db` expõe `5432` para
  o host — sem isso o `prisma migrate` local não alcança o Postgres.
- Driver adapter `@prisma/adapter-pg` + `pg` já instalados: no Prisma 7 é o
  caminho padrão de conexão (o `PrismaClient` é instanciado com `adapter`).
- **Sem código runtime morto**: nenhum `PrismaModule`/`PrismaService` até o
  primeiro recurso que precisar de persistência. Quem implementar liga o
  wiring (é o que as skills de Prisma cobrem).
- Testes de smoke continuam independentes de Postgres: nada conecta até haver
  recurso, então o sinal barato de "quebrou" segue barato.

## Consequências

- Positivas:
  - A decisão de ORM está eliminada por projeto; migrations são o caminho
    único de schema.
  - As skills de Prisma instaladas passam a ter lastro real (fecha o trade-off
    do ADR 0002) — o template usa exatamente o padrão que elas descrevem.
  - O primeiro recurso com banco começa em schema + migration, não em debate
    de stack.
- Negativas / trade-offs:
  - O schema nasce com zero models — o primeiro recurso segue o passo a passo
    do README ("como criar o primeiro model").
  - `postinstall` gera o client a cada install (rápido; schema vazio).
  - O `prisma.config.ts` carrega dotenv por conta própria (a CLI não garante
    `.env` em cwd) — duas linhas de configuração defensiva.
  - Se um projeto trocar de ORM, as skills de Prisma perdem sentido e devem
    ser substituídas (mesma ressalva do ADR 0002).
