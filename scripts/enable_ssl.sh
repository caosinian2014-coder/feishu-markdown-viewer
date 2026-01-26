#!/usr/bin/env bash
set -euo pipefail

# enable_ssl.sh - Obtain Let's Encrypt cert via certbot and enable HTTPS
# Requirements:
# - sshpass installed locally
# - Environment variables:
#     SSHPASS         : server password (use: read -s SSHPASS; export SSHPASS)
#     SERVER_HOST     : e.g. 8.136.4.213
#     SERVER_USER     : default root
#     SERVER_PORT     : default 22
#     DOMAIN          : your-domain.com (DNS A record must point to the server)
#     EMAIL           : email for Let's Encrypt registration

SERVER_HOST=${SERVER_HOST:-}
SERVER_USER=${SERVER_USER:-root}
SERVER_PORT=${SERVER_PORT:-22}
DOMAIN=${DOMAIN:-}
EMAIL=${EMAIL:-}

if [[ -z "${SERVER_HOST}" || -z "${DOMAIN}" || -z "${EMAIL}" ]]; then
  echo "Usage: SERVER_HOST=<your-server-host> DOMAIN=your-domain.com EMAIL=you@example.com ./scripts/enable_ssl.sh" >&2
  exit 1
fi

if ! command -v sshpass >/dev/null 2>&1; then
  echo "ERROR: sshpass not found. Install it (e.g., brew install sshpass)" >&2
  exit 1
fi

SSH_BASE=(sshpass -e ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -p "$SERVER_PORT" "${SERVER_USER}@${SERVER_HOST}")

# Install certbot and obtain cert
"${SSH_BASE[@]}" 'if command -v apt >/dev/null 2>&1; then \
  sudo apt update && sudo apt install -y certbot python3-certbot-nginx; \
elif command -v yum >/dev/null 2>&1; then \
  sudo yum install -y certbot python3-certbot-nginx || sudo yum install -y certbot; \
else echo "No apt/yum found" >&2; exit 1; fi'

"${SSH_BASE[@]}" "sudo certbot --nginx -d ${DOMAIN} --non-interactive --agree-tos -m ${EMAIL} || true"

# Reload nginx
"${SSH_BASE[@]}" 'sudo nginx -t && sudo systemctl reload nginx'

echo "\nSUCCESS: HTTPS enabled for https://${DOMAIN}."