# DESIGN.md

## Onde fica cada coisa

- `tokens.ts`: fonte única de cores, medidas e fontes. Depois de mudar, rode
  `pnpm --filter design-system tokens` para gerar `styles/tokens.css`.
- `styles/`: base da página e animações de uso geral.
- `components/`: componentes, cada um com o seu CSS Module.
- `theme/`: escolha do tema e o amanhecer da troca. `motion/`: movimentos em
  JavaScript.
- O frontend importa só do `index.ts` e de `styles/index.css`.

## Cor

- Tema claro por padrão; o escuro é escolha da pessoa e fica lembrado.
- Use as variáveis pelo papel (`--fg`, `--soft`, `--surface`, `--action`), nunca a
  cor crua.
- `data-tone="night | sun | spotlight | paper"` muda as cores de um bloco inteiro.
  `data-density="dense"` separa mais as camadas nas telas do mentor.
- Contraste mínimo de 4,5 nos textos e 3 nas bordas de controles, nos dois temas.
- O tema escuro é quente: marrons no lugar de cinzas. `--free` marca os dias com horário.
- Sem gradientes e sem sombras. A exceção é o céu da troca de tema.

## Forma e espaço

- Espaçamento sempre da escala `--s1` a `--s7`. Prefira os espaços por papel, que
  diminuem sozinhos no celular: `--gutter`, `--section`, `--head` e `--card`.
- Títulos e horários em Gabarito, texto em Lexend. O zero não tem corte.
- Setas são o `Chevron`, com o mesmo traço arredondado dos desenhos; nunca um
  caractere ou o ícone do navegador.
- Um botão principal por decisão; os outros são secundários (contorno).

## Movimento

- Toda animação responde a uma ação ou guia o olhar, e some com
  `prefers-reduced-motion`.

## Componente novo

- Nasce em `components/`, com teste quando tem comportamento. CSS que só organiza
  uma tela fica na fatia dela, no frontend (ADR 0015).
