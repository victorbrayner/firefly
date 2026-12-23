# Restaurar uma cópia de segurança

Todo dia o Firefly guarda uma cópia do banco no Google Drive do mentor, na pasta
`Firefly: cópias de segurança (firefly.brayner.dev)`. Ficam as dos últimos 30 dias. Cada
arquivo traz encontros, faixas de atendimento, bloqueios e meses liberados.

A restauração vai sempre para um **banco novo**. O atual não é alterado até o último passo,
e o próprio arquivo se recusa a entrar em um banco que já tem dados.

Se o estrago tem menos de 6 horas, tente antes o *Restore* do painel do Neon: é mais rápido e
não perde o que aconteceu desde a última cópia.

## Você vai precisar

- Do Docker aberto e deste repositório, em um terminal Bash (no Windows, o Git Bash).
- De acesso ao Google Drive, ao Neon e aos ambientes do GitHub.

## Passo a passo

1. **Baixe a cópia** do dia desejado, um arquivo como `firefly-2027-01-05.sql.gz`. Não
   descompacte. Ela tem dados de alunos: apague do computador quando terminar.
2. **Crie um banco vazio** no Neon, no mesmo projeto e na ramificação de produção: *Databases*
   → *New database*, por exemplo `firefly_restaurado`.
3. **Copie os dois endereços** do banco novo em *Connect*: um com *Connection pooling* ligado e
   outro com ele desligado.
4. **Carregue a cópia** usando o endereço **sem** pooling. O `read` evita que ele fique no
   histórico do terminal:

   ```bash
   read -rs DATABASE_URL && export DATABASE_URL   # cole o endereço e aperte Enter
   scripts/restore-backup.sh ~/Downloads/firefly-2027-01-05.sql.gz
   ```

   No fim aparece quantas linhas cada tabela recebeu. Se algo falhar no meio, nenhum dado
   entra: corrija e repita.
5. **Aponte o site para o banco novo.** No GitHub, em *Settings* → *Environments* →
   *production*, troque `DATABASE_URL` (com pooling) e `DATABASE_URL_DIRECT` (sem pooling). Depois,
   em *Actions*, abra a última execução do `ci` na `main` e rode de novo o job `deploy`.
6. **Entre de novo na área do mentor.** A cópia não guarda a autorização do Google, então o site
   pede o login e as permissões outra vez.
7. **Confira a Agenda.** Encontros marcados, mudados ou cancelados depois da cópia não estão no
   banco. Compare com a Google Agenda e com os e-mails, e refaça o que faltar.
8. **Repita as exclusões** que alunos pediram depois do dia da cópia: ela ainda tem os dados deles.
9. Quando tudo estiver certo, apague o banco antigo no Neon.

## Ensaiar no computador

```bash
docker compose up -d --wait db
docker compose exec db createdb -U postgres ensaio
export DATABASE_URL=postgresql://postgres:dev@host.docker.internal:5432/ensaio
scripts/restore-backup.sh ~/Downloads/firefly-2027-01-05.sql.gz
docker compose exec db dropdb -U postgres ensaio
```

O teste `backend/test/backups.e2e-spec.ts` refaz a restauração a cada mudança no código e
compara as tabelas com as originais.
