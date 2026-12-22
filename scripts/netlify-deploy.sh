#!/usr/bin/env bash
# Publica o site e a API no Netlify, já montados (não gasta minutos de build).
# Roda em Linux; ver ADR 0014.
#
#   scripts/netlify-deploy.sh preview   # prévia em https://previa--<site>.netlify.app
#   scripts/netlify-deploy.sh prod
#
# Variáveis: NETLIFY_AUTH_TOKEN, NETLIFY_SITE_ID, SITE_URL (endereço publicado),
# DATABASE_URL (com pool, usada pela função) e DATABASE_URL_DIRECT (migrations).
set -euo pipefail
cd "$(dirname "$0")/.."

target="${1:-}"
case "$target" in
  preview) flags=(--alias previa) ;;
  prod) flags=(--prod) ;;
  *) echo "uso: $0 preview|prod" >&2; exit 1 ;;
esac
: "${NETLIFY_AUTH_TOKEN:?}" "${NETLIFY_SITE_ID:?}" "${SITE_URL:?}" "${DATABASE_URL:?}" "${DATABASE_URL_DIRECT:?}"

# A chave só precisa ser igual nas duas funções da mesma publicação.
api_key="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"

# Os registros do GitHub Actions são públicos: esconde o que não é um secret dele.
if [ "${GITHUB_ACTIONS:-}" = true ]; then
  echo "::add-mask::$api_key"
  for url in "$DATABASE_URL" "$DATABASE_URL_DIRECT"; do
    node -e 'const u = new URL(process.argv[1]); console.log(`::add-mask::${u.hostname}\n::add-mask::${decodeURIComponent(u.password)}`)' "$url"
  done
fi

# O banco muda antes de o código novo entrar no ar (ADR 0010).
DATABASE_URL="$DATABASE_URL_DIRECT" pnpm db:deploy

# Monta e publica no mesmo comando: com `netlify build` separado, o adaptador do
# Next.js desfaz a pasta pública e os arquivos internos do build vão ao ar.
# O build não recebe os endereços do banco.
env -u DATABASE_URL -u DATABASE_URL_DIRECT \
  netlify deploy --filter frontend "${flags[@]}" \
  --env "API_URL=${SITE_URL}/api" \
  --env "HIDE_EXAMPLE=true" \
  --secret-env "API_KEY=${api_key}" \
  --secret-env "DATABASE_URL=${DATABASE_URL}" </dev/null

check() { # caminho, status esperado
  local status
  status="$(curl -s -o /dev/null -w '%{http_code}' --max-time 60 "${SITE_URL}$1")"
  [ "$status" = "$2" ] || { echo "✗ $1 respondeu $status, esperado $2" >&2; exit 1; }
  echo "✓ $1 → $status"
}
check / 200
check "$(curl -s "$SITE_URL/" | grep -oE '/_next/static/[^"]+\.js' | sort -u | sed -n 1p)" 200
check /api/health 401
check /BUILD_ID 404
check /notas 404
