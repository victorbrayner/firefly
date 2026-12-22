# USAGE_GUIDE.md — Guia de Uso do Workflow GitHub + OpenCode

Este guia documenta como novas features são desenvolvidas neste boilerplate com o
workflow de agentes (OpenCode + GitHub Actions + skills do Matt Pocock), e
registra o resultado da validação end-to-end do template.

Leia primeiro a seção 1 (veredito). Se estiver começando um projeto novo a partir
deste template, siga a seção 3 na ordem — **não pule etapas**, porque o workflow
automatizado depende de um setup local único que não é óbvio.

---

## 1. Veredito: o workflow é funcional?

**Sim.** O desenho do fluxo (issue → spec → aprovação → implementação →
review → merge humano) é coerente, cada peça individual foi validada
executando, e as armadilhas herdedas do template foram corrigidas (seção 6
registra o que mudou). O único passo que não roda fora de um repositório real
no GitHub é o circuito de Actions em si — o roteiro da seção 7 existe exatamente
para validar isso no primeiro projeto originado do template.

### O que foi validado executando de verdade (nesta máquina, nesta data)

| Validação | Comando | Resultado |
|---|---|---|
| Install do workspace | `pnpm install` na raiz | ✅ um lockfile; client do Prisma gerado no install (ADR 0007) |
| Build de todos os pacotes | `pnpm build` | ✅ contracts → backend/frontend na ordem certa (Turborepo); Turbopack resolve os pacotes linkados |
| Typecheck | `pnpm typecheck` | ✅ contracts, design-system, frontend e backend |
| Testes (front + back unit + e2e de API) | `pnpm test` | ✅ passam |
| Lint (dois apps) | `pnpm lint` | ✅ verde (eslint-config-next + typescript-eslint) |
| Formatação (dois apps) | `pnpm format:check` | ✅ passa |
| Install e build filtrados (como nos Dockerfiles) | `pnpm install --frozen-lockfile --filter <app>...` + `pnpm --filter <app>... run build` em cópia limpa | ✅ backend responde `/health`; standalone do frontend serve a página |
| Testes unitários sem banco | `pnpm test` | ✅ backend (config, pipe Zod, health, notes) e frontend (cliente de API, lista) |
| Imagem de produção do backend | `pnpm --filter backend deploy --prod` + `node dist/main` | ✅ sobe só com deps de produção; logs JSON; `/health` 503 sem banco |
| Regras de fronteira no ESLint | arquivos com violações de propósito + `pnpm lint` | ✅ as 6 violações barradas com mensagem; código atual limpo |
| Hook de pre-commit | arquivo mal formatado staged + hook | ✅ formatado com a config do próprio pacote |
| Build Nest strict | `pnpm --filter backend build` com `strict: true` | ✅ sem erros; `dist/main.js` preservado |
| Prisma generate sem `.env` | `npx prisma generate` | ✅ gera client em `src/generated` (ADR 0005) |
| Prisma migrate path do host | `npx prisma migrate status` com `db` de pé | ✅ alcança o Postgres via `.env` da raiz |
| Sintaxe do docker-compose | `docker compose config` | ✅ válido |
| `docker compose up` | stack completa | ✅ db → backend → frontend healthy (standalone) |
| E2E (Playwright) | `docker compose --profile e2e run --rm e2e` | ✅ frontend renderiza + `/health` ok |
| Skills carregadas pelo OpenCode | inspeção da sessão | ✅ as skills em `.opencode/skills/` são reconhecidas |
| Contrato consumido dos dois lados | leitura de código | ✅ `HealthStatusSchema` usado no backend; referência viva no frontend |

### O que NÃO é validável fora de um repo no GitHub

| Item | Por quê | Como validar |
|---|---|---|
| Execução real dos 3 workflows de agente | Exigem repo remoto + Variables + labels | Roteiro §7 — **checklist obrigatório do primeiro projeto** nascido do template |

### Achado crítico corrigido: roteamento de modelos

