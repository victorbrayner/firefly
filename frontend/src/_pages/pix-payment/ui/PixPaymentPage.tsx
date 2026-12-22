'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArtPanel,
  Button,
  CheckMark,
  Countdown,
  Panel,
  Row,
  SampleQr,
  TextButton,
  toast,
} from 'design-system';
import { RULES } from '@/entities/schedule';
import {
  bookingActions,
  BookingSteps,
  BookingSummary,
  LeaveDialog,
  LeaveGuard,
  SummaryLayout,
  useDraft,
} from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { formatDay, formatTime, useRedirect } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';
import css from './pix-payment.module.css';

const PIX_CODE = 'PIX-DE-EXEMPLO-FIREFLY-NAO-PAGAR-0001';

/* Milissegundos até o fim da reserva; avisa quando acaba. */
function useTimeLeft(expires: number, running: boolean) {
  const [left, setLeft] = useState<number>(RULES.pixHold);
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const rest = Math.max(0, expires - Date.now());
      setLeft(rest);
      if (!rest) bookingActions.expireHold();
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [expires, running]);
  return left;
}

export function PixPaymentPage() {
  const router = useRouter();
  const { hold, service } = useDraft();
  const [ready] = useState(Boolean(hold));
  const [swapping, setSwapping] = useState(false);
  useRedirect(!ready, routes.home);
  const left = useTimeLeft(hold?.expires ?? 0, hold?.status === 'waiting');
  const paid = hold?.status === 'paid';
  useEffect(() => {
    if (!paid) return;
    const timer = setTimeout(() => {
      const id = bookingActions.confirmHold();
      if (id) router.replace(routes.meetingDone(id));
    }, 1600);
    return () => clearTimeout(timer);
  }, [paid, router]);
  if (!hold) return <StudentShell narrow>{null}</StudentShell>;

  const { kind, start, minutes, price } = hold.meeting;
  const chooseAgain = () => {
    bookingActions.releaseHold();
    bookingActions.choose(null);
    router.push(routes.pick(service));
  };
  const steps = <BookingSteps current="Pix" paid />;

  if (hold.status === 'expired')
    return (
      <StudentShell narrow>
        {steps}
        <ArtPanel art="hourglass">
          <PageTitle>O tempo para pagar acabou</PageTitle>
          <p>
            O horário de {formatDay(start).toLowerCase()}, às {formatTime(start)}, voltou para a
            agenda. Nada foi cobrado, e seus dados continuam preenchidos.
          </p>
          <Row>
            <Button variant="primary" onClick={bookingActions.retryHold}>
              Tentar o mesmo horário
            </Button>
            <Button onClick={chooseAgain}>Escolher outro horário</Button>
          </Row>
        </ArtPanel>
      </StudentShell>
    );
  if (paid)
    return (
      <StudentShell narrow>
        {steps}
        <Panel as="div" roomy>
          <CheckMark />
          <PageTitle>Pagamento recebido</PageTitle>
          <p>Confirmando o seu horário.</p>
        </Panel>
      </StudentShell>
    );

  const seconds = Math.ceil(left / 1000);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PIX_CODE);
      toast('Código copiado. Agora cole no aplicativo do seu banco.');
    } catch {
      toast('Não foi possível copiar. Use o QR code.');
    }
  };
  return (
    <StudentShell>
      {steps}
      <PageTitle>Pague com Pix para confirmar</PageTitle>
      <SummaryLayout>
        <div>
          <Countdown left={left / RULES.pixHold}>
            Seu horário está reservado por{' '}
            <strong>
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
            </strong>
          </Countdown>
          <Button variant="primary" wide onClick={copy}>
            Copiar código Pix
          </Button>
          <ol className={css.how}>
            <li>Abra o aplicativo do seu banco e entre em Pix.</li>
            <li>Escolha “Pix copia e cola” e cole o código, ou leia o QR code.</li>
            <li>Confirme o pagamento e volte aqui. A tela muda sozinha.</li>
          </ol>
          <SampleQr />
          {/* Só na demonstração: o aviso de pagamento virá do Mercado Pago (etapa 2). */}
          <TextButton onClick={bookingActions.payHold}>Simular pagamento (demonstração)</TextButton>
          <p className="sr-only" aria-live="polite">
            {seconds <= 60 && seconds > 0 ? 'Falta 1 minuto para pagar.' : ''}
          </p>
        </div>
        <BookingSummary kind={kind} start={start} minutes={minutes} price={price}>
          <TextButton onClick={() => setSwapping(true)}>Trocar horário</TextButton>
        </BookingSummary>
      </SummaryLayout>
      <LeaveDialog
        open={swapping}
        reason="swap"
        start={start}
        onStay={() => setSwapping(false)}
        onLeave={chooseAgain}
      />
      <LeaveGuard
        reason="pix"
        start={start}
        inside={[routes.pix]}
        onLeave={(path) => {
          bookingActions.releaseHold();
          // De volta aos dados, a escolha continua valendo.
          if (path !== routes.form) bookingActions.choose(null);
        }}
      />
    </StudentShell>
  );
}
