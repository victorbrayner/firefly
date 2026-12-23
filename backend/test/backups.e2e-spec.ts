import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import type { INestApplication } from '@nestjs/common';
import { BackupStatusSchema } from 'contracts';
import { Client } from 'pg';
import * as request from 'supertest';
import { BackupFile } from '../src/backups/backup-file';
import { BackupStore } from '../src/backups/backup-store';
import { addDays, dayInBrasilia } from '../src/common/brasilia';
import { ENV, type Env } from '../src/config/env';
import { Mailer } from '../src/emails/mailer';
import { RemindersService } from '../src/meetings/reminders.service';
import { RetriesService } from '../src/meetings/retries.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { asMentor, createMentorApp } from './mentor-app';

describe('Daily backup (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const email = 'api-test@example.com';
  const save = jest.fn();
  const send = jest.fn();
  // Meio-dia de Brasília: o dia não vira no meio do teste, e já é hora de avisar.
  const noon = new Date('2027-03-10T15:00:00.000Z');
  const today = dayInBrasilia(noon);
  const name = (day: string) => `firefly-${day}.sql.gz`;

  const run = () => request(app.getHttpServer()).post('/tasks/run').expect(204);
  const status = async () => {
    const { body } = await request(app.getHttpServer())
      .get('/backups/status')
      .set(asMentor)
      .expect(200);
    return BackupStatusSchema.parse(body);
  };
  const at = (instant: Date) => jest.setSystemTime(instant);
  const allow = (canBackup = true) =>
    prisma.googleAccount.upsert({
      where: { email },
      create: { email, refreshToken: 'x', canBackup },
      update: { canBackup },
    });
  const clean = async () => {
    await prisma.backup.deleteMany();
    await prisma.googleAccount.deleteMany({ where: { email } });
  };

  beforeAll(async () => {
    const quiet = { run: jest.fn() };
    app = await createMentorApp((builder) =>
      builder
        .overrideProvider(BackupStore)
        .useValue({ save })
        .overrideProvider(Mailer)
        .useValue({ send })
        .overrideProvider(RetriesService)
        .useValue(quiet)
        .overrideProvider(RemindersService)
        .useValue(quiet),
    );
    prisma = app.get(PrismaService);
  });
  beforeEach(async () => {
    // Só o relógio é de mentira: o banco e a rede precisam do resto.
    jest.useFakeTimers({
      now: noon,
      doNotFake: [
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'setImmediate',
        'clearImmediate',
        'nextTick',
        'queueMicrotask',
        'performance',
        'hrtime',
      ],
    });
    save.mockReset();
    send.mockReset();
    await clean();
    await allow();
  });
  afterEach(() => jest.useRealTimers());
  afterAll(async () => {
    await clean();
    await app.close();
  });

  it('keeps one copy a day and lets those older than 30 days go', async () => {
    await run();
    await run();
    expect(save).toHaveBeenCalledTimes(1);
    const [{ name: saved, content }, oldest] = save.mock.calls[0];
    // Contando a de hoje, ficam 30.
    expect([saved, oldest]).toEqual([name(today), name(addDays(today, -29))]);
    expect(gunzipSync(content).toString()).toContain('BEGIN;');
    expect(await status()).toEqual({ status: 'ok', lastDay: today });
    at(new Date(+noon + 86_400_000));
    await run();
    expect(save).toHaveBeenCalledTimes(2);
    expect(send).not.toHaveBeenCalled();
  });

  it('tries again after a failure and warns the mentor once', async () => {
    save.mockRejectedValueOnce(new Error('Drive: 500')).mockRejectedValueOnce(new Error('again'));
    await run();
    await run();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toMatchObject({ to: email });
    await run();
    await run();
    expect(save).toHaveBeenCalledTimes(3);
    expect((await status()).status).toBe('ok');
  });

  it('gives the night to a passing failure before warning', async () => {
    save.mockRejectedValue(new Error('Drive: 500'));
    at(new Date('2027-03-10T08:30:00.000Z'));
    await run();
    expect(send).not.toHaveBeenCalled();
    at(new Date('2027-03-10T09:00:00.000Z'));
    await run();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('warns again when the warning did not go out', async () => {
    save.mockRejectedValue(new Error('Drive: 500'));
    send.mockRejectedValueOnce(new Error('Resend: 500'));
    await run();
    await run();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('asks for the missing permission instead of trying', async () => {
    await allow(false);
    await run();
    expect(save).not.toHaveBeenCalled();
    expect(send.mock.calls[0][0].text).toContain('Permitir no Google');
    expect(await status()).toEqual({ status: 'notAllowed', lastDay: null });
    await prisma.googleAccount.deleteMany({ where: { email } });
    expect((await status()).status).toBe('disconnected');
  });

  it('tells when the last copy is from before yesterday', async () => {
    await run();
    at(new Date(+noon + 86_400_000));
    expect((await status()).status).toBe('ok');
    at(new Date(+noon + 2 * 86_400_000));
    expect(await status()).toEqual({ status: 'late', lastDay: today });
  });

  it('shows the status only to the mentor', async () => {
    await request(app.getHttpServer()).get('/backups/status').expect(401);
  });

  describe('restoring', () => {
    const database = 'firefly_restore_test';
    const id = '7f1b2c3d-0000-4000-8000-0123456789ab';
    const connect = async (change: (url: URL) => void = () => {}) => {
      const url = new URL(app.get<Env>(ENV).DATABASE_URL);
      url.search = '';
      change(url);
      const client = new Client({ connectionString: url.href });
      await client.connect();
      return client;
    };
    const drop = async () => {
      const server = await connect();
      await server.query(`DROP DATABASE IF EXISTS ${database}`);
      return server;
    };
    const remove = () => prisma.meeting.deleteMany({ where: { id } });

    afterEach(async () => {
      await remove();
      await (await drop()).end();
    });

    it('brings everything back into a new database, without any secret', async () => {
      await remove();
      const start = new Date('2094-01-05T22:00:00.123Z');
      // Aspas, barras e acentos são o que costuma quebrar um arquivo SQL.
      const answers = { note: `D'Ávila \\ "aspas"\n:x $$ '); DROP TABLE meetings; --` };
      await prisma.meeting.create({
        data: {
          id,
          start,
          end: new Date(+start + 1_800_000),
          name: "Ana D'Ávila",
          email: 'ana@example.com',
          answers,
          attendance: 'attended',
        },
      });
      const sql = gunzipSync(await app.get(BackupFile).create(today)).toString();
      for (const secret of ['google_accounts', 'mentor_sessions', 'booking_attempts'])
        expect(sql).not.toContain(secret);

      const server = await drop();
      await server.query(`CREATE DATABASE ${database}`);
      await server.end();
      const copy = await connect((url) => (url.pathname = `/${database}`));
      const original = await connect();
      try {
        const folder = join(__dirname, '../prisma/migrations');
        for (const entry of readdirSync(folder, { withFileTypes: true }))
          if (entry.isDirectory())
            await copy.query(readFileSync(join(folder, entry.name, 'migration.sql'), 'utf8'));
        await copy.query(sql);
        for (const table of ['meetings', 'availability_days', 'blocked_days', 'released_months']) {
          const rows = `SELECT to_jsonb(t) AS row FROM ${table} t ORDER BY 1`;
          expect((await copy.query(rows)).rows).toEqual((await original.query(rows)).rows);
        }
        const restored = await copy.query('SELECT answers FROM meetings WHERE id = $1', [id]);
        expect(restored.rows).toEqual([{ answers }]);
        // Por engano no banco errado, nada é misturado.
        await expect(copy.query(sql)).rejects.toThrow('já tem dados');
      } finally {
        await copy.end();
        await original.end();
      }
    });
  });
});
