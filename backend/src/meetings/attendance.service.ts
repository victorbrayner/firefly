import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  UNDO_ATTENDANCE_DAYS,
  type Attendance,
  type AttendanceList,
  type MarkResult,
  type PausedStudent,
} from 'contracts';
import { PrismaService } from '../prisma/prisma.service';
import { isPaused, pastSessionFields } from './free-rules';

const DAY = 86_400_000;

/* Presença, faltas e pausa, sempre decididas pelo mentor. */
@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<AttendanceList> {
    const now = Date.now();
    const recently = new Date(now - UNDO_ATTENDANCE_DAYS * DAY);
    const [rows, paused] = await Promise.all([
      this.prisma.meeting.findMany({
        where: {
          canceledAt: null,
          erasedAt: null,
          end: { lte: new Date(now) },
          OR: [{ attendance: null }, { attendanceAt: { gte: recently } }],
        },
        orderBy: { start: 'desc' },
      }),
      this.paused(),
    ]);
    return {
      meetings: rows.map(({ id, start, end, name, email, attendance }) => ({
        id,
        start: start.toISOString(),
        end: end.toISOString(),
        name,
        email,
        attendance,
      })),
      paused,
    };
  }

  async mark(id: string, attendance: Attendance | null): Promise<MarkResult> {
    // Marcar de novo começa do zero: uma falta liberada e desfeita volta a contar.
    const { count } = await this.prisma.meeting.updateMany({
      where: { id, canceledAt: null, erasedAt: null, end: { lte: new Date() } },
      data: { attendance, attendanceAt: attendance && new Date(), forgivenAt: null },
    });
    const row = await this.prisma.meeting.findFirst({
      where: { id, erasedAt: null },
      select: { email: true },
    });
    if (!row) throw new NotFoundException();
    // Cancelado, ou ainda não terminou.
    if (!count) throw new ConflictException();
    const history = await this.prisma.meeting.findMany({
      where: { email: row.email, canceledAt: null },
      select: pastSessionFields,
    });
    return { paused: isPaused(history) };
  }

  /* As faltas continuam no histórico, mas deixam de contar para a pausa. */
  async release(email: string): Promise<void> {
    await this.prisma.meeting.updateMany({
      where: { email, attendance: 'noshow', forgivenAt: null },
      data: { forgivenAt: new Date() },
    });
  }

  private async paused(): Promise<PausedStudent[]> {
    const rows = await this.prisma.meeting.findMany({
      where: { attendance: 'noshow', forgivenAt: null, canceledAt: null, erasedAt: null },
      select: { ...pastSessionFields, email: true, name: true },
      orderBy: { start: 'asc' },
    });
    const byEmail = new Map<string, typeof rows>();
    for (const row of rows) byEmail.set(row.email, [...(byEmail.get(row.email) ?? []), row]);
    return [...byEmail]
      .filter(([, missed]) => isPaused(missed))
      .map(([email, missed]) => ({
        email,
        // O nome mais recente que a pessoa usou.
        name: missed[missed.length - 1].name,
        missed: missed.map(({ start }) => start.toISOString()),
      }));
  }
}