O template trazia um `.opencode/agents.json` com `modelRouting` — configuração
**morta**: o OpenCode não lê `agents.json`, não conhece `modelRouting` e não
interpola `${MODEL_SPEC}` (a sintaxe real é `{env:VAR}` e só em campos
específicos). Não existe roteamento de modelo por skill — skills não carregam
`model`. O arquivo foi **removido** (ADR 0003): hoje o roteamento vive
exclusivamente nos workflows do GitHub (`${{ vars.MODEL_* }}`), que é onde os
agentes realmente rodam. Localmente, o modelo é o que você escolher na TUI.

---

## 2. O workflow em 30 segundos

```
HUMANO                          GITHUB ACTIONS (OpenCode)
──────                          ─────────────────────────
1. Abre issue (template
   "Feature") e aplica o
   label `ready-for-agent` ──►  opencode-spec: /to-spec
                                comenta o spec na issue e PARA
2. Lê o spec, comenta
   `/aprovar` (só
   mantenedores) ────────────►  opencode-implement: /to-tickets +
                                /implement (TDD), abre PR
3. (aguarda) ◄────────────────  opencode-review: /code-review na PR,
                                comenta inline e resume com "lgtm"
                                ou "changes requested"
   (paralelo)                   ci: testes + lint + format + e2e, sem IA
4. Revisa a PR e faz
   MERGE MANUAL
```

Três separações são a espinha dorsal do desenho:

- **Jobs separados por etapa** — spec, implement e review rodam em sessões
  independentes, com contexto limpo entre elas.
- **Modelos separados por etapa** — spec usa o modelo mais forte, implement o
  workhorse, review um modelo diferente do implement (via GitHub Variables).
- **CI puro separado de IA** — `ci.yml` roda testes, lint e formatação sem
  nenhum agente envolvido.

O humano aparece em exatamente três pontos: abrir a issue, aprovar o spec,
fazer o merge. Tudo entre esses pontos é agente.

---

## 3. Setup único por projeto novo (15–20 min, na ordem)

Esta é a parte que **não pode ser pulada**. O workflow automatizado quebra de
formas silenciosas se qualquer uma dessas etapas faltar.

### 3.1 Criar o projeto a partir do template

Já feito para o Firefly: o código do template foi importado sem histórico.
Para um projeto novo, clone o template, apague o `.git`, rode `git init` e
`cp .env.example .env`.

### 3.2 Subir o ambiente e provar que está verde

```bash
docker compose up -d --build --wait
docker compose run --rm frontend-dev pnpm test
docker compose run --rm backend-dev pnpm test
docker compose run --rm backend-dev pnpm run test:e2e
docker compose run --rm frontend-dev pnpm run lint
docker compose run --rm backend-dev pnpm run lint
```

Se algo falhar aqui, **pare e corrija agora**. Toda a premissa do workflow é que
os testes de smoke dão sinal barato de "quebrou" para o agente. Um template que
nasce vermelho produz PRs vermelhas.

> **Duas convenções que evitam atrito:**
> - Desenvolvimento local fora do Docker é pela raiz do monorepo:
>   `pnpm install` e `pnpm dev` (ADR 0007). O `contracts` compila em modo watch
>   junto com os apps; não há passo manual de build nem reinstalação.
> - O serviço `frontend` é o runner slim do standalone (produção); a toolchain
>   (jest/eslint/prettier) roda no `frontend-dev`. Comandos de desenvolvimento
>   sempre citam `frontend-dev`.

### 3.3 Criar o repositório remoto e subir o código

```bash
gh repo create meu-projeto --private --source=. --push
```

### 3.4 Conectar o OpenCode ao repositório

**a) Instale o GitHub App do OpenCode** no repositório (rodar `opencode github
install` na pasta do projeto guia a instalação). Os workflows pedem
`id-token: write` para trocar o token OIDC pelo token do App. Isso importa:
a PR aberta pelo agente precisa ser criada pelo **App**, não pelo
`GITHUB_TOKEN`. O GitHub não dispara workflows de `pull_request` para PRs
criadas com o `GITHUB_TOKEN`, e nesse caso o `ci` e o `opencode-review`
simplesmente não rodariam.

**b) Configure o Secret do provedor** em `Settings → Secrets and variables →
Actions → Secrets`:

| Secret | Papel |
|---|---|
| `OPENCODE_API_KEY` | chave do OpenCode Zen/Go, usada pelos 3 workflows de agente |

