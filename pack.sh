#!/usr/bin/env bash
# 在本机打包部署压缩包（Linux / macOS / Git Bash）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="${ROOT}/../webhook-receiver-deploy.tar.gz"
NAME="webhook-receiver"

echo ""
echo "========================================"
echo "  打包 Webhook 接收器（部署用）"
echo "========================================"
echo ""

cd "$ROOT/.."
tar czf "webhook-receiver-deploy.tar.gz" \
  --exclude='node_modules' \
  --exclude='dist' \
  --exclude='.git' \
  --exclude='*.db' \
  --exclude='*.db-journal' \
  --exclude='.env' \
  --exclude='frontend/.env' \
  -C "$(dirname "$ROOT")" \
  "$(basename "$ROOT")"

echo "[OK] 已生成: $(dirname "$ROOT")/webhook-receiver-deploy.tar.gz"
echo ""
echo "上传到 Linux 后执行:"
echo "  tar xzf webhook-receiver-deploy.tar.gz"
echo "  cd webhook-receiver"
echo "  chmod +x deploy.sh"
echo "  ./deploy.sh"
echo ""
