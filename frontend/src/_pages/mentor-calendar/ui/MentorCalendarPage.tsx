import { FieldError, Panel, Subtitle } from 'design-system';
import { BusyListSchema, type BusyList } from 'contracts';
import { mentorRequest } from '@/entities/mentor-session';
import { PageTitle } from '@/shared/ui';
import { calendarProblem } from '../api/problem';
import { describePeriod } from '../model/describePeriod';
import { TestEvent } from './TestEvent';
import css from './mentor-calendar.module.css';

export async function MentorCalendarPage() {
  const result = await mentorRequest('/calendar/busy', BusyListSchema).catch(calendarProblem);
  return (
    <>
      <PageTitle>Google Agenda</PageTitle>
      <Subtitle>Confira se o Firefly lê a sua agenda e cria encontros nela.</Subtitle>
      <div className={css.stack}>
        <Panel roomy>
          <h2>Ocupado nos próximos 7 dias</h2>
          {typeof result === 'string' ? (
            <FieldError role="alert">{result}</FieldError>
          ) : (
            <Busy list={result} />
          )}
        </Panel>
        <TestEvent />
      </div>
    </>
  );
}

function Busy({ list }: { list: BusyList }) {
  if (!list.length) return <p>Nenhum compromisso marcado como ocupado.</p>;
  return (
    <ul className={css.list}>
      {list.map(({ start, end }, index) => (
        <li key={index}>{describePeriod(Date.parse(start), Date.parse(end))}</li>
      ))}
    </ul>
  );
}