Se usar outro provedor (Anthropic, OpenAI etc.), troque o nome da variável no
bloco `env:` dos 3 workflows pelo que o provedor exige (por exemplo,
`ANTHROPIC_API_KEY`) e crie o Secret correspondente.

**c) Configure as Variables de modelo** em `Settings → Secrets and variables →
Actions → Variables`:

| Variable | Papel | Lógica de escolha |
|---|---|---|
| `MODEL_SPEC` | spec | o modelo mais forte que você tem disponível |
| `MODEL_IMPLEMENT` | tickets + implement + tdd | melhor equilíbrio coding/volume |
| `MODEL_REVIEW` | code-review | modelo **diferente** do implement, bom em diff/tool-use |

Sem essas três, os workflows rodam com modelo vazio e falham. A lógica de
escolha importa mais que o valor — revise quando o provedor reprecificar.

**d) Proteja a `main` e crie os labels do fluxo:**

```bash
bash scripts/protect-main.sh
```

O script exige o check `test` (do `ci.yml`) verde e 1 aprovação para o merge,
com review obrigatório dos donos de código, e cria os labels `ready-for-agent`
e `agent-failed`. Antes, troque o usuário em `.github/CODEOWNERS` pelo dono do
repositório. Em repositório **privado**, proteção de branch exige plano GitHub
Pro ou Team; no Free, ela só existe em repositórios públicos.

### 3.5 Rodar `/setup-matt-pocock-skills` (uma vez, local)

Abra o OpenCode na pasta do projeto e rode `/setup-matt-pocock-skills`. Ele vai:

- registrar que o issue tracker é o **GitHub Issues** do repo;
- gravar o vocabulário de labels (`ready-for-agent` etc.);
- registrar o layout de documentos de domínio (`CONTEXT.md` + `docs/adr/`).

Isso cria `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md` e
`docs/agents/domain.md`, e adiciona um bloco `## Agent skills` ao `AGENTS.md`
(ou `CLAUDE.md`). **Sem esses arquivos, `/to-spec` e `/to-tickets` se recusam
a trabalhar** — o workflow `opencode-spec` falharia na primeira issue. Faça
commit e push do resultado.

### 3.6 Rodar `/grill-me` para preencher o `CONTEXT.md`

Ainda no OpenCode local, rode `/grill-me` e responda à entrevista sobre o que o
projeto é. O `CONTEXT.md` sai dos slots vazios e vira a memória permanente que
toda sessão futura de agente (local ou CI) vai ler. Faça commit e push.

### 3.7 Validar o circuito completo com uma feature trivial

Antes da primeira feature real, rode o teste de fumaça do próprio workflow — a
seção 7. Custa 15 minutos e é o único momento barato para descobrir Variable
faltando ou permissão errada. É checklist obrigatório de todo projeto nascido
deste template.

---

## 4. Ciclo de vida de uma feature (o passo a passo do dia a dia)

Depois do setup da seção 3, cada feature segue este ciclo.

### Passo 1 — Abrir a issue (humano)

Use o template **Feature**, **Bug** ou **Chore** (`.github/ISSUE_TEMPLATE/`).
Mantenha a issue pequena: uma fatia vertical que vire uma PR revisável em ~15
minutos. Se passar de ~3 critérios de aceitação independentes, quebre em mais
de uma issue. No template Feature, preencha:

- **O que o usuário precisa fazer** — a jornada, em linguagem de domínio.
- **O que não deve mudar** — restrições e anti-escopo. Esta seção é o que
  impede o agente de "melhorar" coisas adjacentes.
- **Critérios de aceitação** — objetivos, checáveis.

Issue vaga gera spec vago. No CI não há entrevista: tudo o que o agente sabe
está na issue, no `CONTEXT.md`, nos ADRs e no código.

### Passo 2 — Aplicar o label `ready-for-agent` (humano)

Isso dispara `opencode-spec.yml`. O agente roda `/to-spec` sobre a issue e
**comenta o spec na issue e para**. Ele não implementa nada — o prompt do
workflow proíbe explicitamente. Ambiguidades que ele não consegue resolver
aparecem numa seção "Perguntas em aberto" do spec.

