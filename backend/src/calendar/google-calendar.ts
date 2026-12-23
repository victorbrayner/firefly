import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { ENV, type Env } from '../config/env';
import { Calendar, CalendarUnavailable, type NewEvent, type Period } from './calendar';
import { GoogleAccess } from './google-access';

const MomentSchema = z.object({ dateTime: z.string().optional(), date: z.string().optional() });
const EventSchema = z.object({
  id: z.string().optional(),
  status: z.string().optional(),
  transparency: z.string().optional(),
  start: MomentSchema.optional(),
  end: MomentSchema.optional(),
  attendees: z
    .array(z.object({ self: z.boolean().optional(), responseStatus: z.string().optional() }))
    .optional(),
  conferenceData: z
    .object({
      entryPoints: z
        .array(z.object({ entryPointType: z.string().optional(), uri: z.string().optional() }))
        .optional(),
    })
    .optional(),
});
const PageSchema = z.object({
  items: z.array(EventSchema).default([]),
  nextPageToken: z.string().optional(),
});
const ErrorSchema = z.object({
  error: z.object({ errors: z.array(z.object({ reason: z.string() })) }),
});
type GoogleEvent = z.infer<typeof EventSchema>;

// O Google só aceita letras até "v" e números no id.
const eventId = (id: string) => id.replaceAll('-', '');
const eventPath = (id: string) => `/${eventId(id)}`;
const period = ({ start, end }: Period) => ({
  start: { dateTime: start.toISOString() },
  end: { dateTime: end.toISOString() },
});
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

@Injectable()
export class GoogleCalendar extends Calendar {
  private readonly logger = new Logger(GoogleCalendar.name);

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly access: GoogleAccess,
  ) {
    super();
  }

  /* Basta o Google renovar o acesso. */
  async ping(): Promise<void> {
    await this.access.token();
  }

  async busy(when: Period): Promise<Period[]> {
    return (await this.list(when)).filter(isBusy).flatMap(toPeriod);
  }

  /* Uma busca encontra quase todos; só quem saiu do período é procurado um a um. */
  async locate(meetings: (Period & { id: string })[]): Promise<Map<string, Period | null>> {
    if (!meetings.length) return new Map();
    const events = await this.list({
      start: new Date(Math.min(...meetings.map(({ start }) => +start))),
      end: new Date(Math.max(...meetings.map(({ end }) => +end))),
    });
    const listed = new Map(events.map((event) => [event.id, event]));
    return new Map(
      await Promise.all(
        meetings.map(async ({ id }) => {
          const event = listed.get(eventId(id)) ?? (await this.find(id));
          const [period] = event && event.status !== 'cancelled' ? toPeriod(event) : [];
          return [id, period ?? null] as const;
        }),
      ),
    );
  }

  private async find(id: string): Promise<GoogleEvent | null> {
    const response = await this.call('GET', eventPath(id));
    return isGone(response) ? null : this.read(response, EventSchema);
  }

  private async list({ start, end }: Period): Promise<GoogleEvent[]> {
    const found: GoogleEvent[] = [];
    let pageToken: string | undefined;
    do {
      const query = new URLSearchParams({
        timeMin: start.toISOString(),
        timeMax: end.toISOString(),
        singleEvents: 'true',
        maxResults: '2500',
        fields:
          'items(id,status,transparency,start,end,attendees(self,responseStatus)),nextPageToken',
        ...(pageToken && { pageToken }),
      });
      const page = await this.read(await this.call('GET', `?${query}`), PageSchema);
      found.push(...page.items);
      pageToken = page.nextPageToken;
    } while (pageToken);
    return found;
  }

  async create({
    id,
    title,
    description,
    ...when
  }: NewEvent): Promise<{ meetLink: string | null }> {
    const response = await this.call('POST', '?conferenceDataVersion=1&sendUpdates=none', {
      id: eventId(id),
      summary: title,
      description,
      ...period(when),
      conferenceData: {
        createRequest: { requestId: id, conferenceSolutionKey: { type: 'hangoutsMeet' } },
      },
    });
    // 409: uma tentativa anterior já criou este evento.
    let event = response.status === 409 ? undefined : await this.read(response, EventSchema);
    // A sala costuma vir na resposta; quando não vem, fica pronta em instantes.
    for (let attempt = 0; attempt < 3 && !meetLink(event); attempt++) {
      if (event) await wait(700);
      event = await this.read(await this.call('GET', eventPath(id)), EventSchema);
    }
    return { meetLink: meetLink(event) };
  }

  async move(id: string, when: Period): Promise<boolean> {
    const path = `${eventPath(id)}?sendUpdates=none`;
    const response = await this.call('PATCH', path, period(when));
    if (isGone(response)) return false;
    // Um evento apagado ainda aceita mudanças, mas continua fora da agenda.
    return (await this.read(response, EventSchema)).status !== 'cancelled';
  }

  async remove(id: string): Promise<void> {
    const response = await this.call('DELETE', `${eventPath(id)}?sendUpdates=none`);
    if (!response.ok && !isGone(response)) await this.fail(response);
  }

  private async call(method: string, path: string, body?: object): Promise<Response> {
    const token = await this.access.token();
    const url = `${this.env.GOOGLE_CALENDAR_URL}/calendars/primary/events${path}`;
    try {
      return await fetch(url, {
        method,
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      return this.fail();
    }
  }

  private async read<T extends z.ZodType>(response: Response, schema: T): Promise<z.infer<T>> {
    if (!response.ok) return this.fail(response);
    const parsed = schema.safeParse(await response.json().catch(() => null));
    return parsed.success ? parsed.data : this.fail(response, 'resposta inesperada');
  }

  // Registra só o motivo curto: a resposta pode trazer dados da agenda.
  private async fail(response?: Response, detail?: string): Promise<never> {
    if (response?.status === 401) this.access.forget();
    const body = detail ? null : ErrorSchema.safeParse(await response?.json().catch(() => null));
    const reason = detail ?? body?.data?.error.errors[0]?.reason ?? 'sem detalhe';
    this.logger.warn(`Google Agenda: ${response?.status ?? 'sem resposta'}, ${reason}`);
    throw new CalendarUnavailable('failed');
  }
}

const isGone = ({ status }: Response) => status === 404 || status === 410;

const isBusy = ({ status, transparency, attendees }: GoogleEvent) =>
  status !== 'cancelled' &&
  transparency !== 'transparent' &&
  !attendees?.some(({ self, responseStatus }) => self && responseStatus === 'declined');

// Dia inteiro vem só com a data, contada no horário de Brasília.
const toDate = (moment?: z.infer<typeof MomentSchema>) =>
  new Date(moment?.dateTime ?? `${moment?.date}T00:00:00-03:00`);

function toPeriod({ start, end }: GoogleEvent): Period[] {
  const found = { start: toDate(start), end: toDate(end) };
  return isNaN(+found.start) || isNaN(+found.end) ? [] : [found];
}

const meetLink = (event?: GoogleEvent) =>
  event?.conferenceData?.entryPoints?.find(({ entryPointType }) => entryPointType === 'video')
    ?.uri ?? null;
