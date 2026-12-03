import { notFound } from "next/navigation";
import { isValidLocale, LOCALES } from "@/lib/i18n";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import "../globals.css";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const adsenseClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim();
  const adsenseScriptSrc =
    process.env.NEXT_PUBLIC_ADSENSE_SCRIPT_URL?.trim() ||
    (adsenseClientId
      ? `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClientId)}`
      : "");

  return (
    <html lang={locale === "zh" ? "zh-CN" : "en"}>
      <head>
        {adsenseClientId ? <meta name="google-adsense-account" content={adsenseClientId} /> : null}
        {adsenseScriptSrc ? <script async src={adsenseScriptSrc} crossOrigin="anonymous" /> : null}
      </head>
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <Navbar locale={locale} />
        <main className="flex-1">{children}</main>
        <Footer locale={locale} />
      </body>
    </html>
  );
}
