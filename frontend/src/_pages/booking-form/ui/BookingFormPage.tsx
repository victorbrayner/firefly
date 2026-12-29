'use client';

import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CAREER_STAGES, SOURCES } from 'contracts';
import {
  Button,
  Hint,
  Muted,
  Note,
  RadioField,
  SelectField,
  TextAreaField,
  TextButton,
  TextField,
} from 'design-system';
import { priceOf, useSchedule, type ScheduleState } from '@/entities/schedule';
import {
  bookingActions,
  BookingSteps,
  BookingSummary,
  LeaveGuard,
  minutesOf,
  SummaryLayout,
  useDraft,
  type BookingForm,
} from '@/features/book-meeting';
import { CONTACT_EMAIL, routes } from '@/shared/config';
import { useRedirect } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';
import { bookSessionAction, type BookProblem } from '../api/book-session-action';
import { sessionOf } from '../model/session';
import { validateForm, type FormErrors } from '../model/validate';
import css from './booking-form.module.css';

/* Ao recarregar, o rascunho e a agenda só existem depois da primeira pintura. */
export function BookingFormPage() {
  const schedule = useSchedule();
  return schedule ? <Form schedule={schedule} /> : <StudentShell>{null}</StudentShell>;
}

function Form({ schedule }: { schedule: ScheduleState }) {
  const router = useRouter();
  const draft = useDraft();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [problem, setProblem] = useState<BookProblem | null>(null);
  const [sending, startSending] = useTransition();
  const [ready] = useState(Boolean(draft.slot) && !draft.done);
  useRedirect(!ready, routes.home);
  // Voltou do Pix: a reserva é solta, e os dados continuam.
  useEffect(() => bookingActions.releaseHold(), []);

  const { service, slot, form } = draft;
  if (!ready || !slot) return <StudentShell>{null}</StudentShell>;

  const bookSession = () => {
    const session = sessionOf(bookingActions.sessionId(), slot.start, form);
    setProblem(null);
    startSending(async () => {
      // Sem internet, nem chega ao servidor.
      const found = await bookSessionAction(session).catch(() => ({ reason: 'failed' as const }));
      switch (found?.reason) {
        case undefined:
          bookingActions.finish();
          return router.replace(routes.meetingDone(session.id));
        case 'alreadyBooked':
        case 'tooSoon':
        case 'paused':
          bookingActions.refuse(found);
          return router.push(routes.notice);
        default:
          setProblem(found);
      }
    });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (sending || draft.done) return;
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
    if (service === 'mentoria') return bookSession();
    if (bookingActions.submit()?.next === 'pix') router.push(routes.pix);
  };
  /* Um erro mostrado acompanha a correção e some quando o campo fica certo. */
  const write = (name: keyof BookingForm, value: string) => {
    bookingActions.write(name, value);
    if (errors[name])
      setErrors({ ...errors, [name]: validateForm(service, { ...form, [name]: value })[name] });
  };
  const field = (name: keyof BookingForm) => ({
    name,
    error: errors[name],
    value: form[name] ?? '',
    onChange: (event: { target: { value: string } }) => write(name, event.target.value),
  });
  const radio = (name: keyof BookingForm) => ({
    name,
    error: errors[name],
    value: form[name],
    onChange: (value: string) => write(name, value),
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
                options={CAREER_STAGES}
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
          <div role="alert">
            {problem?.reason === 'taken' && (
              <Note>
                <strong>Esse horário acabou de ser ocupado.</strong> O que você escreveu continua
                aqui. Escolha outro horário para confirmar.
              </Note>
            )}
            {problem?.reason === 'tooManyAttempts' && (
              <Note>
                <strong>Foram muitas tentativas pela sua conexão.</strong> O que você escreveu
                continua aqui. Tente de novo em uma hora ou, se preferir,{' '}
                <a href={`mailto:${CONTACT_EMAIL}`}>escreva para mim</a>.
              </Note>
            )}
            {problem?.reason === 'dayLimit' && (
              <Note>
                <strong>Não dá para marcar mais encontros por hoje.</strong> O que você escreveu
                continua aqui. Tente de novo amanhã ou, se preferir,{' '}
                <a href={`mailto:${CONTACT_EMAIL}`}>escreva para mim</a>.
              </Note>
            )}
            {problem?.reason === 'failed' && (
              <Note>
                <strong>Não foi possível confirmar agora.</strong> O que você escreveu continua
                aqui. Espere alguns segundos e tente de novo.
              </Note>
            )}
          </div>
          {problem?.reason === 'taken' ? (
            <Button as={Link} variant="primary" wide href={routes.pick(service)}>
              Escolher outro horário
            </Button>
          ) : (
            <Button type="submit" variant="primary" wide aria-disabled={sending}>
              {sending
                ? 'Confirmando…'
                : service === 'aula'
                  ? 'Ir para o Pix'
                  : 'Confirmar mentoria'}
            </Button>
          )}
          <div className={css.privacy}>
            <Muted>
              Uso os seus dados só para o que está na{' '}
              <a href={routes.privacy} target="_blank">
                página de privacidade
              </a>
              , e você pode pedir que eu os apague.
            </Muted>
          </div>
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
        // Horário perdido para outra pessoa: não há mais o que segurar.
        reason={draft.done || problem?.reason === 'taken' ? null : 'booking'}
        start={slot.start}
        inside={[routes.pick(service), routes.form, routes.pix, routes.notice]}
        onLeave={() => bookingActions.choose(null)}
      />
    </StudentShell>
  );
}
