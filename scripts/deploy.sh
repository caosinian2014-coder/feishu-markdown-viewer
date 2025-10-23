#!/usr/bin/env bash
set -euo pipefail

# deploy.sh - Upload dist/ and set up Nginx on remote server
# Requirements:
# - sshpass installed locally
# - rsync installed locally
# - Environment variables:
#     SSHPASS         : server password (use: read -s SSHPASS; export SSHPASS)
#     SERVER_HOST     : e.g. 8.136.4.213
#     SERVER_USER     : default root
#     SERVER_PORT     : default 22
#     DEST_DIR        : default /var/www/feishu-bitable-markdown-plugin
#     SERVER_NAME     : domain or IP for Nginx server_name (e.g. your-domain.com)
#     ENABLE_SSL      : "true" to prepare Nginx TLS server block (cert must exist)

SERVER_HOST=${SERVER_HOST:-}
SERVER_USER=${SERVER_USER:-root}
SERVER_PORT=${SERVER_PORT:-22}
DEST_DIR=${DEST_DIR:-/var/www/feishu-bitable-markdown-plugin}
SERVER_NAME=${SERVER_NAME:-$SERVER_HOST}
ENABLE_SSL=${ENABLE_SSL:-false}
HTTP_PORT=${HTTP_PORT:-80}

if [[ -z "${SERVER_HOST}" ]]; then
  echo "ERROR: SERVER_HOST not provided" >&2
  echo "Usage: SERVER_HOST=8.136.4.213 ./scripts/deploy.sh" >&2
  exit 1
fi

if ! command -v sshpass >/dev/null 2>&1; then
  echo "ERROR: sshpass not found. Install it (e.g., brew install sshpass)" >&2
  exit 1
fi
if ! command -v rsync >/dev/null 2>&1; then
  echo "ERROR: rsync not found. Please install rsync." >&2
  exit 1
fi

SSH_BASE=(sshpass -e ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -p "$SERVER_PORT" "${SERVER_USER}@${SERVER_HOST}")
SCP_BASE=(sshpass -e scp -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -P "$SERVER_PORT")
RSYNC_BASE=(sshpass -e rsync -avz --delete -e "ssh -p $SERVER_PORT -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null")

# 1) Ensure dist exists
if [[ ! -d "dist" ]]; then
  echo "ERROR: dist/ not found. Run: pnpm build" >&2
  exit 1
fi

# 2) Ensure Nginx installed (Debian/Ubuntu or CentOS/RHEL)
"${SSH_BASE[@]}" 'if ! command -v nginx >/dev/null 2>&1; then \
  if command -v apt >/dev/null 2>&1; then sudo apt update && sudo apt install -y nginx; \
  elif command -v yum >/dev/null 2>&1; then sudo yum install -y epel-release || true; sudo yum install -y nginx; sudo systemctl enable nginx; \
  else echo "No apt/yum found" >&2; exit 1; fi; fi'

# 3) Create destination directory and set permissions
"${SSH_BASE[@]}" "sudo mkdir -p '$DEST_DIR' && sudo chown -R \$(id -u):\$(id -g) '$DEST_DIR' && sudo chmod -R 755 '$DEST_DIR'"

# 4) Upload assets
"${RSYNC_BASE[@]}" dist/ "${SERVER_USER}@${SERVER_HOST}:${DEST_DIR}/"

# 5) Write Nginx config
NGINX_PATH_DEBIAN="/etc/nginx/sites-available/feishu-plugin"
NGINX_LINK_DEBIAN="/etc/nginx/sites-enabled/feishu-plugin"
NGINX_PATH_RHEL="/etc/nginx/conf.d/feishu-plugin.conf"

HTTP_BLOCK=$(cat <<CONF
server {
    listen ${HTTP_PORT};
    server_name ${SERVER_NAME};

    root ${DEST_DIR};
    index index.html;

    access_log /var/log/nginx/feishu-plugin-access.log;
    error_log  /var/log/nginx/feishu-plugin-error.log;

    location / {
        try_files \$uri \$uri/ /index.html;
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/json application/xml+rss;
}
CONF
)

SSL_BLOCK=$(cat <<'CONF'
# NOTE: SSL block requires valid cert at /etc/letsencrypt/live/<domain>/
# Use certbot to obtain certs, see enable_ssl.sh.
# server {
#     listen 443 ssl http2;
#     server_name <your-domain>;
#     ssl_certificate /etc/letsencrypt/live/<your-domain>/fullchain.pem;
#     ssl_certificate_key /etc/letsencrypt/live/<your-domain>/privkey.pem;
#     include /etc/nginx/snippets/ssl-params.conf;
#     root <DEST_DIR>;
#     index index.html;
#     location / { try_files $uri $uri/ /index.html; }
#     location /assets/ { expires 1y; add_header Cache-Control "public, immutable"; }
# }
CONF
)

# Detect Debian-like vs RHEL-like
OS_FAMILY=$("${SSH_BASE[@]}" 'source /etc/os-release 2>/dev/null || true; echo ${ID_LIKE:-$ID}')

if [[ "$OS_FAMILY" == *"debian"* || "$OS_FAMILY" == *"ubuntu"* ]]; then
  # Write file and enable
  echo "$HTTP_BLOCK" | "${SSH_BASE[@]}" sudo tee "$NGINX_PATH_DEBIAN" >/dev/null
  if [[ "$ENABLE_SSL" == "true" ]]; then
    echo "$SSL_BLOCK" | "${SSH_BASE[@]}" sudo tee -a "$NGINX_PATH_DEBIAN" >/dev/null
  fi
  "${SSH_BASE[@]}" "sudo mkdir -p /etc/nginx/sites-enabled && sudo ln -sf '$NGINX_PATH_DEBIAN' '$NGINX_LINK_DEBIAN'"
else
  # RHEL/CentOS path
  echo "$HTTP_BLOCK" | "${SSH_BASE[@]}" sudo tee "$NGINX_PATH_RHEL" >/dev/null
  if [[ "$ENABLE_SSL" == "true" ]]; then
    echo "$SSL_BLOCK" | "${SSH_BASE[@]}" sudo tee -a "$NGINX_PATH_RHEL" >/dev/null
  fi
fi

# 6) Open firewall (best-effort)
"${SSH_BASE[@]}" 'if command -v ufw >/dev/null 2>&1; then sudo ufw allow 80/tcp; sudo ufw allow 443/tcp || true; fi; \
                  if command -v firewall-cmd >/dev/null 2>&1; then sudo firewall-cmd --permanent --add-service=http; sudo firewall-cmd --permanent --add-service=https; sudo firewall-cmd --reload; fi'

# 7) Test and reload Nginx
"${SSH_BASE[@]}" 'sudo nginx -t && sudo systemctl enable nginx && sudo systemctl restart nginx'

echo "\nSUCCESS: Deployed to http://${SERVER_NAME} (HTTP). For HTTPS, run scripts/enable_ssl.sh with a domain."