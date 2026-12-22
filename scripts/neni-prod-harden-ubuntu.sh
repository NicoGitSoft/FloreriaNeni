#!/usr/bin/env bash
# Hardening base para Ubuntu 24.04 / 26.04 LTS en VM productiva (Chile)
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Ejecuta como root: sudo bash scripts/neni-prod-harden-ubuntu.sh"
  exit 1
fi

echo "1/5 -> Creando Swap de 2 GB si no existe..."
if ! swapon --show | grep -q '/swapfile'; then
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
STAMP="$(date +%F_%H%M)"
BACKUP_FILE="/var/backups/neni-postgres/neni_${STAMP}.sql.gz"
CONTAINER="$(docker ps --qf 'name=postgres' | head -n1)"
if [ -n "$CONTAINER" ]; then
  docker exec "$CONTAINER" pg_dumpall -U neni_app | gzip -9 > "$BACKUP_FILE"
  chmod 600 "$BACKUP_FILE"
  find /var/backups/neni-postgres -type f -name '*.sql.gz' -mtime +14 -delete
fi
CRON
chmod +x /etc/cron.daily/neni-pg-backup

echo "VM endurecida y respaldos configurados."
