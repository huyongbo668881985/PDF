import { MAX_OFFICE_MB, SITE_NAME, type Locale } from "./site";

export type ToolSlug =
  | "merge-pdf"
  | "split-pdf"
  | "images-to-pdf"
  | "watermark-pdf"
  | "office-to-pdf"
  | "html-to-pdf";

export type ExecutionMode = "local" | "server";

export interface ToolFaq {
  q: string;
  a: string;
}

export interface ToolLocalizedMeta {
  title: string;
  shortDesc: string;
  seoTitle: string;
  seoDescription: string;
  howToTitle: string;
  steps: string[];
  whyTitle: string;
  whyBody: string;
  faqs: ToolFaq[];
}

export interface ToolConfig {
  slug: ToolSlug;
  mode: ExecutionMode;
  icon: "merge" | "split" | "image" | "stamp" | "fileText" | "globe";
  accent: string;
  meta: Record<Locale, ToolLocalizedMeta>;
}

export const TOOLS: ToolConfig[] = [
  {
    slug: "merge-pdf",
    mode: "local",
    icon: "merge",
    accent: "text-blue-600 bg-blue-50 border-blue-100",
    meta: {
      en: {
        title: "Merge PDF",
        shortDesc: "Combine multiple PDF files in your preferred order directly in your browser.",
        seoTitle: "Merge PDF Online Free – Private Browser-Based PDF Combiner",
        seoDescription:
          "Combine multiple PDF files into one document instantly inside your browser. Zero server uploads, 100% private.",
        howToTitle: "How to merge PDF files without uploading",
        steps: [
          "Drop two or more PDF files into the workspace or click to choose from your device.",
          "Use the up and down controls to arrange documents in the exact order you want.",
          "Click Merge PDFs. Your browser combines all pages locally and downloads the result.",
        ],
        whyTitle: "Why local browser merging matters",
        whyBody:
          `Traditional online PDF combiners upload contracts and statements to remote servers. ${SITE_NAME} runs pdf-lib inside your browser memory so files never leave your computer.`,
        faqs: [
          {
            q: "Are my PDF files uploaded to any server?",
            a: "No. Merging happens 100% locally inside your browser and works even offline once loaded.",
          },
          {
            q: "Does merging reduce text sharpness or image quality?",
            a: "No. Pages are copied losslessly at the PDF object level without re-rendering fonts or images.",
          },
        ],
      },
      zh: {
        title: "合并 PDF",
        shortDesc: "在浏览器本地将多份 PDF 按自定义顺序合并为一个文件，无需上传服务器。",
        seoTitle: "免费在线合并 PDF – 浏览器本地处理，隐私不上传",
        seoDescription:
          "完全在浏览器本地合并多份 PDF 文件，支持自由调整顺序，文件不经过任何云端服务器，安全且极速。",
        howToTitle: "如何安全地合并多份 PDF 文件",
        steps: [
          "将两份或更多 PDF 文件拖拽到上传区，或点击从电脑中选择。",
          "使用文件右侧的上移/下移按钮，调整每份文档在合并后的先后顺序。",
          "点击“立即合并”，浏览器在本地无损拼接页面并直接触发下载。",
        ],
        whyTitle: "为什么优先选择浏览器本地合并？",
        whyBody:
          `合并合同、对账单、报销发票时，将文件传到陌生云端存在隐私风险。${SITE_NAME} 直接在浏览器内存中完成拼接，文件全程不离开设备，且免去上传等待。`,
        faqs: [
          {
            q: "我的 PDF 文件会上传到服务器吗？",
            a: "不会。合并过程 100% 在你自己的浏览器内存中完成，断网也能正常使用。",
          },
          {
            q: "合并后的 PDF 会变模糊或错位吗？",
            a: "不会。底层采用无损页面拷贝，完整保留原始矢量文字与图片清晰度。",
          },
        ],
      },
    },
  },
  {
    slug: "split-pdf",
    mode: "local",
    icon: "split",
    accent: "text-emerald-600 bg-emerald-50 border-emerald-100",
    meta: {
      en: {
        title: "Split & Extract PDF",
        shortDesc: "Extract specific pages or page ranges (e.g., 1-3, 5) into a new PDF locally.",
        seoTitle: "Split PDF & Extract Pages Online Free – Local Browser Tool",
        seoDescription:
          "Extract selected pages or ranges from any PDF file privately inside your browser. Fast, lossless, and free.",
        howToTitle: "How to extract pages from a PDF",
        steps: [
          "Select or drop a PDF file to view its total page count automatically.",
          "Enter the page numbers or ranges you want to keep, such as 1-3, 5, 8-10.",
          "Click Extract Pages to generate and download a clean PDF with only those pages.",
        ],
        whyTitle: "Built for fast document trimming",
        whyBody:
          "Pulling a single invoice or signature page from a large PDF should not require uploading dozens of megabytes to a server. Local extraction finishes in a second.",
        faqs: [
          {
            q: "What page range syntax is supported?",
            a: "Use commas to separate selections and hyphens for ranges, for example: 1, 3-5, 9.",
          },
          {
            q: "Will my original PDF file be changed?",
            a: "No. The tool creates a brand-new PDF containing only the selected pages.",
          },
        ],
      },
      zh: {
        title: "拆分与提取 PDF",
        shortDesc: "按页码或页码区间（如 1-3, 5）精准提取所需页面，浏览器本地即时完成。",
        seoTitle: "免费在线拆分 PDF / 提取指定页面 – 本地极速处理",
        seoDescription:
          "输入页码范围即可在浏览器本地精准拆分或提取 PDF 页面，文件无需上传云端，适合快速抽取发票与合同签字页。",
        howToTitle: "如何提取 PDF 中的指定页面",
        steps: [
          "上传一份 PDF 文件，页面会自动识别并显示总页数。",
          "输入需要保留的页码或区间，例如：1-3, 5, 8-10。",
          "点击“提取选中页面”，立即在本地生成并下载新的 PDF 文档。",
        ],
        whyTitle: "适合大文件快速截取",
        whyBody:
          "从上百页的标书、年报或流水中抽出几页时，本地拆分直接读取目标页，无需把几十 MB 文件传到云端，秒级出结果。",
        faqs: [
          {
            q: "页码范围应该怎么填写？",
            a: "支持单页和区间混合输入，用英文逗号分隔，如 1, 3-5, 10。",
          },
          {
            q: "原文件会被修改或覆盖吗？",
            a: "不会。工具仅读取选中页面并另存为新文件，原文件不受任何影响。",
          },
        ],
      },
    },
  },
  {
    slug: "images-to-pdf",
    mode: "local",
    icon: "image",
    accent: "text-amber-600 bg-amber-50 border-amber-100",
    meta: {
      en: {
        title: "Images to PDF",
        shortDesc: "Convert JPG, PNG, and WebP photos or scans into a neat A4 or fit-to-image PDF.",
        seoTitle: "Convert JPG, PNG & WebP Images to PDF Online Free – No Upload",
        seoDescription:
          "Turn multiple JPG, PNG, or WebP images into a single clean PDF document directly in your browser with A4 or original sizing.",
        howToTitle: "How to convert photos and scans into a PDF",
        steps: [
          "Upload one or multiple JPG, PNG, or WebP images such as receipts, scans, or slides.",
          "Choose Standard A4 Portrait with margins or Fit to Original Image Size.",
          "Reorder images if needed and click Create PDF to download instantly.",
        ],
        whyTitle: "Clean formatting for receipts and scans",
        whyBody:
          "Converting loose photos into a unified A4 PDF ensures predictable printing while keeping receipts and personal documents strictly on your device.",
        faqs: [
          {
            q: "Which image formats are supported?",
            a: "JPG, JPEG, PNG, and WebP are supported natively inside the browser, including automatic EXIF orientation correction.",
          },
          {
            q: "When should I choose A4 vs. Fit to Image?",
            a: "Pick A4 for printing and formal filing; pick Fit to Image for long screenshots or digital viewing.",
          },
        ],
      },
      zh: {
        title: "图片转 PDF",
        shortDesc: "批量将 JPG / PNG / WebP 照片或扫描件合成为规整的 A4 或原图尺寸 PDF。",
        seoTitle: "免费在线图片转 PDF（JPG/PNG/WebP 合并 PDF）– 隐私本地生成",
        seoDescription:
          "在浏览器本地将多张 JPG、PNG、WebP 图片合成为一份 PDF 文档，自动纠正手机竖拍方向，支持标准 A4 与原图自适应尺寸。",
        howToTitle: "如何将多张图片合成为一份 PDF",
        steps: [
          "拖入或选择一张或多张 JPG / PNG / WebP 图片（发票照片、证件扫描件等）。",
          "选择页面尺寸：标准 A4 纸张（适合打印）或按原图尺寸自适应。",
          "调整顺序后点击“生成 PDF”，文件立即在本地合成并下载。",
        ],
        whyTitle: "票据归档与证件发送更规范",
        whyBody:
          "把散图在本地转成统一 A4 尺寸的 PDF，既方便打印装订，又避免身份证、营业执照等敏感图片上传到第三方服务器。",
        faqs: [
          {
            q: "支持哪些图片格式？",
            a: "原生支持 JPG、JPEG、PNG 和 WebP 格式，并自动识别手机拍照的 EXIF 旋转方向。",
          },
          {
            q: "A4 模式和自适应原图模式怎么选？",
            a: "报销打印选标准 A4；长截图或画册展示选自适应原图尺寸。",
          },
        ],
      },
    },
  },
  {
    slug: "watermark-pdf",
    mode: "local",
    icon: "stamp",
    accent: "text-purple-600 bg-purple-50 border-purple-100",
    meta: {
      en: {
        title: "Watermark & Rotate PDF",
        shortDesc: "Stamp custom diagonal text watermarks (including CJK/Unicode) or rotate pages by 90°/180° locally.",
        seoTitle: "Add Text Watermark & Rotate PDF Online Free – Local Tool",
        seoDescription:
          "Stamp confidential, draft, or multilingual text watermarks onto every PDF page and rotate sideways scans directly in your browser.",
        howToTitle: "How to watermark or rotate a PDF",
        steps: [
          "Drop your PDF document into the workspace.",
          "Enter optional watermark text (English, CJK, or symbols), adjust opacity, or choose a rotation angle.",
          "Click Apply & Download to save the updated PDF immediately.",
        ],
        whyTitle: "Protect drafts and fix crooked scans",
        whyBody:
          "Mark proposals as DRAFT or CONFIDENTIAL before sharing and fix sideways scans locally without installing desktop PDF editors.",
        faqs: [
          {
            q: "Can I only rotate pages without adding a watermark?",
            a: "Yes. Leave the watermark text empty and pick 90°, 180°, or 270° rotation.",
          },
          {
            q: "Are Chinese or non-English watermarks supported?",
            a: "Yes. ASCII text renders with crisp built-in vector fonts, while Chinese and other Unicode characters are rendered locally via browser Canvas with zero font-bundle downloads.",
          },
        ],
      },
      zh: {
        title: "PDF 加水印 / 旋转",
        shortDesc: "为每页添加自定义中文/英文斜向文字水印，或批量旋转页面方向。",
        seoTitle: "免费在线 PDF 加水印与页面旋转（支持中文水印）– 浏览器本地处理",
        seoDescription:
          "在浏览器本地给 PDF 批量添加中文或英文斜向文字水印，或将倒置、横向扫描页旋转 90°/180°/270°，文件不上传服务器。",
        howToTitle: "如何给 PDF 加水印或批量旋转页面",
        steps: [
          "上传需要处理的 PDF 文件。",
          "按需输入中文或英文水印（如“内部机密”“CONFIDENTIAL”）、调节透明度，或选择页面旋转角度。",
          "点击“应用并下载”，本地即时处理完成。",
        ],
        whyTitle: "外发防盗与扫描件纠偏一步到位",
        whyBody:
          "对外发送方案前打上草稿或保密水印，或把扫歪了的 PDF 一键扶正，全程本地处理，无需安装大型桌面软件。",
        faqs: [
          {
            q: "只旋转页面、不加水印可以吗？",
            a: "可以。将水印文字留空，直接选择 90°、180° 或 270° 旋转即可。",
          },
          {
            q: "支持中文或特殊符号水印吗？",
            a: "支持。英文/数字自动采用内置矢量字体保持锐利，中文与各类符号通过浏览器 Canvas 本地离屏渲染嵌入，无需额外下载十几 MB 的字体包。",
          },
        ],
      },
    },
  },
  {
    slug: "office-to-pdf",
    mode: "server",
    icon: "fileText",
    accent: "text-indigo-600 bg-indigo-50 border-indigo-100",
    meta: {
      en: {
        title: "Word / Excel / PPT to PDF",
        shortDesc: "High-fidelity Office to PDF conversion powered by a Gotenberg LibreOffice backend.",
        seoTitle: "Convert Word, Excel & PowerPoint to PDF – Gotenberg Engine",
        seoDescription:
          "Convert DOCX, XLSX, PPTX, and ODT files into print-ready PDFs via our isolated Gotenberg conversion engine.",
        howToTitle: "How server-side Office conversion works",
        steps: [
          `Upload a Word (.docx/.doc), Excel (.xlsx/.xls), or PowerPoint (.pptx/.ppt) file up to ${MAX_OFFICE_MB} MB.`,
          "The file is converted inside an isolated stateless Gotenberg LibreOffice container.",
          "The rendered PDF streams back to your browser and temporary container files are discarded immediately.",
        ],
        whyTitle: "Why Office conversion uses Gotenberg",
        whyBody:
          "Accurately laying out Word tables, Excel formulas, and slides requires a full LibreOffice engine. Routing only heavy tasks to a rate-limited Gotenberg container keeps quality high and server costs low.",
        faqs: [
          {
            q: "Are my uploaded Office files stored on the server?",
            a: "No. Gotenberg is stateless and deletes temporary files immediately after returning the PDF.",
          },
          {
            q: "Why is there a daily free quota?",
            a: "Headless LibreOffice consumes dedicated CPU and RAM; daily quotas prevent automated abuse.",
          },
        ],
      },
      zh: {
        title: "Word / Excel / PPT 转 PDF",
        shortDesc: "基于 Gotenberg + LibreOffice 引擎的高保真办公文档转 PDF 服务。",
        seoTitle: "在线 Word / Excel / PPT 转 PDF – 高保真排版引擎",
        seoDescription:
          "支持将 DOCX、XLSX、PPTX 等办公文档高保真转换为标准 PDF，采用隔离式 Gotenberg v9 容器实时渲染。",
        howToTitle: "办公文档转 PDF 处理流程",
        steps: [
          `选择一份 Word（.docx/.doc）、Excel（.xlsx/.xls）或 PPT（.pptx/.ppt）文件（${MAX_OFFICE_MB} MB 以内）。`,
          "文件经加密通道送入隔离的 Gotenberg LibreOffice 引擎实时渲染。",
          "生成的 PDF 直接返回浏览器下载，服务器不留存任何用户文档。",
        ],
        whyTitle: "为什么这类转换需要后台引擎？",
        whyBody:
          "纯浏览器无法准确还原 Word 复杂表格与 Excel 分页，采用“轻操作本地跑、重转换走 Gotenberg 后台”的混合架构可兼顾效果与成本。",
        faqs: [
          {
            q: "上传的办公文件会被服务器保存吗？",
            a: "不会。Gotenberg 为无状态容器，转换返回后立即销毁临时文件。",
          },
          {
            q: "为什么后台转换设有每日免费额度？",
            a: "服务端运行办公引擎消耗真实算力，合理限额可防止爬虫恶意刷接口。",
          },
        ],
      },
    },
  },
  {
    slug: "html-to-pdf",
    mode: "server",
    icon: "globe",
    accent: "text-rose-600 bg-rose-50 border-rose-100",
    meta: {
      en: {
        title: "Webpage / HTML to PDF",
        shortDesc: "Render public URLs or custom HTML code into pixel-accurate PDFs via Chromium.",
        seoTitle: "Convert Webpage URL or HTML to PDF Online – Chromium Engine",
        seoDescription:
          "Capture any public webpage or custom HTML/CSS into crisp PDFs powered by Gotenberg headless Chromium.",
        howToTitle: "How to convert a webpage or HTML snippet to PDF",
        steps: [
          "Choose Public URL mode or Raw HTML mode.",
          "Select paper size (A4 or US Letter), background graphics, and page orientation.",
          "Click Generate PDF to render via headless Chromium and download.",
        ],
        whyTitle: "Pixel-accurate modern CSS rendering",
        whyBody:
          "Gotenberg renders Flexbox, Grid, web fonts, and SVG inside real headless Chromium while our API gateway blocks private/internal IPs against SSRF.",
        faqs: [
          {
            q: "Can I convert pages behind a login wall?",
            a: "URL mode only fetches public pages. For private templates, paste the markup into Raw HTML mode.",
          },
          {
            q: "How do you prevent SSRF abuse?",
            a: "Every URL is validated to block localhost, private IPv4/IPv6 ranges, and cloud metadata endpoints.",
          },
        ],
      },
      zh: {
        title: "网页 / HTML 转 PDF",
        shortDesc: "输入公开网址或粘贴 HTML 代码，由 Gotenberg 无头 Chromium 精准渲染为 PDF。",
        seoTitle: "在线网页 URL / HTML 转 PDF – Chromium 精准还原样式",
        seoDescription:
          "支持将任意公开网页或自定义 HTML/CSS 转换为排版规整的 PDF，内置防 SSRF 安全校验。",
        howToTitle: "如何将网页或 HTML 代码转为 PDF",
        steps: [
          "选择“公开网址（URL）”或“自定义 HTML 代码”模式。",
          "选择纸张尺寸（A4 / Letter）、是否保留背景图形以及横纵向排版。",
          "点击“生成 PDF”，后台 Chromium 引擎渲染完成后自动下载。",
        ],
        whyTitle: "现代 CSS 与报表模板的理想渲染方案",
        whyBody:
          "基于真实无头 Chromium 的 Gotenberg 引擎完整支持现代 CSS 布局，同时网关层自动拦截内网地址保障服务安全。",
        faqs: [
          {
            q: "支持转换需要登录的网页吗？",
            a: "URL 模式仅抓取公开网页；内部报表或发票模板建议直接粘贴到 HTML 代码模式渲染。",
          },
          {
            q: "背景颜色和图片会保留吗？",
            a: "默认已勾选“打印背景图形”，确保网页色块与表格底纹完整呈现。",
          },
        ],
      },
    },
  },
];

export function getToolBySlug(slug: string): ToolConfig | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
