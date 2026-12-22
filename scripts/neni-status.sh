#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
fail=0
check_service() {
  local service="$1"
  shift
  if "$@" >/dev/null 2>&1; then
    printf 'OK       %s\n' "$service"
  else
    printf 'REVISAR  %s\n' "$service"
    fail=1
  fi
}
compose=(docker compose --env-file infra/dev/.env -f infra/dev/compose.yaml)
check_service "PostgreSQL 5433" "${compose[@]}" exec -T postgres sh -ec 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
check_service "Redis 6380" "${compose[@]}" exec -T redis sh -ec 'test "$(redis-cli ping)" = PONG'
check_service "Medusa 9000" curl -fsS --max-time 5 http://localhost:9000/health
check_service "Astro 4321" curl -fsS --max-time 5 http://localhost:4321/
exit "$fail"
