import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

// Criptografia do que não pode ser lido por quem só tem o banco (AES-256-GCM).
// `context` amarra o segredo ao dono: trocado de linha, ele não abre.
const VERSION = 'v1';

export function seal(secret: string, key: Buffer, context: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return [VERSION, ...[iv, cipher.getAuthTag(), data].map((b) => b.toString('base64url'))].join(
    '.',
  );
}

export function open(sealed: string, key: Buffer, context: string): string {
  const [version, iv, tag, data] = sealed.split('.');
  if (version !== VERSION || !iv || !tag || !data) throw new Error('Segredo em formato inválido.');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'), {
    authTagLength: 16,
  });
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return (
    decipher.update(Buffer.from(data, 'base64url'), undefined, 'utf8') + decipher.final('utf8')
  );
}
