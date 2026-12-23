import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { ENV, type Env } from '../config/env';
import { Mailer, type Email } from './mailer';

const ErrorSchema = z.object({ name: z.string() });

@Injectable()
export class ResendMailer extends Mailer {
  constructor(@Inject(ENV) private readonly env: Env) {
    super();
  }

  async send({ key, to, replyTo, subject, html, text, attachment }: Email): Promise<void> {
    const response = await fetch(`${this.env.RESEND_URL}/emails`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.env.RESEND_API_KEY}`,
        'content-type': 'application/json',
        // O Resend recusa pedidos sem este cabeçalho.
        'user-agent': 'scheduling-api/1.0',
        'idempotency-key': key,
      },
      body: JSON.stringify({
        from: this.env.EMAIL_FROM,
        to,
        reply_to: replyTo,
        subject,
        html,
        text,
        attachments: attachment && [
          {
            filename: attachment.filename,
            content: Buffer.from(attachment.content).toString('base64'),
          },
        ],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) return;
    // Só o motivo curto: a mensagem completa pode citar o endereço do aluno.
    const body = ErrorSchema.safeParse(await response.json().catch(() => null));
    // A chave já foi usada: a mensagem saiu antes, só com outra hora no arquivo de agenda.
    if (response.status === 409 && body.data?.name === 'invalid_idempotent_request') return;
    throw new Error(`Resend: ${response.status}, ${body.data?.name ?? 'sem detalhe'}`);
  }
}
