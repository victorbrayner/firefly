# USAGE_GUIDE.md — Guia de Uso do Workflow GitHub + OpenCode

Este guia documenta como as features do Firefly são desenvolvidas com o
workflow de agentes (OpenCode + GitHub Actions + skills do Matt Pocock).

Se está configurando o repositório pela primeira vez, siga a seção 3 na ordem —
**não pule etapas**, porque o workflow automatizado depende de um setup local
único que não é óbvio.

---

## 1. Visão geral

O fluxo é issue → spec → aprovação → implementação → review → merge humano. O
único passo que não roda fora de um repositório real no GitHub é o circuito de
Actions em si; o roteiro da seção 7 existe para validá-lo uma vez.

O roteamento de modelos vive exclusivamente nos workflows do GitHub
(`${{ vars.MODEL_* }}`), que é onde os agentes realmente rodam (ADR 0003). Não
existe roteamento de modelo por skill: localmente, o modelo é o que você
escolher na TUI.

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

## 3. Setup inicial do repositório (15–20 min, na ordem)

Esta é a parte que **não pode ser pulada**. O workflow automatizado quebra de
formas silenciosas se qualquer uma dessas etapas faltar.

### 3.1 Preparar o ambiente local

```bash
cp .env.example .env
pnpm install
```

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
os testes de smoke dão sinal barato de "quebrou" para o agente. Um repositório que
nasce vermelho produz PRs vermelhas.

> **Duas convenções que evitam atrito:**
> - Desenvolvimento local fora do Docker é pela raiz do monorepo:
>   `pnpm install` e `pnpm dev` (ADR 0007). O `contracts` compila em modo watch
>   junto com os apps; não há passo manual de build nem reinstalação.
> - O serviço `frontend` é o runner slim do standalone (produção); a toolchain
>   (jest/eslint/prettier) roda no `frontend-dev`. Comandos de desenvolvimento
>   sempre citam `frontend-dev`.

### 3.3 Subir o código

O repositório remoto (`victorbrayner/firefly`) já existe:

```bash
git push -u origin main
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
faltando ou permissão errada. É obrigatório antes da primeira feature real.

---

## 4. Ciclo de vida de uma feature (o passo a passo do dia a dia)

Depois do setup da seção 3, cada feature segue este ciclo.

### Passo 1 — Abrir a issue (humano)

Use o modelo de issue **Feature**, **Bug** ou **Chore** (`.github/ISSUE_TEMPLATE/`).
Mantenha a issue pequena: uma fatia vertical que vire uma PR revisável em ~15
minutos. Se passar de ~3 critérios de aceitação independentes, quebre em mais
de uma issue. No modelo Feature, preencha:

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

Merge automático **não existe** neste projeto, deliberadamente. Com o
`scripts/protect-main.sh` aplicado, o GitHub só libera o merge com o `ci` verde
e uma aprovação. O template de PR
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
   decisão, no formato Contexto/Decisão/Consequências (modelo em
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

## 6. Armadilhas permanentes

- **Migrations sempre do host.** `prisma migrate` via `docker compose run` perde
  os arquivos (container efêmero). Use `pnpm db:migrate` na raiz.
- **Só pnpm.** `npm install` cria `package-lock.json` e quebra o workspace.
- **Node e Playwright sobem de versão só à mão.** O Dependabot ignora majors do
  Node (só LTS) e o Playwright (pacote e imagem) precisa trocar junto.
- **O agente só abre PR que dispara CI se criada pelo GitHub App do OpenCode**,
  não pelo `GITHUB_TOKEN` (§3.4a).

---

## 7. Validação end-to-end do workflow

**Este roteiro roda uma vez** — é o único teste real do circuito de GitHub
Actions (a parte que não se valida sem repo remoto). Feature trivial:
"adicionar campo `version` no endpoint `/health`". Ela é perfeita porque toca o
contrato (obrigando a atualizar `contracts/src/health.ts`), o backend e os
testes.

1. ✅ Setup da seção 3 completo; `docker compose up` de pé e testes verdes.
2. Abra a issue "adicionar campo de versão no /health" com o modelo Feature e
   aplique o label `ready-for-agent`.
3. Confirme que o job `opencode-spec` comenta o spec na issue e **para**,
   esperando `/aprovar`.
4. Comente `/aprovar`. Confirme que `opencode-implement` abre uma PR sozinho,
   com a mudança passando por `contracts/` primeiro.
5. Confirme que `opencode-review` roda em sessão separada e comenta ou aprova.
6. Confirme que `ci` passa na PR (testes + lint + format + e2e).
7. Faça o merge manual e registre a linha no `docs/harness-log.md`.

Se os 7 passos rodarem sem você editar YAML no meio do caminho, o projeto está
pronto para features reais.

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
| `pnpm lint` acusa `no-restricted-*` | Código cruzou uma fronteira do `AGENTS.md` | Siga a mensagem da regra (ex.: use o `EnvSchema`, o `PrismaService` ou o `request` de `@/shared/api`) |
| Teste no CI não enxerga uma variável de ambiente | Turborepo em modo estrito filtra variáveis não declaradas | Adicione a variável em `globalPassThroughEnv` no `turbo.json` |
