#!/usr/bin/env bash
# Hardening base para Ubuntu 24.04 / 26.04 LTS en VM productiva (Chile)
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Ejecuta como root: sudo bash scripts/neni-prod-harden-ubuntu.sh"
  exit 1
fi

echo "1/5 -> Creando Swap de 2 GB si no existe..."
if [ ! -e /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "2/5 -> Instalando actualizaciones automaticas de seguridad, Fail2ban y UFW..."
apt-get update
apt-get install -y ufw fail2ban unattended-upgrades curl ca-certificates
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "3/5 -> Configurando Firewall UFW (SSH + HTTPS exclusivo desde Cloudflare)..."
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH

for ip in $(curl -fsSL https://www.cloudflare.com/ips-v4); do
  ufw allow proto tcp from "$ip" to any port 443 comment 'Cloudflare IPv4 HTTPS'
done
for ip in $(curl -fsSL https://www.cloudflare.com/ips-v6); do
  ufw allow proto tcp from "$ip" to any port 443 comment 'Cloudflare IPv6 HTTPS'
done
ufw --force enable

echo "4/5 -> Activando Fail2ban..."
systemctl enable --now fail2ban

echo "5/5 -> Instalando backup diario comprimido de PostgreSQL (retencion 14 dias)..."
mkdir -p /var/backups/neni-postgres
chmod 700 /var/backups/neni-postgres
cat << 'CRON' > /etc/cron.daily/neni-pg-backup
#!/usr/bin/env bash
set -euo pipefail
umask 077
DIR=/var/backups/neni-postgres
mapfile -t databases < <(docker ps -q --filter label=com.docker.compose.project=prod --filter label=com.docker.compose.service=postgres)
if (( ${#databases[@]} != 1 )); then
  echo "Se esperaba un único PostgreSQL del proyecto Compose prod" >&2
  exit 1
fi
tmp="$(mktemp "$DIR/.backup.XXXXXX")"
trap 'rm -f "$tmp"' EXIT
docker exec "${databases[0]}" sh -ec 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$tmp"
docker exec -i "${databases[0]}" pg_restore --list < "$tmp" >/dev/null
mv "$tmp" "$DIR/neni_$(date +%F_%H%M%S).dump"
find "$DIR" -type f -name 'neni_*.dump' -mtime +14 -delete
CRON
chmod +x /etc/cron.daily/neni-pg-backup

echo "VM endurecida y respaldos configurados."
