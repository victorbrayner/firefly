#!/usr/bin/env bash
# Protege a branch main: exige o check "test" (ci.yml) verde e 1 aprovação.
# Requer gh autenticado com permissão de admin no repositório.
# Em repositórios privados, exige plano GitHub Pro/Team (no Free só funciona em públicos).
set -euo pipefail

REPO="${1:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
BRANCH="${BRANCH:-main}"

echo "→ Protegendo $REPO@$BRANCH..."
gh api -X PUT "repos/$REPO/branches/$BRANCH/protection" --input - <<'JSON'
{
  "required_status_checks": { "strict": true, "contexts": ["test"] },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "required_approving_review_count": 1,
    "require_code_owner_reviews": true,
    "dismiss_stale_reviews": true
  },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON

echo "→ Criando labels do fluxo..."
gh label create ready-for-agent --repo "$REPO" --color 0E8A16 --description "Issue pronta para o agente gerar o spec" --force
gh label create agent-failed --repo "$REPO" --color B60205 --description "Execução de agente falhou" --force

echo "Pronto: merge na $BRANCH exige CI verde e aprovação."
