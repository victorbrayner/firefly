import { writeFileSync } from 'node:fs';
import { tokensToCss } from '../tokens.ts';

writeFileSync(new URL('../styles/tokens.css', import.meta.url), tokensToCss());
