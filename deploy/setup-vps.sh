#!/usr/bin/env bash
#
# One-time server setup for a fresh Hostinger VPS (Ubuntu 22.04/24.04).
# Run it on the SERVER, as root or with sudo:
#
#   sudo bash setup-vps.sh
#
# It is safe to run more than once: everything it does is idempotent.
# It does NOT deploy the site — see deploy/README.md for that.

set -euo pipefail

APP_DIR=/var/www/recodd
DATA_DIR=/var/www/recodd-data
LOG_DIR=/var/log/recodd
ENV_FILE=/etc/recodd.env
NODE_MAJOR=22

echo "==> Updating packages"
apt-get update -y
apt-get install -y curl git ufw rsync

if ! command -v node >/dev/null || [[ "$(node -v)" != v${NODE_MAJOR}* ]]; then
  echo "==> Installing Node.js ${NODE_MAJOR}.x"
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
  apt-get install -y nodejs
fi
echo "    node $(node -v), npm $(npm -v)"

echo "==> Installing nginx and PM2"
apt-get install -y nginx
npm install -g pm2@latest

echo "==> Creating directories"
# The data directory lives OUTSIDE the app directory on purpose: deploys
# replace the app, and the content, uploads and leads must survive that.
mkdir -p "$APP_DIR" "$DATA_DIR"/{uploads,backups} "$LOG_DIR"
chown -R "${SUDO_USER:-$USER}":"${SUDO_USER:-$USER}" "$APP_DIR" "$DATA_DIR" "$LOG_DIR"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "==> Creating $ENV_FILE with a generated admin password"
  ADMIN_PASSWORD="$(head -c 18 /dev/urandom | base64 | tr -d '/+=' | cut -c1-22)"
  ADMIN_SECRET="$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  cat > "$ENV_FILE" <<EOF
# REC ODD STUDIOS — production environment.
# Read by PM2 at start. After any change: pm2 restart recodd --update-env
NODE_ENV=production
PORT=3000

# Admin panel sign-in (/admin)
ADMIN_PASSWORD=${ADMIN_PASSWORD}
# Signs admin session cookies. Changing it signs everyone out.
ADMIN_SECRET=${ADMIN_SECRET}

# Where content, uploads, leads and backups are stored. Must be writable
# and must NOT sit inside ${APP_DIR}.
DATA_DIR=${DATA_DIR}

# Largest file the admin will accept, in MB.
UPLOAD_MAX_MB=1024

# Optional: email alerts for new enquiries (leads are saved either way).
# RESEND_API_KEY=
# ENQUIRY_TO_EMAIL=
# ENQUIRY_FROM=REC ODD Studios <enquiries@your-domain.com.au>
EOF
  chmod 600 "$ENV_FILE"
  echo
  echo "    ================================================================"
  echo "    ADMIN PASSWORD: ${ADMIN_PASSWORD}"
  echo "    Save it now — it is stored only in ${ENV_FILE} (root-readable)."
  echo "    ================================================================"
  echo
else
  echo "==> $ENV_FILE already exists, leaving it alone"
fi

echo "==> Configuring the firewall"
ufw allow OpenSSH >/dev/null
ufw allow 'Nginx Full' >/dev/null
ufw --force enable >/dev/null
echo "    open ports: SSH, 80, 443 (the app on 3000 stays private)"

echo "==> Nightly backup of ${DATA_DIR}"
install -m 755 /dev/stdin /usr/local/bin/recodd-backup <<EOF
#!/usr/bin/env bash
# Keeps 14 days of the content, uploads and leads.
set -euo pipefail
DEST="${DATA_DIR}/backups"
mkdir -p "\$DEST"
tar -czf "\$DEST/recodd-\$(date +%F).tar.gz" -C "${DATA_DIR}" content.json submissions.json uploads 2>/dev/null || true
find "\$DEST" -name 'recodd-*.tar.gz' -mtime +14 -delete
EOF
echo "5 3 * * * root /usr/local/bin/recodd-backup" > /etc/cron.d/recodd-backup

echo
echo "==> Server ready."
echo "    Next: copy the site to ${APP_DIR}, then follow deploy/README.md"
