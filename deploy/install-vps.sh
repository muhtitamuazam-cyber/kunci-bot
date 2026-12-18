#!/usr/bin/env bash
set -euo pipefail

# KUNCI BOT VPS installer (Ubuntu 22.04/24.04 atau Debian yang kompatibel).
#
# Pemakaian:
#   KUNCI_DOMAIN="bot.domainanda.com" sudo -E bash deploy/install-vps.sh
#
# Opsional:
#   KUNCI_REPO_URL=https://github.com/muhtitamuazam-cyber/kunci-bot.git
#   KUNCI_BRANCH=codex/kunci-bot-upgrade-20261216
#   KUNCI_APP_DIR=/opt/kunci-bot
#   KUNCI_START_NOW=1            # langsung start service setelah instalasi
#   KUNCI_CONFIGURE_UFW=0        # lewati konfigurasi firewall
#
# Install pertama akan membuat template /opt/kunci-bot/.env lalu berhenti.
# Isi .env dari environment HOKAS, lalu jalankan script ini sekali lagi.

APP_DIR="$(realpath -m "${KUNCI_APP_DIR:-/opt/kunci-bot}")"
REPO_URL="${KUNCI_REPO_URL:-https://github.com/muhtitamuazam-cyber/kunci-bot.git}"
BRANCH="${KUNCI_BRANCH:-codex/kunci-bot-upgrade-20261216}"
DOMAIN="${KUNCI_DOMAIN:-}"
APP_USER="kunci"
SERVICE="kunci-bot"
EXPECTED_APP_ID="1545636382318272552"

log() { printf '[kunci-vps] %s\n' "$*"; }
fail() { printf '[kunci-vps] ERROR: %s\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || fail "jalankan sebagai root: KUNCI_DOMAIN=... sudo -E bash deploy/install-vps.sh"
[ -n "$DOMAIN" ] || fail "set KUNCI_DOMAIN, contoh: KUNCI_DOMAIN=bot.domainanda.com"
DOMAIN="${DOMAIN,,}"
[[ "$DOMAIN" =~ ^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$ ]] || fail "KUNCI_DOMAIN tidak valid: $DOMAIN"
[ -f /etc/os-release ] || fail "/etc/os-release tidak ditemukan"
# shellcheck disable=SC1091
. /etc/os-release
case "${ID:-}" in
  ubuntu|debian) ;;
  *) fail "script ini untuk Ubuntu/Debian (terdeteksi: ${ID:-unknown})" ;;
esac

export DEBIAN_FRONTEND=noninteractive
TMP_DIR="$(mktemp -d /tmp/kunci-vps.XXXXXX)"
trap 'rm -rf "$TMP_DIR"' EXIT

log "Install paket dasar..."
apt-get update -y
apt-get install -y --no-install-recommends ca-certificates curl gnupg git ufw tar

if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" -lt 22 ]; then
  log "Install Node.js 22..."
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 22 ] || fail "Node.js >= 22 diperlukan, terpasang: $(node -v)"
log "Node.js $(node -v)"

if ! command -v caddy >/dev/null 2>&1; then
  log "Install Caddy..."
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --batch --yes --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi
log "Caddy $(caddy version)"

if ! id -u "$APP_USER" >/dev/null 2>&1; then
  log "Buat user sistem $APP_USER..."
  useradd --system --create-home --home-dir "$APP_DIR" --shell /usr/sbin/nologin "$APP_USER"
fi

if [ -d "$APP_DIR/.git" ]; then
  log "Update source di $APP_DIR (branch $BRANCH)..."
  git -c safe.directory="$APP_DIR" -C "$APP_DIR" remote set-url origin "$REPO_URL"
  git -c safe.directory="$APP_DIR" -C "$APP_DIR" fetch --prune origin "$BRANCH"
  git -c safe.directory="$APP_DIR" -C "$APP_DIR" checkout -B "$BRANCH" "origin/$BRANCH"
  git -c safe.directory="$APP_DIR" -C "$APP_DIR" reset --hard "origin/$BRANCH"
else
  if [ -d "$APP_DIR" ] && [ -n "$(ls -A "$APP_DIR" 2>/dev/null || true)" ]; then
    fail "$APP_DIR sudah ada dan tidak kosong; kosongkan dulu atau set KUNCI_APP_DIR lain"
  fi
  log "Clone $REPO_URL ($BRANCH) ke $APP_DIR..."
  mkdir -p "$APP_DIR"
  git clone --branch "$BRANCH" --single-branch "$REPO_URL" "$APP_DIR"
fi
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

log "Install dependency produksi (npm ci)..."
NPM_CACHE="$TMP_DIR/npm-cache"
mkdir -p "$NPM_CACHE"
chown -R "$APP_USER:$APP_USER" "$TMP_DIR"
(cd "$APP_DIR" && runuser -u "$APP_USER" -- env HOME="$APP_DIR" npm_config_cache="$NPM_CACHE" npm ci --no-audit --no-fund)

install -d -o "$APP_USER" -g "$APP_USER" -m 750 "$APP_DIR/data"

if [ ! -f "$APP_DIR/.env" ]; then
  install -o "$APP_USER" -g "$APP_USER" -m 600 "$APP_DIR/deploy/.env.vps.example" "$APP_DIR/.env"
  log "Template .env dibuat di $APP_DIR/.env"
  log "Isi nilainya dari environment HOKAS existing, lalu jalankan script ini lagi."
  exit 0
fi
chown "$APP_USER:$APP_USER" "$APP_DIR/.env"
chmod 600 "$APP_DIR/.env"

if grep -q $'\r' "$APP_DIR/.env"; then
  fail ".env mengandung CRLF. Konversi ke LF: sed -i 's/\\r\$//' $APP_DIR/.env"
