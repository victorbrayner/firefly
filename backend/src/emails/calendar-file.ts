type CalendarEvent = {
  id: string;
  start: Date;
  end: Date;
  changedAt: Date;
  // Aumenta a cada mudança: o programa de agenda atualiza o evento que já tinha.
  revision: number;
  title: string;
  description: string;
  location: string;
};

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
const escape = (text: string) =>
  text.replace(/[\\;,]/g, (char) => `\\${char}`).replace(/\r?\n/g, '\\n');

/* O formato pede linhas de até 75 bytes; as maiores seguem na próxima, após um espaço. */
function fold(line: string): string {
  const parts: string[] = [];
  let current = '';
  for (const char of line) {
    if (Buffer.byteLength(current + char) > 74) {
      parts.push(current);
      current = '';
    }
    current += char;
  }
  return [...parts, current].join('\r\n ');
}

/* Arquivo .ics (RFC 5545), que Google Agenda, Outlook e o celular sabem abrir. */
export const calendarFile = (event: CalendarEvent): string =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Firefly//Agenda//PT-BR',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@firefly`,
    `SEQUENCE:${event.revision}`,
    `DTSTAMP:${stamp(event.changedAt)}`,
    `DTSTART:${stamp(event.start)}`,
    `DTEND:${stamp(event.end)}`,
    `SUMMARY:${escape(event.title)}`,
    `DESCRIPTION:${escape(event.description)}`,
    `LOCATION:${escape(event.location)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
