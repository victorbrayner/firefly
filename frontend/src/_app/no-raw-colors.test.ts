/**
 * @jest-environment node
 */
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Regra 2 do AGENTS.md: no frontend o CSS só organiza o espaço; cor vem do design-system.
const root = join(__dirname, '..');
const files = globSync('**/*.css', { cwd: root });

it('finds the style files', () => expect(files.length).toBeGreaterThan(5));

it.each(files)('%s has no raw colour', (file) => {
  const css = readFileSync(join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const raw = /#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch|oklab|lab|lch)a?\(|:\s*(white|black)\b/gi;
  expect(css.match(raw) ?? []).toEqual([]);
});
