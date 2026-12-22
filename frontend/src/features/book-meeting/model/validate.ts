import type { Service } from '@/entities/schedule';
import type { BookingForm } from './draft';

export type FormErrors = Partial<Record<keyof BookingForm, string>>;

/* Erros na ordem dos campos na tela: o primeiro recebe o foco. */
export function validateForm(service: Service, form: BookingForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.name?.trim()) errors.name = 'Escreva o seu nome.';
  if (!/^\S+@\S+\.\S+$/.test((form.email ?? '').trim()))
    errors.email = 'Confira o e-mail. Exemplo: nome@email.com';
  if (service === 'aula') {
    if (!form.topic?.trim()) errors.topic = 'Conte o que você quer aprender.';
    return errors;
  }
  if (!form.stage) errors.stage = 'Escolha uma opção.';
  if (!form.firstTime) errors.firstTime = 'Escolha sim ou não.';
  if (!form.source) errors.source = 'Escolha uma opção.';
  return errors;
}