As skills de entrevista (`/grill-me`, `/grill-with-docs`) não rodam no CI,
porque lá não há ninguém para responder. Use-as localmente quando a feature
exigir modelagem de domínio antes da issue.

### Passo 3 — Ler o spec e aprovar (humano)

Leia o spec comentado. Se faltar algo, edite a issue com a informação que
faltava e **remova e reaplique o label `ready-for-agent`** para gerar um spec
novo. Quando estiver certo, comente:

```
/aprovar
```

O gatilho do `opencode-implement.yml` exige tudo isto: comentário em **issue**
(não em PR), na issue com o label `ready-for-agent`, **começando** com
`/aprovar`, feito por um mantenedor (owner, member ou collaborator do repo).
Comentários de outras pessoas são ignorados.

### Passo 4 — Implementação automática (agente)

`opencode-implement.yml` roda `/to-tickets` sobre o spec aprovado (quebrando em
fatias verticais tracer-bullet com dependências declaradas) e depois
`/implement` em cada ticket, com TDD (issues de bug começam por
`/diagnosing-bugs`). Ao final abre uma PR com commits incrementais que fecha a
issue.

Se o job falhar ou estourar o tempo (90 min), ele comenta na issue com o link
do log e aplica o label `agent-failed`. Para tentar de novo, comente `/aprovar`
outra vez, ou assuma a branch do agente manualmente.

### Passo 5 — Review automático + CI (agente + CI puro)

Ao abrir a PR, dois workflows disparam em paralelo:

- **`opencode-review.yml`** — `/code-review` com o modelo de review (sempre
  diferente do que implementou). Comenta problemas inline, checando
  especialmente as regras do `AGENTS.md`. Termina com um resumo começando por
  "lgtm" ou "changes requested". O review **não altera código**: correções são
  feitas por um humano (direto na branch ou com uma sessão local do OpenCode).
  Não existe loop automático de fix, por desenho. PRs em rascunho não são
  revisadas até ficarem prontas.
- **`ci.yml`** — build Docker, testes, lint, formatação e e2e. Zero IA.

### Passo 6 — Merge manual (humano, sempre)

Merge automático **não existe** neste template, deliberadamente. Com o
`scripts/protect-main.sh` aplicado, o GitHub só libera o merge com o `ci` verde
e uma aprovação. A PR template
te lembra de checar: contrato documentado em `contracts/`? Componente visual
usa `tokens.ts`? ADR atualizado se decisão arquitetural mudou?

### Passo 7 — Registrar no harness log (humano, 30 segundos)

Anote uma linha em `docs/harness-log.md`: data, PR, modelos usados em cada fase,
se houve retrabalho. É esse dado que permite ajustar o roteamento de modelos
com evidência em vez de achismo, conforme os projetos acumulam.

---

## 5. Regras do jogo (o que mantém o workflow saudável)

Estas regras são o que o `/code-review` usa como critério objetivo. Quebrá-las
sem ADR é o caminho mais rápido para o agente de review reprovar PRs — ou pior,
para o agente de implementação produzir código incoerente entre sessões.

1. **Contrato primeiro.** Qualquer mudança de shape de API começa em
   `contracts/` (schema Zod), é compilada pelo Turborepo (`pnpm dev` ou `pnpm build`), e só então é
   consumida por frontend e backend. Nunca defina o mesmo shape duas vezes nos
   dois lados.
2. **Nada visual fora do design-system.** Componente novo vai para
   `design-system/components/` antes de ser usado no frontend. Cor e
   espaçamento saem de `tokens.ts`, nunca valores soltos. As regras de
   `DESIGN.md` são para serem seguidas, não discutidas.
3. **Decisão arquitetural vira ADR.** Um arquivo numerado em `docs/adr/` por
   decisão, no formato Contexto/Decisão/Consequências (template em
   `0001-template.md`). O `CONTEXT.md` aponta para eles.
4. **`CONTEXT.md` é memória viva.** Quando o domínio muda, atualize o
   `CONTEXT.md` na mesma PR. É ele que impede que a sessão 15 do agente
   contradiga a sessão 3.
5. **Skills ficam em `.claude/skills/`, no formato original.** Não edite nem
   remova skills (ADR 0006); o mapa de qual skill usar em cada fase está no
   `AGENTS.md`. O skills CLI universal instala em `.agents/skills/` — mova para
   `.claude/skills/` ou as ferramentas podem não carregar.
