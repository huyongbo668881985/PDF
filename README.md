# SwiftPDF — 中英文双语混合架构 PDF 工具站

采用 **“浏览器本地 0 算力处理 + Gotenberg v9 后端重型渲染”** 混合架构，内置独立双语 SEO 路由（`/en` 与 `/zh`）、Google AdSense 广告位封装与防 SSRF/防刷安全保护，可直接部署到 Vercel。

## 功能清单

### 1. 浏览器本地工具（开箱即用 · 0 服务器成本 · 文件不上传）
- **合并 PDF (`/tools/merge-pdf`)**：多文件拖拽、自定义排序、本地无损合并。
- **拆分与提取 PDF (`/tools/split-pdf`)**：自动识别总页数，支持 `1-3, 5, 8-10` 语法精准提取。
- **图片转 PDF (`/tools/images-to-pdf`)**：批量 JPG/PNG 转标准 A4 或原图自适应尺寸 PDF。
- **加水印与页面旋转 (`/tools/watermark-pdf`)**：自定义斜向文字水印、透明度与 90°/180°/270° 旋转。

### 2. Gotenberg v9 云端高保真引擎（配置 `GOTENBERG_URL` 后立即激活）
- **Office 转 PDF (`/tools/office-to-pdf`)**：支持 Word / Excel / PPT / ODT，Vercel 部署默认 4 MB 上限（受 Serverless 4.5 MB 请求/响应体限制，自建 Node/VPS 可通过 `NEXT_PUBLIC_MAX_OFFICE_MB=20` 放宽），无状态即时销毁。
- **网页 / HTML 转 PDF (`/tools/html-to-pdf`)**：支持公开 URL 与自定义 HTML 代码，内置防 SSRF 校验（拦截 localhost 与内网 IP）与单 IP 每日限流。

## 快速本地启动

```bash
npm install
cp .env.example .env.local
npm run dev
```

打开 `http://localhost:3000`，会自动根据浏览器语言进入 `/en` 或 `/zh`。

## 部署到 Vercel

1. 将本项目推送至 GitHub 仓库。
2. 在 Vercel 中导入仓库，按 `.env.example` 配置环境变量：
   - `NEXT_PUBLIC_SITE_URL`：你的正式域名（用于 `hreflang` 与 `sitemap.xml`）。
   - `NEXT_PUBLIC_SITE_NAME`：站点品牌名（默认 `SwiftPDF`）。
   - AdSense 审核通过后填入 `NEXT_PUBLIC_ADSENSE_SCRIPT_URL`、`NEXT_PUBLIC_ADSENSE_CLIENT_ID`、`NEXT_PUBLIC_ADSENSE_SLOT_TOP`、`NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM`。
   - 部署好 Gotenberg VPS 后填入 `GOTENBERG_URL`、`GOTENBERG_BASIC_AUTH_USER`、`GOTENBERG_BASIC_AUTH_PASSWORD`。
   - （可选，多实例生产推荐）填入 `UPSTASH_REDIS_REST_URL` 与 `UPSTASH_REDIS_REST_TOKEN` 开启分布式每日配额限流；若需突破 Vercel 4.5 MB Serverless 请求体限制（例如支持 20 MB Office 文档），可将前端直接上传至 VPS 反向代理网关或把 Next.js 部署到同机/自建 Node 服务并将 `NEXT_PUBLIC_MAX_OFFICE_MB` 设为 `20`。

## 后续接入 Gotenberg v9（VPS 部署）

在一台 2C4G VPS 上执行：

```bash
cd docker
export GOTENBERG_BASIC_AUTH_USER=swiftpdf
export GOTENBERG_BASIC_AUTH_PASSWORD=你的强密码
docker compose up -d
```

> **安全提醒**：`docker-compose.yml` 默认只监听 `127.0.0.1:3000`，建议通过 Nginx/Caddy 配置 HTTPS 反向代理并限制来源，切勿将无鉴权的 Gotenberg 端口直接暴露在公网。

## SEO 与 Google AdSense 过审清单

- 独立路径 `/en/...` 与 `/zh/...`，内置完整 `hreflang`、`sitemap.xml`、`robots.txt`。
- 中间件已识别搜索引擎爬虫，绝不对爬虫按 IP 强制跳转。
- 每个工具页均内置原创操作步骤、原理说明与 FAQ，并自带双语隐私政策（`/privacy`）与服务条款（`/terms`）。
