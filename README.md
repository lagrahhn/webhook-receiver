# Webhook 接收器

类似 [webhook.uutool.cn](https://webhook.uutool.cn/) 的 Webhook 调试工具：每人独立 UUID 地址、实时列表、自定义响应、30 分钟无活动自动关闭监听。

## 功能

- 独立 Webhook URL：`http://host/{uuid}`
- 支持所有 HTTP 方法（GET/POST/PUT/DELETE 等）
- Socket.io 实时推送新请求
- 请求列表：编号 | 方法 | IP | 时间（最新在上）
- 请求详情：基本信息、响应内容/头、请求头、请求体
- 自定义响应内容、响应头、状态码
- 复制 URL、刷新列表、清空列表
- 启动/关闭监听
- 30 分钟无活动自动关闭监听

## 技术栈

- 后端：Node.js + Express + Socket.io + Prisma + SQLite
- 前端：React + Vite + Ant Design + TypeScript

## 快速开始

### 1. 安装依赖

```bash
cd webhook-receiver
npm install
npm run install:all
```

### 2. 初始化数据库

```bash
npm run db:push
```

### 3. 配置前端环境变量

```bash
cp frontend/.env.example frontend/.env
```

开发时 `VITE_WEBHOOK_BASE_URL` 应指向后端（默认 `http://localhost:3001`）。

### 4. 启动开发服务

```bash
npm run dev
```

- 前端：http://localhost:5173
- 后端 API / Webhook：http://localhost:3001

访问 http://localhost:5173 会自动创建 UUID 并跳转到 `/{uuid}`。

### 5. 测试 Webhook

```bash
curl -X POST http://localhost:3001/{你的uuid} \
  -H "Content-Type: application/json" \
  -d '{"hello": "world"}'
```

## 生产部署（一键）

详见 **[一键部署说明.md](./一键部署说明.md)**。

```powershell
# 1. 本机 Windows 打 zip 包
.\pack.ps1

# 2. 上传 zip 到 Linux，解压后执行
chmod +x deploy.sh && ./deploy.sh
```

更多细节见 [DEPLOY.md](./DEPLOY.md)（含 PM2 手动部署、HTTPS）。

## 项目结构

```
webhook-receiver/
├── backend/          # Express + Prisma + Socket.io
├── frontend/         # React + Vite + Ant Design
├── docker-compose.yml
└── README.md
```
