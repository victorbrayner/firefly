# ADR 0002 — Skills técnicas para Next.js, NestJS e Prisma

> **Atualização:** a menção a um "conjunto mínimo" de skills foi substituída
> pelo ADR 0006 (pacote completo, roteado por fase). A escolha das skills de
> stack abaixo continua válida.

## Contexto

O boilerplate usa Next.js no frontend, NestJS no backend e PostgreSQL como banco.
As skills de processo do Matt Pocock (`grill-with-docs`, `to-spec`, `implement`,
`tdd`, `code-review`) cobrem bem o fluxo de trabalho com agentes, mas não
disciplinam decisões específicas de stack. Sem skills técnicas, o agente tende a:

- Escrever componentes Next.js com padrões defasados ou sem otimização de
  performance.
- Criar controllers/services NestJS sem arquitetura clara.
- Configurar Prisma/PostgreSQL de forma genérica, ignorando driver adapters,
  migrations e padrões de query.

## Decisão

Adicionar um conjunto mínimo de skills técnicas oficiais ou bem estabelecidas,
instaladas em `.opencode/skills/`:

| Skill | Fonte | Domínio |
|---|---|---|
| `vercel-react-best-practices` | `vercel-labs/agent-skills` | Performance React/Next.js |
| `vercel-composition-patterns` | `vercel-labs/agent-skills` | Arquitetura de componentes |
| `nestjs-best-practices` | `kadajett/agent-nestjs-skills` | Arquitetura NestJS |
| `prisma-database-setup` | `prisma/skills` | Configuração Prisma/PostgreSQL |
| `prisma-client-api` | `prisma/skills` | Queries e CRUD com Prisma |

O critério de escolha foi:

1. **Fonte oficial primeiro** (Vercel para Next/React, Prisma para Prisma).
2. **Mais popular quando não há oficial** (`nestjs-best-practices` do kadajett,
   25K+ installs, com avaliações de segurança passando).
3. **Conjunto mínimo** — 5 skills para não inflar o contexto do agente.

As skills foram instaladas via `npx skills@latest add` e movidas de
`.agents/skills/` para `.opencode/skills/` porque o OpenCode carrega skills desse
diretório.

## Consequências

### Positivas
- O agente tem regras priorizadas de performance para React/Next.js.
- O agente segue padrões de arquitetura, DI e segurança no NestJS.
- O agente configura Prisma com driver adapters corretos e usa a API do cliente
tipo-safe.
- O número de skills (5 técnicas + 6 de processo) mantém o contexto enxuto.

### Negativas / trade-offs
- `nestjs-best-practices` não é oficial — depende da comunidade kadajett.
- Skills instaladas pelo skills CLI universal vão para `.agents/skills/`; é
necessário mover manualmente para `.opencode/skills/` ou repetir o processo em
atualizações futuras.
- Se o projeto adotar outro ORM (Drizzle, TypeORM), as skills de Prisma perdem
relevância e precisam ser substituídas.
