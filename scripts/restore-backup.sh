#!/usr/bin/env bash
# Carrega uma cópia de segurança em um banco NOVO e vazio. Só precisa do Docker.
# Passo a passo completo em docs/restauracao.md.
#
#   read -rs DATABASE_URL && export DATABASE_URL   # cole o endereço e aperte Enter
#   scripts/restore-backup.sh firefly-2027-01-05.sql.gz
set -euo pipefail

file="${1:?uso: $0 firefly-AAAA-MM-DD.sql.gz}"
: "${DATABASE_URL:?defina o endereço do banco novo em DATABASE_URL}"
file="$(cd "$(dirname "$file")" && pwd)/$(basename "$file")"
gzip -t "$file"
cd "$(dirname "$0")/.."

echo '1/2 Criando as tabelas…'
docker compose build --quiet migrate
docker compose run --rm --no-deps -e DATABASE_URL migrate

# O psql não conhece o parâmetro `schema`, que é do Prisma.
DATABASE_URL="$(printf '%s' "$DATABASE_URL" | sed -E 's/([?&])schema=[^&]*&?/\1/; s/[?&]$//')"
export DATABASE_URL
echo '2/2 Carregando os dados…'
gzip -dc "$file" | docker run --rm -i -e DATABASE_URL postgres:17-alpine \
  sh -c 'psql "$DATABASE_URL" --quiet --set ON_ERROR_STOP=1'
echo '✓ Cópia restaurada. Confira as linhas de cada tabela acima.'
