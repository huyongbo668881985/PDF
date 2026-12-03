import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale, SITE_NAME, SITE_URL } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const isZh = locale === "zh";
  const title = `${isZh ? "隐私政策" : "Privacy Policy"} | ${SITE_NAME}`;
  const description = isZh
    ? `${SITE_NAME} 隐私政策：浏览器本地 PDF 工具零上传，云端转换无状态即时销毁，Cookie 与广告说明。`
    : `${SITE_NAME} Privacy Policy: zero-upload browser-local PDF processing, stateless cloud conversion, and cookie disclosures.`;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/privacy`,
      languages: {
        en: `${SITE_URL}/en/privacy`,
        zh: `${SITE_URL}/zh/privacy`,
        "x-default": `${SITE_URL}/en/privacy`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/privacy`,
      siteName: SITE_NAME,
      type: "website",
      locale: isZh ? "zh_CN" : "en_US",
      images: [{ url: `${SITE_URL}/og.png`, width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE_URL}/og.png`],
    },
  };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const isZh = locale === "zh";

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">
        {isZh ? "隐私政策" : "Privacy Policy"}
      </h1>
      <p className="mt-2 text-xs text-slate-400">
        {isZh ? "最后更新：2026 年 12 月" : "Last updated: December 2026"}
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-base font-bold text-slate-900">
            {isZh ? "1. 浏览器本地工具（零上传）" : "1. Browser-Local Tools (Zero Upload)"}
          </h2>
          <p className="mt-2">
            {isZh
              ? `${SITE_NAME} 的合并 PDF、拆分 PDF、图片转 PDF 与水印/旋转工具均在您的浏览器本地内存中执行。您的文件不会被传输至任何服务器，也不会被记录或备份。`
              : `Our Merge PDF, Split PDF, Images to PDF, and Watermark/Rotate tools run strictly inside your browser memory. Files are never uploaded, logged, or stored on any remote server.`}
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-slate-900">
            {isZh ? "2. 云端转换引擎（无状态即时销毁）" : "2. Cloud Conversion Engine (Stateless Processing)"}
          </h2>
          <p className="mt-2">
            {isZh
              ? "当您使用 Word/Excel/PPT 转 PDF 或网页转 PDF 时，文件或网址会通过 HTTPS 加密发送至隔离的 Gotenberg 渲染容器。PDF 返回给您后，临时文件会立即从容器中删除，我们不会保留任何文档副本。"
              : "When you use Office to PDF or Webpage/HTML to PDF, submitted files or URLs are transmitted over HTTPS to an isolated Gotenberg container. Temporary files are discarded immediately after returning the PDF."}
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-slate-900">
            {isZh ? "3. Cookie 与第三方广告（Google AdSense）" : "3. Cookies & Third-Party Advertising (Google AdSense)"}
          </h2>
          <p className="mt-2">
            {isZh
              ? "本站使用轻量 Cookie（如 NEXT_LOCALE）记住您的语言偏好。若本站启用 Google AdSense 广告服务，Google 及其合作伙伴可能会使用 Cookie 根据您访问本站或其他网站的记录向您展示相关广告。您可以随时在 Google 广告设置中关闭个性化广告。"
              : "We use a lightweight preference cookie (NEXT_LOCALE) to remember your chosen language. When Google AdSense is enabled, Google and third-party vendors may use cookies to serve ads based on your prior visits to this or other websites. You can opt out of personalized advertising in Google Ads Settings."}
          </p>
        </section>
      </div>
    </article>
  );
}
