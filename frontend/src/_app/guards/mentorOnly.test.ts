/**
 * @jest-environment node
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const mentor = join(process.cwd(), 'app/mentor');

it('protects every mentor page except the login', () => {
  const pages = readdirSync(mentor, { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.endsWith('page.tsx'));
  const open = pages.filter(
    (file) => !readFileSync(join(mentor, file), 'utf8').includes('export default mentorOnly(')
  );
  expect(pages.length).toBeGreaterThan(5);
  expect(open).toEqual(['entrar/page.tsx']);
});
