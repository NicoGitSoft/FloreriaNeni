#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "→ git diff --check"
git diff --check
git diff --cached --check

echo "→ pruebas de tienda, taller y pagos simulados"
node --test scripts/neni-v3-smoke.test.mjs scripts/neni-webpay.test.mjs scripts/neni-hosting.test.mjs
pnpm neni:test:unit

echo "→ storefront typecheck"
pnpm --filter @neni/storefront exec tsc --noEmit

echo "→ storefront build"
pnpm --filter @neni/storefront build

echo "→ backend build"
pnpm --filter @dtc/backend build

echo "✅ Neni checks OK"
