'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Button,
  Hint,
  RadioField,
  SelectField,
  TextAreaField,
  TextButton,
  TextField,
} from 'design-system';
import { priceOf, useSchedule } from '@/entities/schedule';
import {
  bookingActions,
  BookingSteps,
  BookingSummary,
  LeaveGuard,
  minutesOf,
  SummaryLayout,
  useDraft,
  validateForm,
  type BookingForm,
  type FormErrors,
} from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { useRedirect } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';

const STAGES = ['Estudante', 'Em transição', 'Júnior', 'Pleno ou mais'];
const SOURCES = ['LinkedIn', 'Instagram', 'YouTube', 'Indicação de alguém', 'Outro'];

export function BookingFormPage() {
  const router = useRouter();
  const schedule = useSchedule();
  const draft = useDraft();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [ready] = useState(Boolean(draft.slot) && !draft.done);
  useRedirect(!ready, routes.home);
  // Voltou do Pix: a reserva é solta, e os dados continuam.
  useEffect(() => bookingActions.releaseHold(), []);

  const { service, slot, form } = draft;
  if (!schedule || !ready || !slot) return <StudentShell>{null}</StudentShell>;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = validateForm(service, form);
    setErrors(found);
    const [first] = Object.keys(found);
    if (first) {
      const field = formRef.current?.elements.namedItem(first);
      (field instanceof RadioNodeList
        ? (field[0] as HTMLElement)
        : (field as HTMLElement)
      )?.focus();
      return;
    }
    const result = bookingActions.submit();
    if (result?.next === 'done') router.replace(routes.meetingDone(result.meetingId));
    if (result?.next === 'pix') router.push(routes.pix);
    if (result?.next === 'refused') router.push(routes.notice);
  };
  const field = (name: keyof BookingForm) => ({
    name,
    error: errors[name],
    value: form[name] ?? '',
    onChange: (event: { target: { value: string } }) =>
      bookingActions.write(name, event.target.value),
  });
  const radio = (name: keyof BookingForm) => ({
    name,
    error: errors[name],
    value: form[name],
    onChange: (value: string) => bookingActions.write(name, value),
  });
  const minutes = minutesOf(draft);

  return (
    <StudentShell>
      <BookingSteps current="Seus dados" paid={slot.kind !== 'free'} />
      <PageTitle>Conte um pouco sobre você</PageTitle>
      <SummaryLayout>
        <form ref={formRef} onSubmit={submit} noValidate>
          <TextField label="Nome" autoComplete="name" {...field('name')} />
          <TextField
            label="E-mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            {...field('email')}
          />
          <Hint>A confirmação e o link do encontro vão para este e-mail.</Hint>
          {service === 'aula' ? (
            <TextAreaField
              label="O que você quer aprender nesta aula?"
              rows={3}
              {...field('topic')}
            />
          ) : (
            <>
              <RadioField
                label="Em que momento da carreira você está?"
                options={STAGES}
                {...radio('stage')}
              />
              <RadioField
                label="É sua primeira vez nesta mentoria?"
                options={['Sim', 'Não']}
                {...radio('firstTime')}
              />
              <SelectField
                label="Como você ficou sabendo destes encontros?"
                placeholder="Escolha uma opção"
                options={SOURCES}
                {...field('source')}
              />
              <TextAreaField
                label={
                  <>
                    O que motivou você a agendar? <small>(opcional)</small>
                  </>
                }
                rows={4}
                {...field('motivation')}
              />
            </>
          )}
          <Button type="submit" variant="primary" wide>
            {slot.kind === 'free' ? 'Confirmar mentoria' : 'Ir para o Pix'}
          </Button>
        </form>
        <BookingSummary
          kind={slot.kind}
          start={slot.start}
          minutes={minutes}
          price={priceOf(schedule.prices, slot.kind, minutes)}
        >
          <TextButton as={Link} href={routes.pick(service)}>
            Trocar horário
          </TextButton>
        </BookingSummary>
      </SummaryLayout>
      <LeaveGuard
        reason={draft.done ? null : 'booking'}
        start={slot.start}
        inside={[routes.pick(service), routes.form, routes.pix, routes.notice]}
        onLeave={() => bookingActions.choose(null)}
      />
    </StudentShell>
  );
}
