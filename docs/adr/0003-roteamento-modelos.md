# ADR 0003 — Roteamento de modelos vive nos workflows do GitHub

## Contexto

O projeto roteia modelos por fase do fluxo (spec, implement, review). O
README afirmava que o roteamento por skill estava em `.opencode/agents.json`
(chave `modelRouting`, com interpolação `${MODEL_SPEC}` etc.). A verificação
contra a spec de configuração do OpenCode mostrou que:

1. `agents.json` não é lido — os arquivos de configuração reconhecidos são
   `opencode.json`, `opencode.jsonc` ou `.opencode/opencode.json`, e agentes se
   definem em `.opencode/agent/<nome>.md`.
2. A interpolação `${VAR}` não é um formato que o OpenCode substitui (a sintaxe
   suportada é `{env:VAR}` e apenas em campos específicos).
3. Não existe "roteamento por skill" — skills não carregam `model`; o campo só
   existe em agentes e comandos.

Ou seja: o arquivo era configuração morta que sugeria um comportamento
inexistente — armadilha silenciosa para todo projeto derivado da base inicial.

## Decisão

- O roteamento de modelos é aplicado **exclusivamente nos workflows** de
  `.github/workflows/`, via GitHub Actions Variables (`MODEL_SPEC`,
  `MODEL_IMPLEMENT`, `MODEL_REVIEW`).
- `.opencode/agents.json` foi **removido**.
- Em sessões locais do OpenCode, a escolha de modelo é feita pelo usuário na
  TUI. Não há roteamento automático por skill.

## Consequências

- Positivas:
  - Onde os agentes realmente rodam (CI), o roteamento funciona e é
    verificável em um único lugar.
  - Trocar de modelo é alterar uma variável no GitHub — sem tocar em YAML nem
    em config do OpenCode.
  - Elimina configuração morta que mentia sobre o comportamento do sistema.
- Negativas / trade-offs:
  - Sem roteamento local: sessões interativas usam um modelo único por sessão.
  - Se um dia o roteamento local for necessário, o caminho é definir agentes em
    `.opencode/agent/*.md` com `model:` por agente — decisão futura, por
    projeto, não herdada da base inicial.
