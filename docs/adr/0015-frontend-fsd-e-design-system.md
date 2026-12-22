# ADR 0015 — Frontend em Feature-Sliced Design e visual no design-system

## Contexto
O protótipo validado virou o produto: são cerca de quinze telas, com regras de
agenda, dois temas e animações. A pasta `components/` única do exemplo não
comporta isso, e a regra "nada visual fora do design-system" não dizia onde fica
o CSS que só organiza uma tela.

## Decisão
**Estrutura: Feature-Sliced Design (FSD) v2.1**
(https://feature-sliced.design), em `frontend/src/`:

| Camada | O que guarda |
|---|---|
| `_app` | layouts e o que vale para o site inteiro |
| `_pages` | uma fatia por tela, com o que só ela usa |
| `features` | ações usadas por mais de uma tela (agendar, cancelar) |
| `entities` | conceitos do domínio; hoje, `schedule` (agenda, horários, encontros) |
| `shared` | cliente da API, configuração, datas e formatos, moldura das telas |

- As rotas do Next ficam em `frontend/app/`, fora de `src/`, e só apontam para
  `_pages`. O sublinhado em `_app` e `_pages` evita o conflito com os nomes que o
  Next reserva.
- Uma camada só importa das que estão abaixo dela. Cada fatia expõe um `index.ts`:
  de fora, importa-se dele com `@/`; dentro da fatia, o import é relativo.
- Código nasce na tela e só desce para `features` ou `entities` quando uma segunda
  tela precisa dele. A camada `widgets` não é usada.
- O `steiger`, verificador oficial do FSD, roda no `pnpm lint`.
- A skill oficial `feature-sliced-design` orienta os agentes.

**Visual:** o `design-system` guarda componentes, cores, fontes, temas e
animações. O CSS das fatias só organiza o espaço, em CSS Modules e com as variáveis
do design-system; um teste recusa cor crua no frontend.

- As cores vivem em `tokens.ts`; `styles/tokens.css` é gerado por
  `pnpm --filter design-system tokens`, e um teste acusa se os dois divergirem.
- Paleta âmbar "Manteiga" no lugar da azul; tema claro por padrão e escuro
  opcional. Fontes Gabarito (títulos) e Lexend (texto). Contraste mínimo de 4,5
  nos textos, coberto por teste.

**Dados de demonstração:** até a API da agenda existir, as telas usam dados
fictícios em memória, só em `entities/schedule/model/{demo,store}.ts`. Recarregar a
página os devolve ao início. Cada tarefa da etapa 1 troca um pedaço pelo backend.

Alternativas consideradas: organizar por tipo de arquivo (o exemplo atual), que
espalha cada tela por várias pastas; e Tailwind, que obrigaria a reescrever o CSS
já validado sem ganho para o usuário.

## Consequências
- Positivas:
  - O lugar de cada arquivo é previsível, e a máquina confere as fronteiras.
  - Trocar a demonstração pela API não mexe nas telas.
- Negativas / trade-offs:
  - Mais pastas e arquivos `index.ts` do que o tamanho atual exigiria.
  - Segurar o "voltar" do navegador depende de um ouvinte registrado antes do
    roteador do Next (`frontend/instrumentation-client.ts`).
