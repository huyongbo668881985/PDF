import Script from "next/script";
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

  const adsenseScriptSrc = process.env.NEXT_PUBLIC_ADSENSE_SCRIPT_URL;

  return (
    <html lang={locale}>
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        {adsenseScriptSrc ? (
          <Script
            async
            src={adsenseScriptSrc}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        ) : null}
        <Navbar locale={locale} />
        <main className="flex-1">{children}</main>
        <Footer locale={locale} />
      </body>
    </html>
  );
}
