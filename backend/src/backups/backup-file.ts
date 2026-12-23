import { gzipSync } from 'node:zlib';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// Tudo é copiado, inclusive tabelas futuras, menos o que é segredo ou só vale por instantes.
const LEFT_OUT = [
  '_prisma_migrations',
  'backups',
  'booking_attempts',
  'google_accounts',
  'mentor_sessions',
];

const literal = (text: string) => `'${text.replaceAll("'", "''")}'`;

/* A cópia é um arquivo SQL compactado, que o psql carrega em um banco vazio com as migrations
   aplicadas. O passo a passo está em docs/restauracao.md. */
@Injectable()
export class BackupFile {
  constructor(private readonly prisma: PrismaService) {}

  async create(day: string): Promise<Buffer> {
    return gzipSync(await this.sql(day));
  }

  private sql(day: string): Promise<string> {
    return this.prisma.$transaction(
      async (db) => {
        const tables = await db.$queryRaw<{ name: string; columns: string }[]>`
          SELECT quote_ident(c.table_name) AS name,
                 string_agg(quote_ident(c.column_name), ', ' ORDER BY c.ordinal_position) AS columns
          FROM information_schema.columns c
          JOIN information_schema.tables t USING (table_schema, table_name)
          WHERE c.table_schema = current_schema() AND t.table_type = 'BASE TABLE'
            AND NOT c.table_name = ANY(${LEFT_OUT})
          GROUP BY c.table_name ORDER BY c.table_name`;
        const [{ migration }] = await db.$queryRaw<{ migration: string }[]>`
          SELECT max(migration_name) AS migration FROM _prisma_migrations`;
        const inserts: string[] = [];
        for (const { name, columns } of tables) {
          // Os nomes já saem do banco entre aspas quando precisam.
          const [{ rows }] = await db.$queryRawUnsafe<{ rows: string | null }[]>(
            `SELECT json_agg(t)::text AS rows FROM ${name} t`,
          );
          if (!rows) continue;
          inserts.push(
            `INSERT INTO ${name} (${columns})\n` +
              `SELECT ${columns} FROM json_populate_recordset(NULL::${name}, ${literal(rows)});`,
          );
        }
        const filled = tables.map(({ name }) => `EXISTS (SELECT 1 FROM ${name})`).join(' OR ');
        const counts = tables.map(
          ({ name }) => `SELECT ${literal(name)} AS tabela, count(*) AS linhas FROM ${name}`,
        );
        return [
          `-- Cópia de segurança do Firefly de ${day}, com o banco em ${migration}.`,
          '-- Como restaurar: docs/restauracao.md, no repositório.',
          "SET client_encoding = 'UTF8';",
          'SET standard_conforming_strings = on;',
          'BEGIN;',
          `DO $$ BEGIN IF ${filled} THEN`,
          "  RAISE EXCEPTION 'O banco de destino já tem dados. Restaure em um banco vazio.';",
          'END IF; END $$;',
          ...inserts,
          'COMMIT;',
          `${counts.join('\nUNION ALL ')};\n`,
        ].join('\n');
      },
      // Todas as tabelas no mesmo instante.
      { isolationLevel: 'RepeatableRead', timeout: 10_000 },
    );
  }
}
