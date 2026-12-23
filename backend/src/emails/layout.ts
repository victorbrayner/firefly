import { palette } from './palette';

export type Link = { text: string; href: string };
export type Block =
  | { p: (string | Link)[] }
  | { facts: { label: string; value: string | Link }[] }
  | { note: string };

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`).replace(/\r?\n/g, '<br>');

const inline = (part: string | Link) =>
  typeof part === 'string'
    ? escape(part)
    : `<a href="${escape(part.href)}" style="color:${palette.accentInk}">${escape(part.text)}</a>`;

function toHtml(block: Block): string {
  if ('p' in block)
    return `<p style="margin:0 0 20px">${block.p.map((part) => inline(part)).join('')}</p>`;
  if ('note' in block)
    return `<p style="margin:28px 0 0;font-size:14px;color:${palette.soft}">${escape(block.note)}</p>`;
  const rows = block.facts.map(({ label, value }, i) => {
    const border = i ? `border-top:1px solid ${palette.line};` : '';
    return `<tr><td style="${border}padding:10px 16px 10px 0;color:${palette.soft};vertical-align:top">${escape(label)}</td><td style="${border}padding:10px 0;text-align:right;overflow-wrap:anywhere;word-break:break-word">${inline(value)}</td></tr>`;
  });
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;font-size:16px">${rows.join('')}</table>`;
}

function toText(block: Block): string {
  const plain = (part: string | Link) =>
    typeof part === 'string' ? part : `${part.text}: ${part.href}`;
  if ('p' in block) return block.p.map(plain).join('');
  if ('note' in block) return block.note;
  return block.facts
    .map(({ label, value }) => `${label}: ${typeof value === 'string' ? value : value.href}`)
    .join('\n');
}

/* E-mails só aceitam estilo dentro de cada elemento, e tabelas são o que todos os
   programas desenham igual. As cores vêm do design-system (palette.ts é gerado). */
export function render(blocks: Block[]): { html: string; text: string } {
  const html = `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Firefly</title></head>
<body style="margin:0;background:${palette.bg}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${palette.bg}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${palette.surface};border:1px solid ${palette.line};border-radius:12px"><tr><td style="padding:28px 24px;font-family:Verdana,Geneva,sans-serif;font-size:16px;line-height:1.6;color:${palette.fg}">
<p style="margin:0 0 24px;font-size:22px;font-weight:700">Firefly<span style="color:${palette.light}">.</span></p>
${blocks.map(toHtml).join('\n')}
</td></tr></table>
</td></tr></table>
</body>
</html>`;
  return { html, text: `${blocks.map(toText).join('\n\n')}\n` };
}
