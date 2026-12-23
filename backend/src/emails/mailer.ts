export type Email = {
  // Repetir o envio com a mesma chave em 24 horas não manda outra mensagem.
  key: string;
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
  attachment?: { filename: string; content: string };
};

// Quem entrega os e-mails. O resto do sistema só conhece esta classe, não o Resend.
export abstract class Mailer {
  /* Rejeita quando o e-mail não foi aceito para entrega. */
  abstract send(email: Email): Promise<void>;
}
