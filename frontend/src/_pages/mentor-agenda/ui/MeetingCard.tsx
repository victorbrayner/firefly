import type { AgendaMeeting } from 'contracts';
import { Button, Facts, Note, Panel, Row, type Fact } from 'design-system';
import { answerFacts } from '@/entities/schedule';
import { formatDay, formatTime } from '@/shared/lib';
import { timeAway } from '../model/agenda';
import css from './mentor-agenda.module.css';

type Props = { meeting: AgendaMeeting; onCancel: (meeting: AgendaMeeting) => void };

const factsOf = ({ email, answers }: AgendaMeeting): Fact[] => [
  { label: 'E-mail', value: <a href={`mailto:${email}`}>{email}</a> },
  ...answerFacts({ ...answers, firstTime: answers.firstTime ? 'Sim' : 'Não' }),
];

function Actions({ meeting, onCancel }: Props) {
  const { meetLink, name } = meeting;
  return (
    <Row>
      {meetLink && (
        <Button
          as="a"
          size="small"
          href={meetLink}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Entrar na sala com ${name}`}
        >
          Entrar na sala
        </Button>
      )}
      <Button
        size="small"
        variant="danger"
        aria-label={`Cancelar o encontro com ${name}`}
        onClick={() => onCancel(meeting)}
      >
        Cancelar
      </Button>
    </Row>
  );
}

/* O que não está certo no Google. O encontro daqui é o que vale para o aluno. */
function EventWarning({ meeting: { event, meetLink } }: { meeting: AgendaMeeting }) {
  if (!event && meetLink) return null;
  const moved = event?.problem === 'moved' ? Date.parse(event.start) : null;
  return (
    <div className={css.warning}>
      <Note>
        {!event ? (
          'O Google ainda não criou a sala deste encontro. O Firefly tenta de novo a cada 30 minutos e, quando conseguir, envia o link ao aluno.'
        ) : moved ? (
          <>
            <strong>O evento mudou de lugar na sua Google Agenda.</strong> Lá está em{' '}
            {formatDay(moved).toLowerCase()}, às {formatTime(moved)}, mas para o aluno continua
            valendo o horário daqui. Volte o evento para este horário ou cancele o encontro.
          </>
        ) : (
          <>
            <strong>O evento foi apagado da sua Google Agenda.</strong> O encontro continua marcado
            para o aluno. Se você não vai atender, cancele por aqui para avisar.
          </>
        )}
      </Note>
    </div>
  );
}

/* O próximo encontro já vem com as respostas abertas: é o que o mentor lê para se preparar. */
export function NextMeeting({ meeting, now, onCancel }: Props & { now: number }) {
  const [start, end] = [meeting.start, meeting.end].map((text) => Date.parse(text));
  return (
    <Panel tone="spotlight" className={css.upnext} aria-labelledby="h-next">
      <div className={css.upnextMain}>
        <h2 id="h-next">Próximo encontro</h2>
        <p className={css.upnextWhen}>
          <strong>
            {timeAway(start, now)}, às {formatTime(start)}
          </strong>
          <span>
            {formatDay(start)}, até {formatTime(end)}
          </span>
        </p>
        <strong className={css.upnextWho}>{meeting.name}</strong>
        <EventWarning meeting={meeting} />
        <Actions meeting={meeting} onCancel={onCancel} />
      </div>
      <dl className={css.upnextFacts}>
        {factsOf(meeting).map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

export function LaterMeeting({ meeting, onCancel }: Props) {
  return (
    <li className={css.item}>
      <div className={css.time}>
        <strong>{formatTime(Date.parse(meeting.start))}</strong>
        <small>até {formatTime(Date.parse(meeting.end))}</small>
      </div>
      <div className={css.who}>
        <strong>{meeting.name}</strong>
        <EventWarning meeting={meeting} />
        <details>
          <summary>Ver respostas</summary>
          <Facts items={factsOf(meeting)} />
        </details>
      </div>
      <Actions meeting={meeting} onCancel={onCancel} />
    </li>
  );
}
