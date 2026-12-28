#!/usr/bin/env bash
# Run on the Docker host. Only the public age recipient belongs here.
set -euo pipefail
umask 077
dir="${1:?Indica directorio de copias}"
recipient="${2:?Indica archivo de destinatarios age}"
project="${NENI_PROJECT:-prod}"
[[ -r "$recipient" ]] || exit 1
mkdir -p "$dir"
exec 9>"$dir/.lock"
flock -n 9 || { echo "Ya hay una copia en curso" >&2; exit 1; }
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
# El lector SFTP solo recibe el archivo cifrado y su manifiesto, nunca los temporales.
digest=$(sha256sum < "$tmp/backup.age")
printf '%s %s %s\n' "${digest%% *}" "$(stat -c %s "$tmp/backup.age")" "$name" > "$tmp/latest"
if [[ -n "${NENI_READER_GROUP:-}" ]]; then
  chgrp "$NENI_READER_GROUP" "$tmp/backup.age" "$tmp/latest"
  chmod 640 "$tmp/backup.age" "$tmp/latest"
fi
mv "$tmp/backup.age" "$dir/$name"
mv -f "$tmp/latest" "$dir/latest"
echo "$dir/$name"
if [[ -n "${NENI_BACKUP_REMOTE:-}" ]]; then
  rclone copyto --immutable "$dir/$name" "${NENI_BACKUP_REMOTE%/}/$name"
fi
