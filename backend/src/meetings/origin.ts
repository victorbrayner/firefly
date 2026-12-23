import { createHmac } from 'node:crypto';
import { isIPv6 } from 'node:net';

/* Uma casa ou um celular em IPv6 troca de endereço à vontade dentro do mesmo /64: só a
   primeira metade identifica a conexão. */
function network(ip: string): string {
  const mapped = /^::ffff:([\d.]+)$/i.exec(ip);
  if (mapped) return mapped[1];
  if (!isIPv6(ip)) return ip;
  const [head, tail] = ip.toLowerCase().split('::');
  const groups = head ? head.split(':') : [];
  if (tail !== undefined) {
    const rest = tail ? tail.split(':').length : 0;
    while (groups.length + rest < 8) groups.push('0');
    if (tail) groups.push(...tail.split(':'));
  }
  return groups
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(':');
}

/* Reconhece a mesma conexão sem guardar o endereço dela. */
export const originOf = (ip: string, key: Buffer): string =>
  createHmac('sha256', key)
    .update(`booking:${network(ip.trim())}`)
    .digest('hex');
