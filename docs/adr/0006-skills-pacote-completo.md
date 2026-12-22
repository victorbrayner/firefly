# ADR 0006 — Pacote completo de skills, roteado por fase

## Contexto

O ADR 0002 e o README descreviam um "conjunto mínimo" de 11 skills, mas
`.opencode/skills/` contém 40 (ver `skills-lock.json`): o pacote completo do
Matt Pocock mais as 5 skills de stack. Uma auditoria apontou a divergência e o
risco de o agente acionar skills irrelevantes para a tarefa (por exemplo,
skills de escrita ou de entrevista dentro de um workflow sem humano).

As skills não são de autoria deste projeto. Editá-las ou podá-las criaria um
fork local difícil de atualizar a partir das fontes.

## Decisão

- O pacote completo é mantido **exatamente no formato original**. Nenhuma
  skill é editada nem removida localmente.
- A escolha de quais skills cada fase usa fica **fora das skills**:
  - no `AGENTS.md`, com um mapa de skills por fase do fluxo issue-to-PR;
  - nos prompts dos workflows de `.github/workflows/`, que nomeiam as skills
    de cada fase e proíbem as de entrevista no CI.
- Atualização das skills é só reinstalação a partir das fontes registradas em
  `skills-lock.json` (`npx skills@latest add <source>`), movendo para
  `.opencode/skills/` quando necessário.
- Este ADR substitui a parte do ADR 0002 que fala em "conjunto mínimo"; a
  escolha das skills de stack daquele ADR continua válida.

## Consequências

- Positivas:
  - As skills podem ser atualizadas das fontes sem conflito com edições locais.
  - O comportamento esperado por fase fica explícito num lugar que o OpenCode
    carrega sempre (`AGENTS.md`).
  - A documentação passa a descrever o que está realmente instalado.
- Negativas / trade-offs:
  - O catálogo de skills continua grande; a contenção depende do agente seguir
    o `AGENTS.md` e os prompts, não de uma barreira técnica.
  - Skills novas nas fontes precisam ser classificadas no mapa do `AGENTS.md`
    a cada atualização.
