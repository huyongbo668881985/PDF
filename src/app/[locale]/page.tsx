import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ShieldCheck, Server } from "lucide-react";
import { isValidLocale, SITE_NAME, SITE_URL, TOOLS, UI_DICT } from "@/lib/i18n";
import { ToolIcon } from "@/components/ToolIcon";
import { AdSlot } from "@/components/AdSlot";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const t = UI_DICT[locale];
  const title = `${SITE_NAME} – ${t.heroTitle}`;
  const description = t.heroSubtitle;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}`,
      languages: {
        en: `${SITE_URL}/en`,
        zh: `${SITE_URL}/zh`,
        "x-default": `${SITE_URL}/en`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}`,
      siteName: SITE_NAME,
      type: "website",
      locale: locale === "zh" ? "zh_CN" : "en_US",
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

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const t = UI_DICT[locale];
  const localTools = TOOLS.filter((tool) => tool.mode === "local");
  const serverTools = TOOLS.filter((tool) => tool.mode === "server");

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_URL}/${locale}`,
      inLanguage: locale,
      description: t.heroSubtitle,
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      url: `${SITE_URL}/${locale}`,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      {/* Hero */}
      <section className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          {t.heroTag}
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          {t.heroTitle}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
          {t.heroSubtitle}
        </p>
      </section>

      <AdSlot locale={locale} className="my-8" />

      {/* Local Tools Section */}
      <section className="mt-10">
        <div className="mb-5 flex flex-col gap-1">
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            {t.localSectionTitle}
          </h2>
          <p className="text-sm text-slate-600">{t.localSectionDesc}</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {localTools.map((tool) => {
            const meta = tool.meta[locale];
            return (
              <Link
                key={tool.slug}
                href={`/${locale}/tools/${tool.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${tool.accent}`}
                  >
                    <ToolIcon name={tool.icon} className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-blue-600">
                    {meta.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {meta.shortDesc}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between text-xs font-semibold text-blue-600">
                  <span>{t.openTool}</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Server Gotenberg Tools Section */}
      <section className="mt-14">
        <div className="mb-5 flex flex-col gap-1">
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <Server className="h-5 w-5 text-indigo-600" />
            {t.serverSectionTitle}
          </h2>
          <p className="text-sm text-slate-600">{t.serverSectionDesc}</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {serverTools.map((tool) => {
            const meta = tool.meta[locale];
            return (
              <Link
                key={tool.slug}
                href={`/${locale}/tools/${tool.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${tool.accent}`}
                    >
                      <ToolIcon name={tool.icon} className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                      {t.badgeServer}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-indigo-600">
                    {meta.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {meta.shortDesc}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between text-xs font-semibold text-indigo-600">
                  <span>{t.openTool}</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <AdSlot
        locale={locale}
        slotId={process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM}
        className="mt-12"
      />
    </div>
  );
}
