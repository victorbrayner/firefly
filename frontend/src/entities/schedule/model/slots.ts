import { calendar } from '@/shared/lib';
import { isBlocked, type Block } from './blocks';
import type { Kind, Meeting, Service } from './meeting';
import { RULES } from './rules';
import { windowsFor, type Week } from './week';

const { addDays, dateParts, MINUTE, startOfDay } = calendar;

export type Slot = { start: number; day: number; kind: Kind };
export type SlotQuery = {
  service: Service;
  minutes: number;
  kind?: Kind;
  // Encontro que está mudando de horário: o lugar dele conta como livre.
  ignoreId?: number;
  // Horários grátis só a partir desta data.
  freeFrom?: number;
};
type Agenda = { now: number; week: Week; blocks: Block[]; meetings: Meeting[] };

export function findSlots(agenda: Agenda, query: SlotQuery): Slot[] {
  const { now, week, blocks, meetings } = agenda;
  const { service, minutes, kind, ignoreId, freeFrom = 0 } = query;
  const busy = meetings.filter(({ status, id }) => status === 'confirmed' && id !== ignoreId);
  const slots: Slot[] = [];
  for (let i = 0; i <= 31; i++) {
    const day = addDays(startOfDay(now), i);
    if (isBlocked(blocks, day)) continue;
    for (const open of windowsFor(week[dateParts(day).weekday] ?? [], service)) {
      if (kind && open.kind !== kind) continue;
      for (let at = open.start; at + minutes <= open.end; at += 30) {
        const start = day + at * MINUTE;
        const end = start + minutes * MINUTE;
        if (start < now + RULES.minAdvance || start > now + RULES.maxAdvance) continue;
        if (open.kind === 'free' && start < freeFrom) continue;
        if (busy.some((m) => start < m.start + m.minutes * MINUTE && m.start < end)) continue;
        slots.push({ start, day, kind: open.kind });
      }
    }
  }
  return slots;
}
