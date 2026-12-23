import { originOf } from './origin';

const key = Buffer.alloc(32, 'k');
const same = (a: string, b: string) => originOf(a, key) === originOf(b, key);

it('does not keep the address, and depends on the key', () => {
  expect(originOf('203.0.113.7', key)).toMatch(/^[0-9a-f]{64}$/);
  expect(originOf('203.0.113.7', Buffer.alloc(32, 'x'))).not.toBe(originOf('203.0.113.7', key));
});

it('tells IPv4 addresses apart', () => {
  expect(same('203.0.113.7', '203.0.113.8')).toBe(false);
  expect(same('::ffff:203.0.113.7', '203.0.113.7')).toBe(true);
});

it('treats an IPv6 /64 as a single connection', () => {
  expect(same('2001:db8:1:2::1', '2001:0db8:1:2:aaaa:bbbb:cccc:dddd')).toBe(true);
  expect(same('2001:db8::1', '2001:db8:0:0:9::')).toBe(true);
  expect(same('2001:db8:1:2::1', '2001:db8:1:3::1')).toBe(false);
});
