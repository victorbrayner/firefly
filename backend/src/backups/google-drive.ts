import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { GoogleAccess } from '../calendar/google-access';
import { ENV, type Env } from '../config/env';
import { BackupStore, type BackupContent } from './backup-store';

const FOLDER = 'application/vnd.google-apps.folder';
const FileSchema = z.object({ id: z.string(), name: z.string(), size: z.string().optional() });
const ListSchema = z.object({ files: z.array(FileSchema) });
const ErrorSchema = z.object({
  error: z.object({ errors: z.array(z.object({ reason: z.string() })) }),
});

/* A permissão `drive.file` só alcança arquivos criados pelo Firefly: as buscas nunca veem o resto. */
@Injectable()
export class GoogleDrive extends BackupStore {
  private readonly site: string;

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly access: GoogleAccess,
  ) {
    super();
    this.site = new URL(env.SITE_URL).hostname;
  }

  async save({ name, content }: BackupContent, oldest: string): Promise<void> {
    const folder = await this.folder();
    const saved = await this.upload({ name, parents: [folder] }, content);
    if (saved.size !== String(content.length)) throw new Error('Drive: a cópia chegou incompleta');
    const files = await this.list(`'${folder}' in parents`);
    // Uma tentativa interrompida pode ter deixado outra cópia do mesmo dia.
    const spare = files.filter(
      (file) => file.name < oldest || (file.name === name && file.id !== saved.id),
    );
    for (const { id } of spare) await this.remove(id);
  }

  /* A prévia e a produção usam o mesmo Drive: cada site só mexe na pasta dele. */
  private async folder(): Promise<string> {
    const [found] = await this.list(
      `mimeType = '${FOLDER}' and appProperties has { key='backupsOf' and value='${this.site}' }`,
    );
    if (found) return found.id;
    const response = await this.call('POST', '/drive/v3/files?fields=id,name', {
      type: 'application/json',
      body: JSON.stringify({
        name: `Firefly: cópias de segurança (${this.site})`,
        mimeType: FOLDER,
        appProperties: { backupsOf: this.site },
      }),
    });
    return FileSchema.parse(await response.json()).id;
  }

  private async list(q: string): Promise<z.infer<typeof FileSchema>[]> {
    const query = new URLSearchParams({
      q: `${q} and trashed = false`,
      orderBy: 'createdTime',
      pageSize: '1000',
      fields: 'files(id,name)',
    });
    const response = await this.call('GET', `/drive/v3/files?${query}`);
    return ListSchema.parse(await response.json()).files;
  }

  private async upload(about: object, content: Buffer) {
    const edge = 'firefly-backup';
    const body = Buffer.concat([
      Buffer.from(
        `--${edge}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(about)}\r\n` +
          `--${edge}\r\nContent-Type: application/gzip\r\n\r\n`,
      ),
      content,
      Buffer.from(`\r\n--${edge}--`),
    ]);
    const path = '/upload/drive/v3/files?uploadType=multipart&fields=id,name,size';
    const type = `multipart/related; boundary=${edge}`;
    const response = await this.call('POST', path, { type, body });
    return FileSchema.parse(await response.json());
  }

  /* Apaga de vez, sem passar pela lixeira. */
  private async remove(id: string): Promise<void> {
    await this.call('DELETE', `/drive/v3/files/${id}`);
  }

  private async call(
    method: string,
    path: string,
    sent?: { type: string; body: string | Buffer<ArrayBuffer> },
  ): Promise<Response> {
    const token = await this.access.token();
    const response = await fetch(`${this.env.GOOGLE_DRIVE_URL}${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, ...(sent && { 'content-type': sent.type }) },
      body: sent?.body,
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok || (method === 'DELETE' && response.status === 404)) return response;
    if (response.status === 401) this.access.forget();
    const body = ErrorSchema.safeParse(await response.json().catch(() => null));
    const reason = body.data?.error.errors[0]?.reason ?? 'sem detalhe';
    throw new Error(`Drive: ${response.status}, ${reason}`);
  }
}
