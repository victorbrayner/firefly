#!/usr/bin/env bash
# Publica o site e a API no Netlify, já montados (não gasta minutos de build).
# Roda em Linux; ver ADR 0014.
#
#   scripts/netlify-deploy.sh preview   # prévia em https://previa--<site>.netlify.app
#   scripts/netlify-deploy.sh prod
#
# Variáveis: NETLIFY_AUTH_TOKEN, NETLIFY_SITE_ID, SITE_URL (endereço publicado),
# DATABASE_URL (com pool, usada pela função), DATABASE_URL_DIRECT (migrations) e as
# do login: MENTOR_EMAIL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, ENCRYPTION_KEY.
# RESEND_API_KEY envia os e-mails.
set -euo pipefail
cd "$(dirname "$0")/.."

target="${1:-}"
case "$target" in
  preview) flags=(--alias previa) ;;
  prod) flags=(--prod) ;;
  *) echo "uso: $0 preview|prod" >&2; exit 1 ;;
esac
: "${NETLIFY_AUTH_TOKEN:?}" "${NETLIFY_SITE_ID:?}" "${SITE_URL:?}" "${DATABASE_URL:?}" "${DATABASE_URL_DIRECT:?}"
: "${MENTOR_EMAIL:?}" "${GOOGLE_CLIENT_ID:?}" "${GOOGLE_CLIENT_SECRET:?}" "${ENCRYPTION_KEY:?}" "${RESEND_API_KEY:?}"

# A chave só precisa ser igual nas duas funções da mesma publicação.
api_key="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"

# O Netlify reaproveita, com as variáveis antigas, a função cujo conteúdo não mudou.
# Esta marca entra no código da API (comentários são descartados) para ela subir
# sempre com a chave nova.
export DEPLOY_STAMP="$(date -u +%Y%m%dT%H%M%SZ)-$RANDOM"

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
# O build não recebe os endereços do banco nem os segredos do login.
env -u DATABASE_URL -u DATABASE_URL_DIRECT -u MENTOR_EMAIL -u GOOGLE_CLIENT_ID \
  -u GOOGLE_CLIENT_SECRET -u ENCRYPTION_KEY -u RESEND_API_KEY \
  netlify deploy --filter frontend "${flags[@]}" \
  --env "API_URL=${SITE_URL}/api" \
  --env "SITE_URL=${SITE_URL}" \
  --secret-env "API_KEY=${api_key}" \
  --secret-env "DATABASE_URL=${DATABASE_URL}" \
  --secret-env "MENTOR_EMAIL=${MENTOR_EMAIL}" \
  --secret-env "GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID}" \
  --secret-env "GOOGLE_CLIENT_SECRET=${GOOGLE_CLIENT_SECRET}" \
  --secret-env "RESEND_API_KEY=${RESEND_API_KEY}" \
  --secret-env "ENCRYPTION_KEY=${ENCRYPTION_KEY}" </dev/null

check() { # caminho, status esperado, opções do curl
  local status
  status="$(curl -s -o /dev/null -w '%{http_code}' --max-time 60 "${@:3}" "${SITE_URL}$1")"
  [ "$status" = "$2" ] || { echo "✗ $1 respondeu $status, esperado $2" >&2; exit 1; }
  echo "✓ $1 → $status"
}
check / 200
check "$(curl -s "$SITE_URL/" | grep -oE '/_next/static/[^"]+\.js' | sort -u | sed -n 1p)" 200
check /api/health 401
check /BUILD_ID 404
# A API monta de verdade (configuração completa) e a área do mentor está fechada.
check /api/health 200 -H "x-api-key: ${api_key}"
# As tarefas de horário rodam uma vez agora: a prévia não tem agendamento próprio.
check /api/tasks/run 204 -X POST -H "x-api-key: ${api_key}"
check /api/auth/session 401 -H "x-api-key: ${api_key}"
check /mentor/entrar 200
check /mentor 307