6. **Mudança de schema Prisma nasce com migration.** `pnpm db:migrate` roda
   **do host** (nunca via `docker compose run` — o container é efêmero e a
   migration se perde), e o client se regenera no install.

---

## 6. Armadilhas conhecidas — registro de resolução

O template foi revisado antes de virar base de uso; a tabela registra cada
armadilha herdada e como ela foi tratada. Itens 🟗 valem conhecimento
permanente; os demais estão **corrigidos** e ficam aqui como histórico.

| # | Gravidade | Armadilha | Status |
|---|---|---|---|
| 1 | 🔴 | `.opencode/agents.json` era configuração morta (não era lido pelo OpenCode) | ✅ **Corrigido** — arquivo removido; roteamento vive nos workflows (ADR 0003) |
| 2 | 🔴 | `contracts/dist` gitignored mas era o entrypoint (clone limpo quebrava) | ✅ **Corrigido** — `prepare` auto-suficiente valida install limpo (ADR 0004) |
| 3 | 🟡 | `npm test` do backend rodava só e2e (spec unitário órfão) | ✅ **Corrigido** — `test` = unit + e2e; `test:unit`/`test:e2e` explícitos |
| 4 | 🟡 | `@types/react` 18.x com React 19.x | ✅ **Corrigido** — tipos ^19 nos dois lados |
| 5 | 🟡 | Action `sst/opencode/github@latest` não pinada | ✅ **Corrigido** — a action foi removida no OpenCode 2.x; os workflows usam `.github/actions/opencode`, que instala o CLI `opencode-ai` numa versão 1.x fixa (troca manual) |
| 6 | 🔴 | `/aprovar` disparava em qualquer comentário, de qualquer pessoa, com o texto em qualquer posição | ✅ **Corrigido** — comentário em issue + label `ready-for-agent` + começa com `/aprovar` + autor owner/member/collaborator |
| 7 | 🟡 | `.opencode/.gitignore` ignorava `package.json` versionado | ✅ **Corrigido** — vestígios do skills CLI removidos; ignore só `node_modules` |
| 8 | 🟡 | `npm run lint` no backend falhava (eslint não instalado) | ✅ **Corrigido** — ESLint flat config nos dois apps (`eslint-config-next` + `typescript-eslint` + `eslint-config-prettier`); CI roda lint |
| 9 | 🟡 | `scripts/new-project.sh` com `TEMPLATE_REPO` placeholder | ✅ **Corrigido** — via env `TEMPLATE_REPO`, com erro claro; script também roda smoke |
| 10 | 🟡 | Backend sem `strictNullChecks`/`noImplicitAny` | ✅ **Corrigido** — `strict: true` (frontend já tinha) |
| 11 | 🟡 | Dockerfile ignorava `output: 'standalone'` (`npm start`) | ✅ **Corrigido** — multi-stage com runner slim rodando `node server.js` de verdade |
| 12 | 🟡 | `ci.yml` disparava 2× em PR | ✅ **Corrigido** — `push: [main]` + `pull_request` + `concurrency` |
| 13 | 🟡 | Review não disparava em `reopened` | ✅ **Corrigido** |
| 14 | 🟡 | Sem ORM apesar das skills Prisma (todo projeto repetiria a decisão) | ✅ **Corrigido** — Prisma 7 mínimo sem runtime morto (ADR 0005) |
| 15 | 🟡 | Dockerfile frontend multi-stage não tem toolchain no runner | ✅ **Corrigido** — serviço `frontend-dev` (target `builder`) para testes/lint/format |
| 18 | 🔴 | Workflows de agente sem credencial do provedor nem `id-token` | ✅ **Corrigido** — Secret `OPENCODE_API_KEY` + `id-token: write` nos 3 workflows (§3.4) |
| 19 | 🔴 | Fase de spec rodava `/grill-me` (entrevista) sem humano para responder | ✅ **Corrigido** — spec usa só `/to-spec`; dúvidas viram "Perguntas em aberto" |
| 20 | 🟡 | Prompt de review prometia uma "rodada de fix automática" inexistente | ✅ **Corrigido** — review só comenta; correção é humana |
| 21 | 🟡 | Jobs de agente sem timeout, sem concurrency e falhando em silêncio | ✅ **Corrigido** — `timeout-minutes`, `concurrency` por issue/PR e aviso na issue com label `agent-failed` |
| 22 | 🟡 | Merge possível sem CI verde | ✅ **Corrigido** — `scripts/protect-main.sh` + `CODEOWNERS` |
| 24 | 🟡 | Node 20 fora de suporte; backend rodava com devDeps e como root | ✅ **Corrigido** — Node 24 LTS, `runner` só com deps de produção, usuário `node` (ADR 0008) |
| 25 | 🟡 | Sem exemplo de front → contracts → back; Prisma sem wiring; `/health` não olhava o banco | ✅ **Corrigido** — recurso `notes` de ponta a ponta, `PrismaModule`, health com 503 (ADR 0008) |
| 26 | 🟡 | Migrations não eram aplicadas no `docker compose up` | ✅ **Corrigido** — serviço `migrate` roda `prisma migrate deploy` antes do backend |
| 27 | 🟡 | Regras do AGENTS.md dependiam só do julgamento do modelo de review | ✅ **Corrigido** — fronteiras verificadas pelo ESLint (ADR 0009) |
| 28 | 🟡 | CI em série, sem cache; `contracts` e `design-system` sem lint nem testes | ✅ **Corrigido** — jobs paralelos com cache; lint e testes nos 5 pacotes (ADR 0009) |
| 29 | 🔴 | Action do OpenCode publicava a sessão do agente em repositórios públicos (`share` ligado por padrão) | ✅ **Corrigido** — `share: false` nos 3 workflows; actions fixadas por SHA |
| 30 | 🟡 | Sem caminho para produção: nenhuma imagem publicada, migrations sem momento definido no deploy | ✅ **Corrigido** — `release.yml` publica 3 imagens no GHCR; contrato e deploy de referência (ADR 0010) |
| 31 | 🟡 | Dependabot propunha Node 25 (versão sem LTS) | ✅ **Corrigido** — majors do Node e do `@types/node` ignorados; troca de LTS é manual |
| 32 | 🟡 | Dependabot abria uma PR por pacote de ecossistemas que precisam de versões casadas (Nest, Jest, Playwright), e cada uma quebrava sozinha | ✅ **Corrigido** — grupos `nestjs`, `jest`, `prisma`, `next-react` e `minor-and-patch`; Playwright (pacote e imagem) só por troca manual das duas juntas |
| 16 | 🟗 | `prisma migrate` via `docker compose run` perde as migrations (container efêmero) | 🟗 **Conhecimento fixo** — migrate sempre do host (README §Persistência) |
| 23 | 🟡 | Pacotes locais via `file:` + `--install-links` + `prepare` aninhado; 4 lockfiles; mudança no `contracts` exigia reinstalar os apps | ✅ **Corrigido** — pnpm workspaces + Turborepo, um lockfile, `contracts` em watch no `pnpm dev` (ADR 0007, substitui o 0004) |
| 17 | 🟗 | Repositório do template sem histórico (`TEMPLATE_REPO` aponta para fork com history) | 🟗 **Conhecimento fixo** — `new-project.sh` clona e reseta o `.git` de propósito |

