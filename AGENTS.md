# 项目操作与部署说明

## 生产服务器（硬核云）
- 生产服务器的 SSH 地址、账号、密码及远程部署路径记录在项目根目录的本地忽略文件 `.env.deploy.local` 中（已被 `.gitignore` 的 `.env*.local` 与 `.dockerignore` 的 `.env.*` 忽略）。
- **安全规范**：严禁将 `.env.deploy.local`、服务器 IP/密码或任何凭据提交到 Git 仓库或打包进 Docker 镜像。
- 远程部署标准流程：
  1. 从 `.env.deploy.local` 读取 `DEPLOY_SSH_HOST`、`DEPLOY_SSH_USER`、`DEPLOY_SSH_PASSWORD`、`DEPLOY_REMOTE_DIR`、`DEPLOY_COMPOSE_FILE`。
  2. 在远程目录执行 `git pull origin main`。
  3. 如修改了 `NEXT_PUBLIC_*`（如 `NEXT_PUBLIC_SITE_NAME`），需同步更新远程 `.env` 中的对应变量，然后重建 `web` 容器：`docker-compose -f docker-compose.prod.yml up -d --build web`（该服务器使用 `docker-compose` v2 二进制）。
  4. 注意保留远程目录中宝塔面板生成的 `.user.ini` 与 `.well-known/`，切勿清理。
