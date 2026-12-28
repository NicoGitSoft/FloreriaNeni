#!/usr/bin/env bash
# Only on the recovery machine, with a trusted encrypted backup. No existing DB is targeted.
set -euo pipefail
umask 077
archive="${1:?Indica respaldo .tar.age}"
identity="${2:?Indica identidad age privada}"
tmp=$(mktemp -d)
pg=''
cleanup() {
  if [[ -n "$pg" ]]; then docker stop "$pg" >/dev/null || true; fi
  rm -rf -- "$tmp"
}
trap cleanup EXIT
age -d -i "$identity" "$archive" | tar -C "$tmp" -xf - db.dump media.tar image-id SHA256SUMS
(cd "$tmp" && sha256sum -c SHA256SUMS)
mkdir "$tmp/media"
tar --no-same-owner -xf "$tmp/media.tar" -C "$tmp/media"
echo "Archivos de fotos recuperados: $(find "$tmp/media" -type f | wc -l)"
pg=$(docker run --rm -d --network none -e POSTGRES_PASSWORD="$(openssl rand -hex 24)" postgres:15-alpine)
for i in {1..60}; do
  if docker exec "$pg" pg_isready -h 127.0.0.1 -U postgres >/dev/null; then break; fi
  sleep 1
done
docker exec -i "$pg" pg_restore -U postgres --no-owner --no-acl --exit-on-error -d postgres < "$tmp/db.dump"
docker exec "$pg" psql -U postgres -v ON_ERROR_STOP=1 \
  -c 'SELECT (SELECT count(*) FROM product) AS productos,
             (SELECT count(*) FROM "order") AS pedidos,
             (SELECT count(*) FROM customer) AS clientes,
             (SELECT count(*) FROM auth_identity) AS identidades,
             (SELECT count(*) FROM cart) AS carritos,
             (SELECT count(*) FROM "user") AS operadores;'
