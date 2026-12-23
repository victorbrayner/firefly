import { writeFileSync } from 'node:fs';
import { emailPalette, tokensToCss } from '../tokens.ts';

writeFileSync(new URL('../styles/tokens.css', import.meta.url), tokensToCss());
writeFileSync(new URL('../../backend/src/emails/palette.ts', import.meta.url), emailPalette());
