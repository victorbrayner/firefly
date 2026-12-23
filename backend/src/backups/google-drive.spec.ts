import type { GoogleAccess } from '../calendar/google-access';
import type { Env } from '../config/env';
import { GoogleDrive } from './google-drive';

const access = { token: jest.fn(async () => 'access'), forget: jest.fn() };
const drive = new GoogleDrive(
  { GOOGLE_DRIVE_URL: 'https://drive.test', SITE_URL: 'https://firefly.test' } as Env,
  access as unknown as GoogleAccess,
);
const fetchMock = jest.spyOn(global, 'fetch');
const answer = (body: object | null, status = 200) =>
  fetchMock.mockResolvedValueOnce(
    body ? Response.json(body, { status }) : new Response(null, { status }),
  );
const calls = () =>
  fetchMock.mock.calls.map(([url, init]) => {
    const { pathname, searchParams } = new URL(String(url));
    return { call: `${init?.method} ${pathname}`, q: searchParams.get('q'), body: init?.body };
  });

const content = Buffer.from([0, 13, 10, 255]);
const today = { name: 'firefly-2027-01-30.sql.gz', content };
const save = () => drive.save(today, 'firefly-2027-01-01.sql.gz');
const uploaded = { id: 'new', name: today.name, size: '4' };

beforeEach(() => {
  fetchMock.mockReset();
  access.forget.mockClear();
});

it('creates a folder of its own and puts the exact bytes in it', async () => {
  answer({ files: [] });
  answer({ id: 'folder', name: 'Firefly' });
  answer(uploaded);
  answer({ files: [uploaded] });
  await save();
  const [find, create, upload, list] = calls();
  expect(find.q).toContain("value='firefly.test'");
  expect(JSON.parse(String(create.body))).toMatchObject({
    name: 'Firefly: cópias de segurança (firefly.test)',
    appProperties: { backupsOf: 'firefly.test' },
  });
  expect(upload.call).toBe('POST /upload/drive/v3/files');
  const body = upload.body as Buffer;
  expect(body.includes('"parents":["folder"]')).toBe(true);
  expect(body.includes(Buffer.concat([Buffer.from('\r\n\r\n'), content]))).toBe(true);
  expect(list.q).toBe("'folder' in parents and trashed = false");
});

it('deletes only the expired copies and another one of the same day', async () => {
  answer({ files: [{ id: 'folder', name: 'Firefly' }] });
  answer(uploaded);
  answer({
    files: [
      { id: 'expired', name: 'firefly-2026-12-31.sql.gz' },
      { id: 'oldest', name: 'firefly-2027-01-01.sql.gz' },
      { id: 'again', name: today.name },
      uploaded,
    ],
  });
  answer(null, 204);
  answer({}, 404);
  await save();
  expect(calls().flatMap(({ call }) => (call.startsWith('DELETE') ? [call] : []))).toEqual([
    'DELETE /drive/v3/files/expired',
    'DELETE /drive/v3/files/again',
  ]);
});

it('deletes nothing when the copy did not arrive whole', async () => {
  answer({ files: [{ id: 'folder', name: 'Firefly' }] });
  answer({ ...uploaded, size: '3' });
  await expect(save()).rejects.toThrow('incompleta');
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('tells why Google refused and drops a refused access', async () => {
  answer({ error: { errors: [{ reason: 'storageQuotaExceeded' }] } }, 403);
  await expect(save()).rejects.toThrow('Drive: 403, storageQuotaExceeded');
  expect(access.forget).not.toHaveBeenCalled();
  answer({}, 401);
  await expect(save()).rejects.toThrow('Drive: 401');
  expect(access.forget).toHaveBeenCalled();
});
