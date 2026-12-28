// Fonte única das cores, fontes e medidas. `tokens.css` é gerado daqui por
// `pnpm --filter design-system tokens`; um teste falha se os dois divergirem.

const light = {
  bg: '#ffedb8',
  surface: '#fffaeb',
  raised: '#ffdc85',
  free: '#ffdc85', // dia com horário livre
  line: '#e6c870',
  control: '#84692a',
  fg: '#211900',
  soft: '#594812',
  mark: '#a85b00', // traços e pontos âmbar
  'accent-ink': '#7a4300', // texto âmbar
  halo: 'rgb(217 72 15 / 0.22)',
  wing: '#e39a00',
  leaf: '#f2c14e', // folhagem do fundo
  dusk: '#1f1805',
  ground: '#30270e',
  light: '#d9480f', // a luz do vaga-lume
  'on-light': '#ffffff',
  action: '#211900', // botão principal e horário escolhido
  'on-action': '#ffe9ae',
  'action-hover': '#453606',
  bad: '#a11212',
  good: '#1b6e3c',
};

export type Color = keyof typeof light;
type Palette = Record<Color, string>;

const dark: Palette = {
  bg: '#14100a',
  surface: '#1f190f',
  raised: '#30271a',
  free: '#4b3a14',
  line: '#3f3523',
  control: '#928567',
  fg: '#f4ecda',
  soft: '#c9bea2',
  mark: '#ffbe3c',
  'accent-ink': '#ffbe3c',
  halo: 'rgb(255 190 60 / 0.18)',
  wing: 'rgb(244 236 218 / 0.55)',
  leaf: '#3a2e12',
  dusk: '#1d170c',
  ground: '#272011',
  light: '#ffbe3c',
  'on-light': '#17130a',
  action: '#ffbe3c',
  'on-action': '#17130a',
  'action-hover': '#ffd070',
  bad: '#ff9585',
  good: '#86d9a6',
};

const night: Partial<Palette> = {
  bg: '#1f1805',
  surface: '#2e250d',
  raised: '#3b3013',
  free: '#3b3013',
  line: '#4d4120',
  control: '#9a8b5c',
  fg: '#fff6dc',
  soft: '#d3c69f',
  mark: '#ffbe3c',
  'accent-ink': '#ffbe3c',
  halo: 'rgb(255 190 60 / 0.2)',
  light: '#ffbe3c',
  action: '#ffbe3c',
  'on-action': '#17130a',
  'action-hover': '#ffd070',
  bad: '#ff9585',
};

const nightOnDark: Partial<Palette> = {
  bg: '#1d170c',
  surface: '#2b2314',
  raised: '#392f1c',
  free: '#392f1c',
  line: '#4a3e27',
  control: '#9a8c6b',
  fg: '#f4ecda',
  soft: '#c9bea2',
};

const sun: Partial<Palette> = {
  bg: '#ffc53d',
  surface: '#fff8e3',
  raised: '#ffe19a',
  free: '#ffe19a',
  line: '#dd9f17',
  control: '#76510a',
  fg: '#211900',
  soft: '#4a3800',
  mark: '#8a3b00',
  'accent-ink': '#6b3600',
  leaf: '#eda91c',
  action: '#211900',
  'on-action': '#ffe9ae',
  'action-hover': '#453606',
};

/* Papel: claro nos dois temas, para o e-mail. */
const paper: Partial<Palette> = {
  bg: '#f6f5f2',
  raised: '#e8e6e1',
  line: '#d3d0c8',
  fg: '#1c1b19',
  soft: '#5d5a54',
  light: '#d9480f',
  wing: '#e39a00',
};

export const tokens = {
  color: { light, dark },
  // Blocos de cor: redefinem as cores para tudo o que estiver dentro (data-tone).
  tone: { night, sun, paper },
  spacing: [4, 8, 12, 16, 24, 32, 48],
  radius: { sm: 4, md: 8, lg: 12 },
  font: {
    display: 'var(--font-gabarito), system-ui, sans-serif',
    text: 'var(--font-lexend), system-ui, sans-serif',
  },
  ease: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
} as const;

export const colorNames = Object.keys(light) as Color[];

/* Área do mentor no escuro: telas densas, então as camadas ficam mais distantes entre si. */
const denseDark: Partial<Palette> = {
  surface: '#2f2718',
  raised: '#5a4613',
  line: '#62553a',
  control: '#b0a383',
  soft: '#d6cbaf',
};

/* Destaque: escuro no tema claro e aceso no escuro. */
const spotlightOnDark: Partial<Palette> = {
  bg: '#ffc53d',
  surface: '#fff8e3',
  raised: '#ffe19a',
  free: '#ffe19a',
  line: '#a87307',
  control: '#76510a',
  fg: '#211900',
  soft: '#4a3800',
  mark: '#8a3b00',
  'accent-ink': '#6b3600',
  bad: '#8f0f0f',
};

const block = (selector: string, values: Record<string, string>) =>
  `${selector} {\n${Object.entries(values)
    .map(
      ([name, value]) =>
        `  ${name.startsWith('--') || !(name in light) ? name : `--${name}`}: ${value};`
    )
    .join('\n')}\n}\n`;

export function tokensToCss(): string {
  const { spacing, radius, font, ease } = tokens;
  return [
    '/* Gerado de tokens.ts por `pnpm --filter design-system tokens`. Não edite. */',
    block(':root', {
      '--display': font.display,
      '--text': font.text,
      '--ease': ease,
      ...Object.fromEntries(spacing.map((px, i) => [`--s${i + 1}`, `${px}px`])),
      ...Object.fromEntries(Object.entries(radius).map(([k, px]) => [`--r-${k}`, `${px}px`])),
    }),
    block(":root,\n[data-theme='light']", { ...light, 'color-scheme': 'light' }),
    block("[data-theme='dark']", { ...dark, 'color-scheme': 'dark' }),
    block("[data-tone='sun']", sun as Record<string, string>),
    block("[data-tone='paper']", paper as Record<string, string>),
    block("[data-tone='night'],\n[data-tone='spotlight']", night as Record<string, string>),
    block("[data-theme='dark'] [data-tone='night']", nightOnDark as Record<string, string>),
    block("[data-theme='dark'] [data-density='dense']", denseDark as Record<string, string>),
    block("[data-theme='dark'] [data-tone='spotlight']", spotlightOnDark as Record<string, string>),
  ].join('\n');
}

/* Cores dos e-mails, que o backend monta e não aceitam variáveis CSS. */
export function emailPalette(): string {
  const { bg, surface, line, fg, soft, light: glow } = light;
  const colors = { bg, surface, line, fg, soft, light: glow, accentInk: light['accent-ink'] };
  const lines = Object.entries(colors).map(([name, value]) => `  ${name}: '${value}',`);
  return [
    '// Gerado de design-system/tokens.ts por `pnpm --filter design-system tokens`. Não edite.',
    'export const palette = {',
    ...lines,
    '};',
    '',
  ].join('\n');
}
