# ADR 0010 — Contrato de deploy: imagens no GHCR, migrations como job e provedor em aberto

## Contexto

O projeto sabia rodar localmente e no CI, mas não dizia como chegar a
produção: não publicava imagens, não definia quando as migrations rodam nem
quais variáveis cada serviço exige. Cada ambiente teria que inventar isso, e
um agente implementando uma feature não teria como saber se uma migration
quebra o deploy.

A escolha do provedor (VPS, Fly.io, Railway, Render, Kubernetes, ECS…) varia
por projeto e não cabe no repositório.

## Decisão

- **Artefatos:** o workflow `release.yml` publica três imagens no GitHub
  Container Registry, com proveniência e SBOM:
  - `ghcr.io/<dono>/<repo>/frontend` — Next standalone (estágio `runner`);
  - `ghcr.io/<dono>/<repo>/backend` — Nest só com dependências de produção
    (estágio `runner`);
  - `ghcr.io/<dono>/<repo>/backend-migrate` — aplica as migrations
    (estágio `migrate`, `prisma migrate deploy`).
- **Tags:** push na `main` gera `main` e `sha-<commit>`; tag `vX.Y.Z` gera
  `X.Y.Z`, `X.Y` e `latest`. Em produção, implante por `sha-<commit>` ou por
  versão, nunca por `main`/`latest`, para o rollback ser exato.
- **Ordem de cada deploy:** Postgres disponível → `backend-migrate` roda até
  terminar com sucesso → `backend` sobe → `frontend` sobe. Se a migration
  falhar, o deploy para e a versão anterior continua no ar.
- **Contrato de cada imagem:**

  | Imagem | Variáveis obrigatórias | Porta | Healthcheck |
  |---|---|---|---|
  | `backend-migrate` | `DATABASE_URL` | — | código de saída 0 |
  | `backend` | `DATABASE_URL`, `CORS_ORIGIN` | 8000 | `GET /health` → 200 (503 se o banco cair) |
  | `frontend` | `API_URL` (URL interna do backend) | 3000 | `GET /` → 200 |

  As imagens de produção rodam como usuário `node`, com `NODE_ENV=production`
  (logs do backend em JSON). Segredos vêm do provedor, nunca da imagem.
- **Migrations compatíveis com a versão anterior** (expandir/contrair): como a
  migration roda antes do backend novo e o rollback volta só o código, toda
  migration precisa funcionar com o backend da versão anterior. Remover ou
  renomear coluna é feito em duas entregas: primeiro o código para de usar,
  depois a migration remove.
- **Referência executável:** `deploy/compose.prod.yml` implementa o contrato
  num host único com as imagens publicadas. Para outro provedor, traduza a
  mesma ordem, as variáveis e os healthchecks.
- **Node:** só versões LTS (pares). O Dependabot ignora saltos de major do
  Node e do `@types/node`; a troca de LTS é manual, nas imagens e nos tipos.

## Consequências

- Positivas:
  - Todo merge na `main` produz imagens prontas e rastreáveis até o commit.
  - O deploy é igual em qualquer provedor que rode containers.
  - Rollback é trocar a tag da imagem do backend e do frontend.
  - A regra de migrations compatíveis fica explícita para humanos e agentes.
- Negativas / trade-offs:
  - O repositório não faz o deploy em si (sem credenciais de provedor); cada
    projeto liga o passo final no seu provedor.
  - A imagem `backend-migrate` carrega a toolchain completa (é o estágio
    `builder` com outro comando): maior, mas roda só durante o deploy.
  - Imagens só para `linux/amd64`; multi-arquitetura fica para quando um
    projeto precisar.
  - O GHCR cria os pacotes como privados; o host de deploy precisa de um
    token com `read:packages` (ou os pacotes tornados públicos).
