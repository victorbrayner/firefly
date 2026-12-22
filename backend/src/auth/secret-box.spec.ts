import { randomBytes } from 'node:crypto';
import { open, seal } from './secret-box';

const key = randomBytes(32);

it('opens what it sealed, without showing the secret or repeating itself', () => {
  const sealed = seal('refresh-token', key, 'mentor@example.com');
  expect(sealed).not.toContain('refresh-token');
  expect(seal('refresh-token', key, 'mentor@example.com')).not.toBe(sealed);
  expect(open(sealed, key, 'mentor@example.com')).toBe('refresh-token');
});

it('refuses another key, another owner and altered data', () => {
  const sealed = seal('refresh-token', key, 'mentor@example.com');
  const parts = sealed.split('.');
  parts[3] = Buffer.from('outra-coisa').toString('base64url');
  expect(() => open(sealed, randomBytes(32), 'mentor@example.com')).toThrow();
  expect(() => open(sealed, key, 'other@example.com')).toThrow();
  expect(() => open(parts.join('.'), key, 'mentor@example.com')).toThrow();
  expect(() => open('v0.a.b.c', key, 'mentor@example.com')).toThrow(/formato/);
});
