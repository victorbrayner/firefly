# ADR 0011 — Skills em `.claude/skills/`

## Contexto

As skills precisam estar disponíveis no OpenCode e no Claude Code. O Claude
Code lê `.claude/skills/`; o OpenCode lê `.opencode/skills/` e também
`.claude/skills/`, como caminho de compatibilidade
(https://opencode.ai/docs/skills/).

## Decisão

- As skills saem de `.opencode/skills/` e passam a viver em `.claude/skills/`,
  sem alteração de conteúdo. Há uma única cópia, sem symlink.
- Substitui o local citado nos ADRs 0002 e 0006; o restante deles continua
  válido.

## Consequências

- Positivas:
  - As duas ferramentas usam os mesmos arquivos.
- Negativas / trade-offs:
  - O OpenCode depende do caminho de compatibilidade.
  - Skills instaladas em outra pasta precisam ser movidas para
    `.claude/skills/`.
