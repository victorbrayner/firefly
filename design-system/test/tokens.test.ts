import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { colorNames, emailPalette, tokens, tokensToCss, type Color } from '../tokens';

const { color, tone } = tokens;

describe('tokens.css', () => {
  it('is generated from tokens.ts (run `pnpm --filter design-system tokens`)', () => {
    const file = readFileSync(join(__dirname, '../styles/tokens.css'), 'utf8');
    expect(file.replace(/\r\n/g, '\n')).toBe(tokensToCss());
  });

  it('is also the source of the e-mail colours', () => {
    const file = readFileSync(join(__dirname, '../../backend/src/emails/palette.ts'), 'utf8');
    expect(file.replace(/\r\n/g, '\n')).toBe(emailPalette());
  });

  it('defines every colour in both themes', () => {
    expect(Object.keys(color.dark).sort()).toEqual([...colorNames].sort());
  });
});

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

const palettes: Record<string, Record<Color, string>> = {
  light: color.light,
  dark: color.dark,
  sun: { ...color.light, ...tone.sun },
  night: { ...color.light, ...tone.night },
  paper: { ...color.light, ...tone.paper },
};

describe.each(Object.entries(palettes))('contrast in %s', (_, palette) => {
  it.each<[Color, Color, number]>([
    ['fg', 'bg', 4.5],
    ['soft', 'bg', 4.5],
    ['fg', 'surface', 4.5],
    ['soft', 'surface', 4.5],
    ['accent-ink', 'surface', 4.5],
    ['bad', 'surface', 4.5],
    ['on-action', 'action', 4.5],
    ['on-action', 'action-hover', 4.5],
    ['control', 'bg', 3],
    ['fg', 'free', 4.5],
    ['mark', 'free', 3],
  ])('%s on %s is at least %s', (ink, ground, minimum) => {
    expect(contrast(palette[ink], palette[ground])).toBeGreaterThanOrEqual(minimum);
  });
});
