#!/usr/bin/env bash
# Run on the Docker host. Only the public age recipient belongs here.
set -euo pipefail
umask 077
dir="${1:?Indica directorio de copias}"
recipient="${2:?Indica archivo de destinatarios age}"
project="${NENI_PROJECT:-prod}"
[[ -r "$recipient" ]] || exit 1
mkdir -p "$dir"
tmp=$(mktemp -d "$dir/.neni.XXXXXXXX")
trap 'rm -rf -- "$tmp"' EXIT
container() {
  local -a matches
  mapfile -t matches < <(docker ps -q --filter "label=com.docker.compose.project=$project" --filter "label=com.docker.compose.service=$1")
  if (( ${#matches[@]} != 1 )); then
    echo "Se esperaba un solo contenedor $project/$1" >&2
    exit 1
  fi
  printf '%s' "${matches[0]}"
}
pg=$(container postgres)
api=$(container medusa)
docker exec "$pg" sh -ec 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$tmp/db.dump"
docker exec -i "$pg" pg_restore --list < "$tmp/db.dump" >/dev/null
docker cp "$api:/app/apps/backend/.medusa/server/static/." - > "$tmp/media.tar"
tar -tf "$tmp/media.tar" >/dev/null
docker inspect -f '{{.Image}}' "$api" > "$tmp/image-id"
(cd "$tmp" && sha256sum db.dump media.tar image-id > SHA256SUMS)
tar -C "$tmp" -cf - db.dump media.tar image-id SHA256SUMS | age -R "$recipient" -o "$tmp/backup.age"
name="neni-$(date -u +%Y%m%dT%H%M%SZ)-${tmp##*.}.tar.age"
mv "$tmp/backup.age" "$dir/$name"
echo "$dir/$name"
if [[ -n "${NENI_BACKUP_REMOTE:-}" ]]; then
  rclone copyto --immutable "$dir/$name" "${NENI_BACKUP_REMOTE%/}/$name"
fi
