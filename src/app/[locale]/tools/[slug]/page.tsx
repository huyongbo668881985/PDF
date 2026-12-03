import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck, Server } from "lucide-react";
import {
  getToolBySlug,
  isValidLocale,
  LOCALES,
  SITE_NAME,
  SITE_URL,
  TOOLS,
  UI_DICT,
} from "@/lib/i18n";
import { AdSlot } from "@/components/AdSlot";

function WorkbenchLoading() {
  return (
    <div className="space-y-4 py-8" aria-busy="true">
      <div className="h-36 animate-pulse rounded-2xl bg-slate-100" />
      <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
    </div>
  );
}

// 按工具 slug 动态拆包加载，避免服务端工具页下发 pdf-lib 等本地处理依赖
const MergePdfTool = dynamic(
  () => import("@/components/tools/MergePdfTool").then((m) => m.MergePdfTool),
  { loading: () => <WorkbenchLoading /> }
);
const SplitPdfTool = dynamic(
  () => import("@/components/tools/SplitPdfTool").then((m) => m.SplitPdfTool),
  { loading: () => <WorkbenchLoading /> }
);
const ImagesToPdfTool = dynamic(
  () => import("@/components/tools/ImagesToPdfTool").then((m) => m.ImagesToPdfTool),
  { loading: () => <WorkbenchLoading /> }
);
const WatermarkPdfTool = dynamic(
  () => import("@/components/tools/WatermarkPdfTool").then((m) => m.WatermarkPdfTool),
  { loading: () => <WorkbenchLoading /> }
);
const OfficeToPdfTool = dynamic(
  () => import("@/components/tools/OfficeToPdfTool").then((m) => m.OfficeToPdfTool),
  { loading: () => <WorkbenchLoading /> }
);
const HtmlToPdfTool = dynamic(
  () => import("@/components/tools/HtmlToPdfTool").then((m) => m.HtmlToPdfTool),
  { loading: () => <WorkbenchLoading /> }
);

export function generateStaticParams() {
  const params: { locale: string; slug: string }[] = [];
  for (const locale of LOCALES) {
    for (const tool of TOOLS) {
      params.push({ locale, slug: tool.slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) return {};
  const tool = getToolBySlug(slug);
  if (!tool) return {};
  const meta = tool.meta[locale];
  const fullTitle = `${meta.seoTitle} | ${SITE_NAME}`;

  return {
    title: fullTitle,
    description: meta.seoDescription,
    alternates: {
      canonical: `${SITE_URL}/${locale}/tools/${tool.slug}`,
      languages: {
        en: `${SITE_URL}/en/tools/${tool.slug}`,
        zh: `${SITE_URL}/zh/tools/${tool.slug}`,
        "x-default": `${SITE_URL}/en/tools/${tool.slug}`,
      },
    },
    openGraph: {
      title: fullTitle,
      description: meta.seoDescription,
      url: `${SITE_URL}/${locale}/tools/${tool.slug}`,
      siteName: SITE_NAME,
      type: "website",
      locale: locale === "zh" ? "zh_CN" : "en_US",
      images: [{ url: `${SITE_URL}/og.png`, width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: meta.seoDescription,
      images: [`${SITE_URL}/og.png`],
    },
  };
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();

  const tool = getToolBySlug(slug);
  if (!tool) notFound();

  const meta = tool.meta[locale];
  const t = UI_DICT[locale];

  const renderWorkbench = () => {
    switch (tool.slug) {
      case "merge-pdf":
        return <MergePdfTool locale={locale} />;
      case "split-pdf":
        return <SplitPdfTool locale={locale} />;
      case "images-to-pdf":
        return <ImagesToPdfTool locale={locale} />;
      case "watermark-pdf":
        return <WatermarkPdfTool locale={locale} />;
      case "office-to-pdf":
        return <OfficeToPdfTool locale={locale} />;
      case "html-to-pdf":
        return <HtmlToPdfTool locale={locale} />;
    }
  };

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: meta.title,
      description: meta.seoDescription,
      url: `${SITE_URL}/${locale}/tools/${tool.slug}`,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      inLanguage: locale,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: meta.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.a,
        },
      })),
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <Link
        href={`/${locale}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-blue-600"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.backHome}
      </Link>

      <div className="mt-5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            tool.mode === "local"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-indigo-50 text-indigo-700"
          }`}
        >
          {tool.mode === "local" ? (
            <ShieldCheck className="h-3.5 w-3.5" />
          ) : (
            <Server className="h-3.5 w-3.5" />
          )}
          {tool.mode === "local" ? t.badgeLocal : t.badgeServer}
        </span>

        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{meta.title}</h1>
        <p className="mt-2 text-base text-slate-600">{meta.shortDesc}</p>
      </div>

      {/* Interactive Workbench */}
      <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {renderWorkbench()}
      </section>

      <AdSlot locale={locale} className="my-8" />

      {/* SEO & AdSense Original Guide Section */}
      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">{meta.howToTitle}</h2>
          <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-slate-600">
            {meta.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">{meta.whyTitle}</h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-600">{meta.whyBody}</p>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">
          {locale === "zh" ? "常见问题" : "Frequently Asked Questions"}
        </h2>
        <div className="mt-4 divide-y divide-slate-100">
          {meta.faqs.map((faq, idx) => (
            <div key={idx} className="py-4 first:pt-0 last:pb-0">
              <h3 className="text-sm font-semibold text-slate-900">{faq.q}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      <AdSlot
        locale={locale}
        slotId={process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM}
        className="mt-8"
      />
    </div>
  );
}
