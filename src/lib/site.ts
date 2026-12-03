export const LOCALES = ["en", "zh"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export function isValidLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "SwiftPDF";

export const ALLOWED_OFFICE_EXTENSIONS = [
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".odt",
  ".ods",
  ".odp",
  ".rtf",
] as const;

function parseMaxOfficeMb(): number {
  const raw = process.env.NEXT_PUBLIC_MAX_OFFICE_MB;
  if (!raw || !raw.trim()) return 4;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 1) return 4;
  return Math.min(50, Math.floor(parsed));
}

export const MAX_OFFICE_MB = parseMaxOfficeMb();
export const MAX_OFFICE_BYTES = MAX_OFFICE_MB * 1024 * 1024;

export function formatDailyQuotaNote(locale: Locale, limit: number): string {
  const safeLimit = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 5;
  if (locale === "zh") {
    return `为保障服务稳定，服务端重型转换每个 IP 每日提供 ${safeLimit} 次免费额度。`;
  }
  return `Free tier includes ${safeLimit} server conversions per day per IP.`;
}

export const UI_DICT = {
  en: {
    navTools: "All Tools",
    navPrivacy: "Privacy",
    navTerms: "Terms",
    badgeLocal: "100% Browser Local · Zero Upload",
    badgeServer: "Gotenberg Engine · Cloud Render",
    heroTag: "Hybrid Privacy-First PDF Toolkit",
    heroTitle: "Fast, Private PDF Tools Right in Your Browser",
    heroSubtitle:
      "Merge, split, watermark, and convert images to PDF locally with zero file uploads—plus high-fidelity Office and Webpage to PDF powered by Gotenberg.",
    localSectionTitle: "Instant Local Tools (No Upload · Unlimited)",
    localSectionDesc:
      "Processed directly inside your browser memory. Files never touch our servers, ensuring instant speed and complete privacy.",
    serverSectionTitle: "Pro Conversion Engine (Powered by Gotenberg)",
    serverSectionDesc:
      "Heavy document and webpage rendering isolated in stateless containers with automatic cleanup and fair daily free quotas.",
    openTool: "Open Tool",
    backHome: "All PDF Tools",
    adPlaceholderLabel: "Ad Slot (Configure AdSense env vars to activate)",
    serverNotConfiguredTitle: "Gotenberg Backend Not Connected Yet (Preview Mode)",
    serverNotConfiguredDesc:
      "All 4 browser-local PDF tools work right now. To activate Office and HTML conversion, run docker/docker-compose.yml on a VPS and set GOTENBERG_URL in Vercel.",
    dailyQuotaNote: "Free tier includes 5 server conversions per day per IP.",
    footerDesc:
      "Privacy-first hybrid PDF tools. Local operations never leave your device; server conversions are stateless and deleted immediately.",
    footerRights: "All rights reserved.",
    langSwitchLabel: "中文",
  },
  zh: {
    navTools: "全部工具",
    navPrivacy: "隐私政策",
    navTerms: "服务条款",
    badgeLocal: "纯本地运行 · 文件不上传",
    badgeServer: "Gotenberg 引擎 · 云端高保真",
    heroTag: "本地优先 · 混合架构 PDF 工具箱",
    heroTitle: "免费、安全、即开即用的在线 PDF 工具站",
    heroSubtitle:
      "合并、拆分、图片转 PDF 与加水印全部在你的浏览器本地完成，文件绝不上传服务器；Word/Excel/网页转 PDF 由隔离式 Gotenberg 引擎高保真渲染。",
    localSectionTitle: "浏览器本地工具（不上传文件 · 无限次免费）",
    localSectionDesc:
      "全程在你自己的电脑浏览器中运算，无需等待上传下载，合同、发票、证件等敏感文件 100% 隐私安全。",
    serverSectionTitle: "专业排版转换引擎（由 Gotenberg 驱动）",
    serverSectionDesc:
      "浏览器无法完成的重型办公文档与网页样式渲染，交由无状态隔离容器实时生成，转换完毕立即销毁临时文件。",
    openTool: "立即使用",
    backHome: "返回全部工具",
    adPlaceholderLabel: "广告预留位（配置 AdSense 环境变量后自动展示）",
    serverNotConfiguredTitle: "尚未连接 Gotenberg 后端服务（当前为预览模式）",
    serverNotConfiguredDesc:
      "4 个本地 PDF 工具现在即可直接使用。如需启用 Word/Excel/网页转 PDF，请在 VPS 运行 docker/docker-compose.yml 并在 Vercel 环境变量填入 GOTENBERG_URL。",
    dailyQuotaNote: "为保障服务稳定，服务端重型转换每个 IP 每日提供 5 次免费额度。",
    footerDesc:
      "隐私优先的混合架构 PDF 工具站。本地工具文件不离开你的设备，云端转换无状态运行且即时销毁。",
    footerRights: "保留所有权利。",
    langSwitchLabel: "EN",
  },
} as const;
