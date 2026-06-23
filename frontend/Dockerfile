FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY . .
ARG VITE_WEBHOOK_BASE_URL=http://localhost:3001
ENV VITE_WEBHOOK_BASE_URL=$VITE_WEBHOOK_BASE_URL
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
# 使用独立 conf，避免覆盖 default.conf 时与镜像 entrypoint 冲突
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/webhook.conf
EXPOSE 80
