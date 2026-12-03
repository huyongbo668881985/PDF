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

export function formatApiError(
  locale: Locale,
  errorCode?: string,
  opts?: {
    dailyLimit?: number;
    maxOfficeMb?: number;
    reasonCode?: string;
    status?: number;
    fallbackMessage?: string;
  }
): string {
  const isZh = locale === "zh";
  const maxMb = opts?.maxOfficeMb ?? MAX_OFFICE_MB;
  const dailyLimit = opts?.dailyLimit ?? 5;

  if (opts?.status === 413 || errorCode === "PAYLOAD_TOO_LARGE") {
    return isZh
      ? `请求内容或文件超出服务器允许的体积上限（${maxMb} MB）。`
      : `File or request exceeds the server payload limit (${maxMb} MB).`;
  }

  switch (errorCode) {
    case "GOTENBERG_NOT_CONFIGURED":
      return isZh
        ? "云端转换引擎暂时不可用，请稍后重试或先使用本地 PDF 工具。"
        : "Cloud conversion engine is temporarily unavailable. Please try again later.";
    case "DAILY_QUOTA_EXCEEDED":
      return isZh
        ? `今日免费云端转换次数已达上限（每日 ${dailyLimit} 次），请明天再试或先使用无限次的本地 PDF 工具。`
        : `Daily free limit (${dailyLimit} conversions/day) reached. Please try again tomorrow or use our unlimited local tools.`;
    case "MISSING_FILE":
      return isZh ? "未检测到上传文件，请重新选择后再试。" : "Missing uploaded file. Please select a file and try again.";
    case "INVALID_FILE_SIZE":
      return isZh
        ? `文件大小需在 1 字节到 ${maxMb} MB 之间。`
        : `File size must be between 1 byte and ${maxMb} MB.`;
    case "UNSUPPORTED_FORMAT":
      return isZh
        ? "不支持的文件格式，请选择 Word / Excel / PPT / ODT / RTF 文档。"
        : "Unsupported Office file format.";
    case "INVALID_CONTENT_TYPE":
      return isZh ? "请求格式无效，请刷新页面后重试。" : "Invalid upload request format. Please refresh and retry.";
    case "INVALID_JSON":
      return isZh ? "请求参数格式无效，请检查输入后重试。" : "Invalid request payload. Please check your input.";
    case "INVALID_URL":
      switch (opts?.reasonCode) {
        case "INVALID_FORMAT":
          return isZh ? "请输入有效的网址（需包含 http:// 或 https://）。" : "Please enter a valid URL starting with http:// or https://.";
        case "INVALID_PROTOCOL":
          return isZh ? "仅支持 http:// 或 https:// 协议的公开网址。" : "Only http:// and https:// URLs are allowed.";
        case "EMBEDDED_CREDENTIALS":
          return isZh ? "出于安全限制，不支持包含用户名或密码的网址。" : "URLs containing embedded credentials are not allowed.";
        case "PRIVATE_IP":
        case "PRIVATE_HOST":
        case "INVALID_HOSTNAME":
          return isZh ? "出于安全限制，不支持访问本机或内网地址，请输入公开网址。" : "Private, local, or internal network addresses are not allowed.";
        case "DNS_RESOLVE_FAILED":
          return isZh ? "无法解析该网址对应的域名，请检查拼写或确认站点可公开访问。" : "Could not resolve target hostname. Please check the URL and try again.";
        default:
          return isZh ? "网址无效或无法公开访问，请检查后重试。" : "Invalid or unreachable URL. Please check and try again.";
      }
    case "INVALID_HTML":
      return isZh
        ? "HTML 内容不能为空，且长度不能超过 500,000 个字符。"
        : "HTML content must be between 1 and 500,000 characters.";
    case "UPSTREAM_ERROR":
      return isZh
        ? "云端渲染引擎处理失败，请检查文件或网址是否可正常打开后重试。"
        : "Conversion failed on the rendering engine. Please check your file or URL and try again.";
    case "UPSTREAM_TIMEOUT":
      return isZh
        ? "云端转换超时，请尝试较小的文件或结构更简单的网页。"
        : "Conversion timed out. Please try a smaller file or simpler page.";
    case "INTERNAL_ERROR":
      return isZh ? "服务器处理时发生意外错误，请稍后重试。" : "Unexpected server error. Please try again.";
    default:
      if (!isZh && opts?.fallbackMessage) {
        return opts.fallbackMessage;
      }
      return isZh ? "处理失败，请检查输入后重试。" : "Request failed. Please check your input and try again.";
  }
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
    adLabel: "Advertisement",
    adPlaceholderLabel: "Ad Slot (Configure AdSense env vars to activate)",
    serverNotConfiguredTitle: "Cloud Conversion Engine Temporarily Unavailable",
    serverNotConfiguredDesc:
      "This cloud conversion tool is currently under maintenance. Meanwhile, all 4 browser-local PDF tools (Merge, Split, Images to PDF, and Watermark/Rotate) remain available with unlimited free use.",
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
    adLabel: "广告",
    adPlaceholderLabel: "广告预留位（配置 AdSense 环境变量后自动展示）",
    serverNotConfiguredTitle: "云端转换服务暂不可用（维护中）",
    serverNotConfiguredDesc:
      "当前云端转换引擎正在维护中，请稍后再试。与此同时，合并、拆分、图片转 PDF 与加水印 4 个纯本地工具均可正常无限次免费使用。",
    dailyQuotaNote: "为保障服务稳定，服务端重型转换每个 IP 每日提供 5 次免费额度。",
    footerDesc:
      "隐私优先的混合架构 PDF 工具站。本地工具文件不离开你的设备，云端转换无状态运行且即时销毁。",
    footerRights: "保留所有权利。",
    langSwitchLabel: "EN",
  },
} as const;
