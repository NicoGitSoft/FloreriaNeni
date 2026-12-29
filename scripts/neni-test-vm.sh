#!/usr/bin/env bash
# Validación local o en ARM antes de publicar DNS. No arranca túnel ni envía mensajes.
set -euo pipefail
cd "$(dirname "$0")/.."
test -f apps/storefront/dist/index.html || { echo 'Primero compila la tienda dinámica.' >&2; exit 1; }
export POSTGRES_PASSWORD=solo-prueba REDIS_PASSWORD=solo-prueba JWT_SECRET=solo-prueba COOKIE_SECRET=solo-prueba
base=(docker compose -p neni-validacion --env-file infra/prod/.env.example -f infra/prod/compose.prod.yaml)
"${base[@]}" config --quiet
"${base[@]}" -f infra/prod/compose.telegram.yaml --profile tienda --profile tunnel config --quiet
probe=$(docker create --network none -e API_DOMAIN=api.example.invalid -e ADMIN_DOMAIN=panel.example.invalid \
  caddy:2-alpine sh -ec '
    caddy validate --config /tmp/Caddyfile --adapter caddyfile
    caddy validate --config /tmp/store --adapter caddyfile
    caddy run --config /tmp/store --adapter caddyfile >/dev/null 2>&1 &
    sleep 1
    wget -Y off -qO /tmp/home http://127.0.0.1:8082/
    grep -iq "neni" /tmp/home
    wget -Y off -qO /dev/null http://127.0.0.1:8082/checkout/
    if wget -Y off -qO /dev/null http://127.0.0.1:8082/admin/neni/indicadores; then exit 2; fi
    echo "Caddy OK · portada y entrega disponibles · sin acceso al panel por tienda"
  ')
trap 'docker rm -f "$probe" >/dev/null' EXIT
docker cp infra/prod/Caddyfile "$probe:/tmp/Caddyfile"
docker cp infra/prod/Caddyfile.tienda "$probe:/tmp/store"
docker cp apps/storefront/dist/. "$probe:/srv/"
docker start -a "$probe"
test "$(docker inspect --format '{{.State.ExitCode}}' "$probe")" = 0
