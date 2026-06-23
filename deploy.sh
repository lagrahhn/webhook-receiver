#!/usr/bin/env bash
# Webhook 接收器 — Linux 一键部署（Docker）
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

info()  { echo -e "${CYAN}[INFO]${NC} $*"; }
ok()    { echo -e "${GREEN}[OK]${NC} $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
fail()  { echo -e "${RED}[ERROR]${NC} $*" >&2; exit 1; }

banner() {
  echo ""
  echo "========================================"
  echo "  Webhook 接收器 — 一键 Docker 部署"
  echo "========================================"
  echo ""
}

detect_public_ip() {
  local ip=""
  ip=$(curl -fsS --max-time 3 https://api.ipify.org 2>/dev/null || true)
  if [[ -z "$ip" ]]; then
    ip=$(curl -fsS --max-time 3 https://ifconfig.me 2>/dev/null || true)
  fi
  if [[ -z "$ip" ]]; then
    ip=$(hostname -I 2>/dev/null | awk '{print $1}' || true)
  fi
  echo "$ip"
}

check_docker() {
  if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
    return 0
  fi
  return 1
}

install_docker_hint() {
  cat <<'EOF'

未检测到 Docker。请先安装 Docker Engine 与 Compose 插件：

  # Ubuntu / Debian 示例
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker $USER
  # 重新登录 SSH 后再执行本脚本

EOF
}

compose_cmd() {
  if docker compose version >/dev/null 2>&1; then
    echo "docker compose"
  elif command -v docker-compose >/dev/null 2>&1; then
    echo "docker-compose"
  else
    fail "未找到 docker compose，请安装 Docker Compose 插件"
  fi
}

write_env() {
  local base_url="$1"
  local http_port="$2"
  cat > .env <<EOF
# 由 deploy.sh 自动生成 — $(date -Iseconds 2>/dev/null || date)
VITE_WEBHOOK_BASE_URL=${base_url}
HTTP_PORT=${http_port}
EOF
  ok "已写入 .env"
}

prompt_config() {
  local default_ip default_url base_url http_port input

  default_ip=$(detect_public_ip)
  if [[ -n "$default_ip" ]]; then
    default_url="http://${default_ip}"
  else
    default_url="http://localhost"
  fi

  echo "请设置公网访问地址（用于页面「复制 Webhook URL」）。"
  echo "示例: http://1.2.3.4  或  https://webhook.example.com"
  echo -n "直接回车使用默认 [${default_url}]: "
  read -r input
  if [[ -z "$input" ]]; then
    base_url="$default_url"
  else
    base_url="${input%/}"
    if [[ "$base_url" != http://* && "$base_url" != https://* ]]; then
      base_url="https://${base_url}"
      warn "已自动补全为: ${base_url}"
    fi
  fi

  echo ""
  echo "Docker 本机端口（仅 127.0.0.1，供 OpenResty 反代；勿与 OpenResty listen 端口重复）。"
  echo -n "直接回车使用默认 [8095]: "
  read -r input
  if [[ -z "$input" ]]; then
    http_port=8095
  else
    http_port="$input"
  fi

  write_env "$base_url" "$http_port"
}

check_port_free() {
  local port="$1"
  if command -v ss >/dev/null 2>&1; then
    if ss -tln | grep -q ":${port} "; then
      warn "端口 ${port} 已被占用（常见：OpenResty 已 listen 该端口）"
      ss -tlnp | grep ":${port} " || true
      return 1
    fi
  fi
  return 0
}

deploy() {
  local cmd
  cmd=$(compose_cmd)

  info "开始构建镜像（首次约 3～8 分钟，请耐心等待）..."
  $cmd build --no-cache=false

  info "启动容器..."
  $cmd up -d

  info "等待服务就绪..."
  sleep 3

  if $cmd ps | grep -q "Up"; then
    ok "容器已启动"
  else
    warn "部分容器可能未正常启动，请执行: $cmd ps && $cmd logs"
  fi
}

print_result() {
  local base_url http_port cmd access_url
  # shellcheck disable=SC1091
  source .env 2>/dev/null || true
  base_url="${VITE_WEBHOOK_BASE_URL:-http://localhost}"
  http_port="${HTTP_PORT:-8095}"

  cmd=$(compose_cmd)

  echo ""
  echo "========================================"
  ok "部署完成"
  echo "========================================"
  echo ""
  echo "  对外访问（域名）:  ${base_url}/"
  echo "  Webhook:          ${base_url}/{你的uuid}"
  echo "  本机自检:         curl -I http://127.0.0.1:${http_port}/"
  echo ""
  echo "  OpenResty 需反代: proxy_pass http://127.0.0.1:${http_port};"
  echo "  （勿与 OpenResty 自己的 listen ${http_port} 共用同一端口）"
  echo ""
  echo "  查看状态:  $cmd ps"
  echo "  查看日志:  $cmd logs -f"
  echo "  停止服务:  ./stop.sh"
  echo "  重新部署:  ./deploy.sh"
  echo ""
}

main() {
  banner

  if [[ ! -f "docker-compose.yml" ]]; then
    fail "请在项目根目录（含 docker-compose.yml）下运行此脚本"
  fi

  if ! check_docker; then
    install_docker_hint
    fail "请先安装并启动 Docker"
  fi
  ok "Docker 已就绪"

  if [[ -f ".env" ]] && [[ "${1:-}" != "--force" ]]; then
    warn "已存在 .env，将沿用当前配置。若要重新配置请: rm .env && ./deploy.sh"
    # shellcheck disable=SC1091
    source .env
  else
    prompt_config
  fi

  # 确保 HTTP_PORT 写入 compose 可读
  if ! grep -q '^HTTP_PORT=' .env 2>/dev/null; then
    echo "HTTP_PORT=8095" >> .env
  fi
  # shellcheck disable=SC1091
  source .env
  check_port_free "${HTTP_PORT:-8095}" || fail "请修改 .env 中 HTTP_PORT 为未占用端口后重试"

  deploy
  print_result
}

main "$@"
