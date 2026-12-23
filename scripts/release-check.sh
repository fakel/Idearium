#!/usr/bin/env bash
# Checklist de dependencias pre-release/tag de Idearium.
# Uso: bash scripts/release-check.sh
# Falla si hay vulnerabilidades, tests rojos o build roto. `npm outdated` solo informa.
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0

echo "== npm outdated (informativo) =="
npm outdated || true

echo "== npm audit =="
npm audit || fail=1

if command -v uv >/dev/null 2>&1; then
  echo "== pip-audit (stt/, entorno lockeado) =="
  tmp="$(mktemp)"
  if (cd stt && uv export --frozen --no-hashes --format requirements-txt -o "$tmp") && uvx pip-audit -r "$tmp"; then
    : # ok
  else
    fail=1
  fi
  rm -f "$tmp"
else
  echo "WARN: uv no encontrado, se omite pip-audit de stt/"
fi

echo "== test + build =="
npm test || fail=1
npm run build || fail=1

if [ "$fail" -ne 0 ]; then
  echo "RELEASE CHECK: FAIL"
  exit 1
fi
echo "RELEASE CHECK: OK"
