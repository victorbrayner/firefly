# ADR 0008 — Base do backend e recurso de exemplo de ponta a ponta

## Contexto

A base inicial trazia um backend com um único `/health` fixo e um frontend que
nunca chamava a API. O ADR 0005 adiava o wiring do Prisma até o primeiro
recurso real. Na prática, isso deixava para a primeira issue implementada por
agente decisões que se repetem em todo projeto:

- como validar a entrada da API e se os schemas de `contracts/` são reusados;
- como ler e validar configuração;
- como o frontend chama o backend e valida a resposta;
- como ligar o Prisma e testar contra banco.

Agentes aprendem por imitação: sem um exemplo no código, cada issue inventa um
padrão, e o resultado fica inconsistente entre PRs.

## Decisão

- **Configuração:** `backend/src/config/env.ts` valida `process.env` com Zod no
  boot (falha listando todas as variáveis inválidas) e expõe o resultado pelo
  token `ENV`. Fora do Docker, carrega o `.env` do backend ou da raiz.
- **Validação de entrada:** `ZodValidationPipe` usa os schemas de `contracts/`
  diretamente. Não há class-validator nem DTOs duplicados.
- **Bootstrap:** CORS a partir de `CORS_ORIGIN`, `enableShutdownHooks` e logs
  em JSON quando `NODE_ENV=production` (`ConsoleLogger` do Nest, sem
  dependência extra).
- **Prisma ligado** (revisa o ADR 0005): `PrismaModule` global com
  `PrismaService` (adapter `PrismaPg`, conexão sob demanda). O `/health`
  consulta o banco e responde 503 com `status: down` quando ele cai.
- **Recurso de exemplo `notes`**, de ponta a ponta: contrato, model e
  migration versionada, módulo Nest, cliente de API no frontend que valida as
  respostas com o contrato, página com server component e server action, e
  testes em todos os níveis. Ele é o padrão de referência do `AGENTS.md` e
  deve ser apagado quando o primeiro recurso real existir (feito em 22/12/2026,
  com o login do mentor, ADR 0016).
- **Testes separados por custo:** `pnpm test` roda só testes unitários (sem
  banco, sinal rápido); `pnpm test:e2e` roda o e2e de API contra Postgres real.
- **Migrations no compose:** o serviço `migrate` (imagem `builder`) roda
  `prisma migrate deploy` antes do backend. O serviço `backend-dev` dá ao CI a
  toolchain do backend com banco migrado.
- **Imagens:** Node 24 LTS; o backend passa a ter estágio `runner` só com
  dependências de produção (`pnpm deploy --prod`) e as duas imagens de
  produção rodam com o usuário `node`.

## Consequências

- Positivas:
  - A primeira issue real copia um padrão existente em vez de decidir arquitetura.
  - O mesmo schema Zod valida a entrada no backend e a resposta no frontend.
  - Configuração inválida falha no boot, não em runtime.
  - O healthcheck reflete o estado real do banco.
  - Imagem de produção do backend menor e sem root.
- Negativas / trade-offs:
  - O exemplo precisa ser removido à mão quando deixar de servir.
  - O e2e de API exige Postgres (o `backend-dev` resolve no Docker; fora dele,
    `docker compose up -d db` + `pnpm db:deploy`).
  - O frontend só chama o backend pelo servidor do Next (`API_URL`). Chamadas
    direto do navegador exigiriam uma URL pública e o CORS já configurado.