fi

env_value() {
  local key="$1" line
  line="$(grep -E "^${key}=" "$APP_DIR/.env" | tail -n 1 || true)"
  printf '%s' "${line#*=}"
}

missing=()
for key in DISCORD_TOKEN DISCORD_CLIENT_ID OPENROUTER_API_KEY DATABASE_URL DISCORD_OAUTH_CLIENT_ID DISCORD_OAUTH_CLIENT_SECRET DISCORD_OAUTH_REDIRECT_URI DASHBOARD_SESSION_SECRET DASHBOARD_GUILD_ID; do
  [ -n "$(env_value "$key")" ] || missing+=("$key")
done
[ "${#missing[@]}" -eq 0 ] || fail ".env belum lengkap; kosong: ${missing[*]}"
[ "$(env_value DISCORD_CLIENT_ID)" = "$EXPECTED_APP_ID" ] || fail "DISCORD_CLIENT_ID harus $EXPECTED_APP_ID (application existing)"
[ "$(env_value DISCORD_OAUTH_CLIENT_ID)" = "$EXPECTED_APP_ID" ] || fail "DISCORD_OAUTH_CLIENT_ID harus $EXPECTED_APP_ID (application existing)"
[ "$(env_value DISCORD_OAUTH_REDIRECT_URI)" = "https://$DOMAIN/auth/discord/callback" ] || fail "DISCORD_OAUTH_REDIRECT_URI harus https://$DOMAIN/auth/discord/callback"
[ "$(env_value DASHBOARD_HOST)" = "127.0.0.1" ] || fail "DASHBOARD_HOST harus 127.0.0.1"
[ "$(env_value DASHBOARD_PORT)" = "8787" ] || fail "DASHBOARD_PORT harus 8787"
if grep -Eq '^[[:space:]]*(export[[:space:]]+)?PORT=.+' "$APP_DIR/.env"; then
  fail "Hapus PORT dari .env; dashboard harus bind ke 127.0.0.1:8787"
fi
if grep -Eq '^(DISCORD_TOKEN|OPENROUTER_API_KEY|DATABASE_URL|DISCORD_OAUTH_CLIENT_SECRET|DASHBOARD_SESSION_SECRET)=.*(paste-existing|DOMAIN_ANDA|change-me|ganti-)' "$APP_DIR/.env"; then
  fail ".env masih berisi placeholder; ganti dengan nilai asli dari HOKAS"
fi

log "Jalankan test suite di salinan terisolasi..."
TEST_DIR="$TMP_DIR/test"
mkdir -p "$TEST_DIR"
git -c safe.directory="$APP_DIR" -C "$APP_DIR" archive HEAD | tar -x -C "$TEST_DIR"
ln -s "$APP_DIR/node_modules" "$TEST_DIR/node_modules"
chown -R "$APP_USER:$APP_USER" "$TEST_DIR"
runuser -u "$APP_USER" -- env HOME="$TEST_DIR" bash -c 'cd "$1" && node --test test/*.test.js' _ "$TEST_DIR"

log "Konfigurasi Caddy untuk https://$DOMAIN..."
install -d -m 755 /etc/caddy
if [ -f /etc/caddy/Caddyfile ] && ! grep -qF "$DOMAIN" /etc/caddy/Caddyfile; then
  cp -a /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.bak-$(date +%Y%m%d%H%M%S)"
fi
sed "s/__KUNCI_DOMAIN__/$DOMAIN/g" "$APP_DIR/deploy/Caddyfile" > "$TMP_DIR/Caddyfile"
install -m 644 "$TMP_DIR/Caddyfile" /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
systemctl enable caddy >/dev/null
systemctl reload caddy 2>/dev/null || systemctl restart caddy

log "Install systemd service $SERVICE..."
install -m 644 "$APP_DIR/deploy/kunci-bot.service" "/etc/systemd/system/$SERVICE.service"
systemctl daemon-reload
systemctl enable "$SERVICE" >/dev/null
if systemctl is-active --quiet "$SERVICE"; then
  systemctl restart "$SERVICE"
  log "Service $SERVICE direstart."
elif [ "${KUNCI_START_NOW:-0}" = "1" ]; then
  systemctl start "$SERVICE"
  log "Service $SERVICE dijalankan."
else
  log "Service $SERVICE terpasang dan enabled, BELUM dijalankan (aman sebelum cutover)."
fi

if [ "${KUNCI_CONFIGURE_UFW:-1}" = "1" ] && command -v ufw >/dev/null 2>&1; then
  ufw allow OpenSSH >/dev/null 2>&1 || true
  ufw allow 80/tcp >/dev/null
  ufw allow 443/tcp >/dev/null
  ufw --force enable >/dev/null
  log "UFW aktif: OpenSSH, 80/tcp, 443/tcp."
fi

cat <<EOF

[kunci-vps] Selesai.

Dashboard : https://$DOMAIN
Status    : https://$DOMAIN/api/status
Health    : https://$DOMAIN/healthz
Log bot   : journalctl -u $SERVICE -f
Log Caddy : journalctl -u caddy -f

Langkah berikutnya:
1. Pastikan DNS A record $DOMAIN sudah mengarah ke IP VPS ini.
2. Tambahkan https://$DOMAIN/auth/discord/callback ke Discord Developer Portal -> OAuth2 -> Redirects.
3. Saat siap cutover: stop bot di panel HOKAS, lalu di VPS jalankan:
   systemctl start $SERVICE
4. Verifikasi:
   curl -fsS https://$DOMAIN/healthz
   curl -fsS https://$DOMAIN/api/status
EOF
