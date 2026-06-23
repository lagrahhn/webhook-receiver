# Linux 服务器部署指南

## 方式对比

| 方式 | 优点 | 缺点 | 适合 |
|------|------|------|------|
| **Docker（推荐）** | 环境一致、一条命令启动、易回滚 | 需安装 Docker | 生产、长期运行 |
| **复制代码 + PM2** | 不依赖 Docker、资源占用略小 | 需手动装 Node、构建、配 Nginx | 已有 Node 运维经验 |
| **只复制 dist** | 上传体积小 | 仍要在服务器构建前端或本地构建后上传 | 熟悉 CI/CD 时 |

**不要**把本机的 `node_modules/`、`.env`（含密钥时）、`*.db` 原样拷过去；用 Git / rsync / scp 传源码，在服务器上安装依赖并构建。

---

## 方式一：Docker 部署（推荐）

### 服务器要求

- Linux（Ubuntu 22.04 / Debian 12 等）
- 已安装 [Docker](https://docs.docker.com/engine/install/) 与 [Docker Compose](https://docs.docker.com/compose/install/)

### 步骤

```bash
# 1. 上传项目（任选其一）
git clone <你的仓库> webhook-receiver
# 或 scp -r webhook-receiver user@server:/opt/

cd /opt/webhook-receiver

# 2. 配置公网地址（复制 Webhook URL 用）
cp .env.example .env
nano .env   # 设置 VITE_WEBHOOK_BASE_URL=https://你的域名或IP

# 3. 构建并启动
docker compose up -d --build

# 4. 查看状态
docker compose ps
docker compose logs -f
```

访问：`http://服务器IP/`（前端 80 端口）  
Webhook：`http://服务器IP/{uuid}`（经 Nginx 转发到后端）

数据持久化在 Docker 卷 `webhook-data`（SQLite 在容器内 `/app/prisma`）。

### HTTPS（可选）

在宿主机再用一层 Nginx / Caddy 做 TLS，或把 443 反代到本 compose 的 `frontend:80`：

```nginx
server {
    listen 443 ssl;
    server_name webhook.example.com;
    ssl_certificate     /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:80;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

修改 `.env` 中 `VITE_WEBHOOK_BASE_URL=https://webhook.example.com` 后执行：

```bash
docker compose up -d --build
```

### 常用命令

```bash
docker compose down          # 停止
docker compose restart       # 重启
docker compose pull && docker compose up -d --build   # 更新代码后
```

---

## 方式二：直接复制代码 + PM2 + Nginx

### 1. 安装 Node.js 22+

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs nginx
sudo npm install -g pm2
```

### 2. 上传并构建

```bash
cd /opt/webhook-receiver

# 后端
cd backend
npm ci
npx prisma generate
npx prisma db push
npm run build

# 前端
cd ../frontend
cp .env.example .env
# 编辑 .env：VITE_WEBHOOK_BASE_URL=https://你的域名
npm ci
npm run build
```

### 3. PM2 启动后端

```bash
cd /opt/webhook-receiver/backend
pm2 start dist/index.js --name webhook-api
pm2 save
pm2 startup
```

### 4. Nginx 配置示例

`/etc/nginx/sites-available/webhook`：

```nginx
server {
    listen 80;
    server_name webhook.example.com;

    root /opt/webhook-receiver/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /socket.io/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    location ~ ^/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}(/.*)?$ {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        client_max_body_size 10m;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/webhook /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 5. 数据库备份

SQLite 文件：`backend/prisma/dev.db`，定期备份此文件即可。

---

## 上传时建议排除

```
node_modules/
frontend/dist/     # 若在服务器构建可不传
backend/dist/
.env               # 在服务器单独创建
*.db               # 生产库在服务器生成
.git/
```

使用 rsync 示例：

```bash
rsync -avz --exclude node_modules --exclude dist --exclude .env --exclude '*.db' \
  ./webhook-receiver/ user@server:/opt/webhook-receiver/
```

---

## 推荐结论

- **首选 Docker**：少踩环境差异，升级用 `git pull` + `docker compose up -d --build`。
- **已有 Node 集群**可用 PM2 方式，注意 Nginx 必须把 `/{uuid}` 代理到后端。
- 无论哪种方式，生产务必设置正确的 `VITE_WEBHOOK_BASE_URL`（公网域名），否则复制的 Webhook 地址会是 localhost。