---

## 7. Validação end-to-end do workflow (checklist por projeto originado)

**Este roteiro roda uma vez em cada projeto que nascer deste template** — é o
único teste real do circuito de GitHub Actions (a parte que não se valida sem
repo remoto). Feature trivial: "adicionar campo `version` no endpoint `/health`".
Ela é perfeita porque toca o contrato (obrigando a atualizar
`contracts/src/schema.ts`), o backend e os testes.

1. ✅ Setup da seção 3 completo; `docker compose up` de pé e testes verdes.
2. Abra a issue "adicionar campo de versão no /health" com o template Feature e
   aplique o label `ready-for-agent`.
3. Confirme que o job `opencode-spec` comenta o spec na issue e **para**,
   esperando `/aprovar`.
4. Comente `/aprovar`. Confirme que `opencode-implement` abre uma PR sozinho,
   com a mudança passando por `contracts/` primeiro.
5. Confirme que `opencode-review` roda em sessão separada e comenta ou aprova.
6. Confirme que `ci` passa na PR (testes + lint + format + e2e).
7. Faça o merge manual e registre a linha no `docs/harness-log.md`.

Se os 7 passos rodarem sem você editar YAML no meio do caminho, o projeto está
pronto para features reais. Qualquer atrito aqui é mais barato de corrigir
agora do que depois de replicado em outros projetos.

