import { MOTIVATION_MAX, NAME_MAX, StudentEmailSchema, StudentNameSchema } from 'contracts';
import type { Service } from '@/entities/schedule';
import type { BookingForm } from '@/features/book-meeting';

export type FormErrors = Partial<Record<keyof BookingForm, string>>;

/* Erros na ordem dos campos na tela: o primeiro recebe o foco. */
export function validateForm(service: Service, form: BookingForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.name?.trim()) errors.name = 'Escreva o seu nome.';
  else if (form.name.trim().length > NAME_MAX) errors.name = `Use até ${NAME_MAX} letras.`;
  else if (!StudentNameSchema.safeParse(form.name).success)
    errors.name = 'Escreva só o seu nome, sem links, pontos no meio nem símbolos.';
  if (!StudentEmailSchema.safeParse(form.email ?? '').success)
    errors.email = 'Confira o e-mail. Exemplo: nome@email.com';
  if (service === 'aula') {
    if (!form.topic?.trim()) errors.topic = 'Conte o que você quer aprender.';
    return errors;
  }
  if (!form.stage) errors.stage = 'Escolha uma opção.';
  if (!form.firstTime) errors.firstTime = 'Escolha sim ou não.';
  if (!form.source) errors.source = 'Escolha uma opção.';
  if ((form.motivation ?? '').trim().length > MOTIVATION_MAX)
    errors.motivation = `Resuma um pouco: cabem até ${MOTIVATION_MAX} letras.`;
  return errors;
}
