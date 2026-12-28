#!/usr/bin/env bash
# Receptor Linux o Raspberry Pi. La VM no tiene credenciales para entrar en casa.
set -euo pipefail
umask 077
alias_ssh=${1:-neni-copias}
dest=${2:-"$HOME/Respaldos/Neni"}
remote=${3:-/var/backups/neni}
max_hours=${NENI_MAX_HOURS:-30}
fail() { echo "$1" >&2; exit 1; }
[[ "$alias_ssh" =~ ^[[:alnum:]][[:alnum:]_.-]*$ ]] || fail "Usa el alias de tu configuración SSH"
[[ "$remote" =~ ^/[[:alnum:]_./-]+$ && "$remote" != *..* ]] || fail "Ruta remota inválida"
[[ "$max_hours" =~ ^[1-9][0-9]{0,3}$ ]] || fail "Revisa NENI_MAX_HOURS"
mkdir -p -- "$dest"
cd -- "$dest"
exec 9>.retirar.lock
flock -n 9 || fail "Otra descarga en curso"
work=$(mktemp -d .consulta.XXXXXXXX)
trap 'rm -rf -- "$work"' EXIT
get_remote() {
  local -a opts=(-q -b - -oBatchMode=yes -oStrictHostKeyChecking=yes -oConnectTimeout=15
    -oServerAliveInterval=20 -oServerAliveCountMax=3 -oForwardAgent=no -oClearAllForwardings=yes)
  if [[ -n "${NENI_SSH_CONFIG:-}" ]]; then opts+=(-F "$NENI_SSH_CONFIG"); fi
  printf '%s\n' "$1" | sftp "${opts[@]}" "$alias_ssh" >/dev/null
}
get_remote "get $remote/latest $work/latest"
read -r digest bytes name other < "$work/latest"
[[ "$digest" =~ ^[a-f0-9]{64}$ && "$bytes" =~ ^[1-9][0-9]{0,14}$ && -z "$other" ]] || fail "Manifiesto inválido"
[[ "$name" =~ ^neni-([0-9]{8})T([0-9]{6})Z-[a-zA-Z0-9]{8}\.tar\.age$ ]] || fail "Nombre de copia inválido"
day=${BASH_REMATCH[1]}
hour=${BASH_REMATCH[2]}
ts=$(date -u -d "$day ${hour:0:2}:${hour:2:2}:${hour:4:2}" +%s)
age_s=$(( $(date -u +%s) - ts ))
(( age_s >= -300 && age_s <= max_hours * 3600 )) || fail "Copia fuera del intervalo permitido. Revisa el cron del servidor y los relojes UTC"
verify() {
  [[ -f "$1" && ! -L "$1" && $(stat -c %s -- "$1") == "$bytes" ]] &&
    printf '%s  %s\n' "$digest" "$1" | sha256sum -c --status
}
if [[ -e "$name" ]]; then
  verify "$name" || fail "La copia local difiere. Aparta el archivo e investiga antes de repetir"
  echo "Copia local ya verificada · $name"
  exit 0
fi
part=".$name.part"
[[ ! -L "$part" && ! -L "$name" && ( ! -e "$part" || -f "$part" ) ]] || fail "Destino inválido"
# SFTP permite reanudar una descarga interrumpida. Nunca sobrescribir una copia terminada.
get_remote "get -a $remote/$name $part"
if ! verify "$part"; then
  mv "$part" "$part.invalida.$(date +%s)"
  fail "Error de tamaño o SHA-256. Archivo en cuarentena"
fi
mv -n "$part" "$name"
verify "$name" || fail "No se pudo publicar la copia"
echo "Descarga verificada · $name · $bytes bytes"