---

## 8. Troubleshooting rápido

| Sintoma | Causa provável | Ação |
|---|---|---|
| Workflow de spec falha logo na primeira issue | `/setup-matt-pocock-skills` não rodou (faltam `docs/agents/*.md`) | Rode o passo 3.5 e faça push |
| Workflow roda mas o modelo é inválido/vazio | Variables `MODEL_*` não configuradas | Passo 3.4c |
| Workflow de agente falha com erro de autenticação | Secret do provedor ausente ou App do OpenCode não instalado | Passo 3.4a e 3.4b |
| Agente abre a PR, mas `ci` e `opencode-review` não rodam | PR criada com `GITHUB_TOKEN` (o GitHub não dispara workflows nesse caso) | Confirme a instalação do App do OpenCode (3.4a); como paliativo, feche e reabra a PR manualmente |
| `/aprovar` comentado e nada acontece | Comentário não começa com `/aprovar`, autor não é mantenedor ou a issue não tem `ready-for-agent` | Ajuste e comente de novo |
| Issue com label `agent-failed` | Execução de agente falhou ou estourou o tempo | Abra o link do log no comentário, corrija a causa e repita o passo |
| `Cannot find module 'contracts'` (ou `dist` ausente) | `contracts` ainda não foi compilado | Rode pelos comandos da raiz (`pnpm dev`, `pnpm test`, `pnpm build`): o Turborepo compila o `contracts` antes |
| `package-lock.json` apareceu ou deps sumiram | alguém rodou `npm install` num pacote | Apague o `package-lock.json` e os `node_modules` e rode `pnpm install` na raiz |
| `Ignored build scripts` no install | dependência nova com script de build bloqueado pelo pnpm | Avalie a dependência e adicione-a em `allowBuilds` no `pnpm-workspace.yaml` |
| Migration criada sumiu | `prisma migrate` rodou via `docker compose run` (container efêmero) | Rode do host (`pnpm db:migrate` na raiz) e reaplique |
| `jest: not found` no `docker compose run frontend` | `frontend` é o runner slim sem toolchain | Use `frontend-dev` para comandos de dev |
| Review nunca acontece na PR | PR em rascunho, ou aberta antes da correção do trigger | Marque como pronta para review ou reabra a PR |
| Formatação diverge entre sessões de modelos diferentes | "Sotaque" de formatação de cada modelo | O pre-commit formata os arquivos staged; `pnpm format` resolve o resto; o CI garante o piso |
| Hook de pre-commit não roda | `pnpm install` não foi executado no clone (é ele que instala o hook) | Rode `pnpm install` na raiz |
| `pnpm lint` acusa `no-restricted-*` | Código cruzou uma fronteira do `AGENTS.md` | Siga a mensagem da regra (ex.: use o `EnvSchema`, o `PrismaService` ou o `src/lib/api.ts`) |
| Teste no CI não enxerga uma variável de ambiente | Turborepo em modo estrito filtra variáveis não declaradas | Adicione a variável em `globalPassThroughEnv` no `turbo.json` |

---

## 9. Resumo executivo

O boilerplate entrega o que promete: um circuito **issue → spec → aprovação →
implementação → review → merge humano** com contexto limpo entre etapas,
modelos roteados por fase nos workflows, memória de domínio persistente
(`CONTEXT.md` + ADRs), stack fixa (Prisma 7 + PostgreSQL) e sinais objetivos de
saúde (testes + lint + formatação + e2e). Tudo foi executado e está verde; as
armadilhas herdedas estão corrigidas (§6) e as decisões estão nos ADRs 0003–0005.

O passo que sobra é humano e roda uma única vez por projeto: a validação do
circuito de GitHub Actions com a feature trivial (§7). Com ele fechado, os
próximos projetos nascidos deste template partem de terreno conhecido.
