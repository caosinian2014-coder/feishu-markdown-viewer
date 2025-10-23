#!/usr/bin/env bash
set -euo pipefail

# check_server.sh - Non-interactive remote server check via SSH
# Requirements:
# - sshpass installed locally
# - Environment variables:
#     SSHPASS: server password (use: read -s SSHPASS; export SSHPASS)
# - Arguments (env or flags):
#     SERVER_HOST (required)
#     SERVER_USER (default: root)
#     SERVER_PORT (default: 22)

SERVER_HOST=${SERVER_HOST:-${1:-}}
SERVER_USER=${SERVER_USER:-root}
SERVER_PORT=${SERVER_PORT:-22}

if [[ -z "${SERVER_HOST}" ]]; then
  echo "ERROR: SERVER_HOST not provided" >&2
  echo "Usage: SERVER_HOST=8.136.4.213 ./scripts/check_server.sh" >&2
  exit 1
fi

if ! command -v sshpass >/dev/null 2>&1; then
  echo "ERROR: sshpass not found. Please install it (e.g., 'brew install sshpass' or use a Homebrew tap)." >&2
  exit 1
fi

SSH_BASE=(sshpass -e ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -p "$SERVER_PORT" "${SERVER_USER}@${SERVER_HOST}")

run_remote() {
  "${SSH_BASE[@]}" "$@"
}

printf "\n=== Basic info ===\n"
run_remote 'echo USER=$(whoami); hostname; date'

printf "\n=== OS release ===\n"
run_remote 'cat /etc/os-release || true'

printf "\n=== Kernel ===\n"
run_remote 'uname -a || true'

printf "\n=== CPU/Memory ===\n"
run_remote 'nproc 2>/dev/null || echo "nproc N/A"; free -h 2>/dev/null || echo "free N/A"'

printf "\n=== Disk usage ===\n"
run_remote 'df -h /'

printf "\n=== Network & open ports ===\n"
run_remote "hostname -I || true"
run_remote "ss -tuln | grep -E ':(80|443|22)\\b' || true"

printf "\n=== Web server presence ===\n"
run_remote 'which nginx && nginx -v || echo "nginx: not installed"'
run_remote 'which apache2 && apache2 -v || echo "apache2: not installed"'

printf "\n=== Firewall ===\n"
run_remote 'if command -v ufw >/dev/null 2>&1; then ufw status || true; elif command -v firewall-cmd >/dev/null 2>&1; then firewall-cmd --list-all || true; else echo "No ufw/firewalld"; fi'

printf "\n=== Writable web root test ===\n"
WEB_ROOT=${WEB_ROOT:-/var/www/feishu-bitable-markdown-plugin}
run_remote "sudo mkdir -p '$WEB_ROOT' && sudo bash -lc 'test -w $WEB_ROOT || chown -R \"\$(id -u):\$(id -g)\" $WEB_ROOT'; ls -ld '$WEB_ROOT'"

echo "\nOK: Check complete."