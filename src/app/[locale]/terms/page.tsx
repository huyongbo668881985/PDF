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
  const title = `${isZh ? "服务条款" : "Terms of Service"} | ${SITE_NAME}`;
  const description = isZh
    ? `${SITE_NAME} 服务条款：合理使用规范、每日限流说明、文档版权及免责声明。`
    : `${SITE_NAME} Terms of Service: fair use policy, rate limits, document ownership, and disclaimers.`;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/terms`,
      languages: {
        en: `${SITE_URL}/en/terms`,
        zh: `${SITE_URL}/zh/terms`,
        "x-default": `${SITE_URL}/en/terms`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/terms`,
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

export default async function TermsPage({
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
        {isZh ? "服务条款" : "Terms of Service"}
      </h1>
      <p className="mt-2 text-xs text-slate-400">
        {isZh ? "最后更新：2026 年 12 月" : "Last updated: December 2026"}
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-base font-bold text-slate-900">
            {isZh ? "1. 合理使用与频率限制" : "1. Fair Use & Rate Limits"}
          </h2>
          <p className="mt-2">
            {isZh
              ? `${SITE_NAME} 面向个人与企业提供便捷的在线 PDF 工具。您不得利用自动化脚本恶意刷取云端转换接口，也不得尝试探测或攻击服务器内网地址。`
              : `${SITE_NAME} provides online PDF utilities for lawful personal and business use. You agree not to abuse cloud conversion endpoints with automated scraping, denial-of-service loads, or internal network probing.`}
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-slate-900">
            {isZh ? "2. 文档版权与免责声明" : "2. Content Responsibility & Disclaimer"}
          </h2>
          <p className="mt-2">
            {isZh
              ? "您对所处理的文档内容拥有完整所有权并承担合法性责任。本工具按“现状”提供，请在提交正式合同或财务申报前自行核对生成的 PDF 文件内容。"
              : "You retain full ownership and legal responsibility for all documents you process. The service is provided 'as is' without warranties; please review generated PDFs before formal legal or financial submission."}
          </p>
        </section>
      </div>
    </article>
  );
}
