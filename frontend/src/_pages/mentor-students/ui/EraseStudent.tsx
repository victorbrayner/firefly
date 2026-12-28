'use client';

import { useRef, useState, useTransition, type FormEvent, type ReactNode } from 'react';
import { StudentEmailSchema, type FoundStudent } from 'contracts';
import { Button, Dialog, Muted, Note, Panel, TextField } from 'design-system';
import { formatDay, formatTime, plural } from '@/shared/lib';
import { eraseStudentAction, findStudentAction } from '../api/erase-actions';
import css from './mentor-students.module.css';

type Found = NonNullable<FoundStudent['student']> & { email: string };

/* Para quem pede por e-mail que os dados sumam: procura, mostra o que há e só então apaga. */
export function EraseStudent() {
  const [error, setError] = useState<string>();
  const [found, setFound] = useState<Found | null>(null);
  const [notice, setNotice] = useState<ReactNode>(null);
  const [working, startWorking] = useTransition();
  const field = useRef<HTMLInputElement>(null);

  const search = (event: FormEvent) => {
    event.preventDefault();
    if (working) return;
    setNotice(null);
    const email = StudentEmailSchema.safeParse(field.current?.value).data;
    setError(email ? undefined : 'Digite um e-mail completo, como nome@exemplo.com.');
    if (!email) return field.current?.focus();
    startWorking(async () => {
      // Sem internet, nem chega ao servidor.
      const result = await findStudentAction(email).catch(() => null);
      if (!result) return setError('Não deu para procurar agora. Tente de novo em instantes.');
      if (!result.student) return setError('Não há nenhum dado guardado com este e-mail.');
      setFound({ ...result.student, email });
    });
  };
  const erase = () => {
    if (!found || working) return;
    const { name, email } = found;
    startWorking(async () => {
      const result = await eraseStudentAction(email).catch(() => null);
      setFound(null);
      if (!result)
        return setNotice(
          <>
            <strong>Não deu para confirmar a exclusão.</strong> Procure de novo por este e-mail para
            ver se ainda há dados.
          </>
        );
      if (field.current) field.current.value = '';
      setNotice(
        <>
          <strong>Os dados de {name} foram apagados.</strong> Falta só o que está na sua caixa de
          e-mail: apague as mensagens dessa pessoa e os avisos do Firefly sobre ela. As cópias de
          segurança somem em até 30 dias.
          {result.emailed === false && (
            <>
              {' '}
              O encontro foi cancelado, mas o e-mail não saiu: escreva para{' '}
              <a href={`mailto:${email}`}>{email}</a> avisando.
            </>
          )}
          {!result.eventsRemoved &&
            ' Algum evento ainda está na sua Google Agenda. O Firefly tenta apagar de novo a cada 30 minutos.'}
        </>
      );
    });
  };

  return (
    <Panel className={css.erase} aria-labelledby="h-erase">
      <h2 id="h-erase">Apagar os dados de um aluno</h2>
      <Muted>
        Para quando alguém pedir. Confira se o pedido veio do mesmo e-mail usado no agendamento.
      </Muted>
      <form onSubmit={search} noValidate className={css.eraseForm}>
        <TextField
          ref={field}
          label="E-mail do aluno"
          type="email"
          inputMode="email"
          autoComplete="off"
          error={error}
        />
        <Button type="submit" aria-disabled={working}>
          {working && !found ? 'Procurando…' : 'Procurar'}
        </Button>
      </form>
      <div role="alert">{notice && <Note>{notice}</Note>}</div>
      <Dialog
        open={found !== null}
        onClose={() => setFound(null)}
        title={found ? `Apagar os dados de ${found.name}?` : ''}
        actions={
          <>
            <Button onClick={() => setFound(null)}>Manter dados</Button>
            <Button variant="danger" aria-disabled={working} onClick={erase}>
              {working ? 'Apagando…' : 'Apagar para sempre'}
            </Button>
          </>
        }
      >
        {found && (
          <>
            O nome, o e-mail e as respostas somem de{' '}
            {plural(found.meetings, 'encontro', 'encontros')}, e os eventos saem da sua Google
            Agenda. Para os relatórios, ficam só a data, a presença e como a pessoa chegou até aqui.
            {found.upcoming && (
              <>
                {' '}
                <strong>
                  O encontro marcado para {formatDay(Date.parse(found.upcoming)).toLowerCase()}, às{' '}
                  {formatTime(Date.parse(found.upcoming))}, será cancelado,
                </strong>{' '}
                e o aluno recebe um e-mail avisando.
              </>
            )}{' '}
            Não dá para desfazer.
          </>
        )}
      </Dialog>
    </Panel>
  );
}
