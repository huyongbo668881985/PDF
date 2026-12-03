"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FileStack, Globe } from "lucide-react";
import { Locale, SITE_NAME, UI_DICT } from "@/lib/i18n";

export function Navbar({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const router = useRouter();
  const t = UI_DICT[locale];
  const otherLocale: Locale = locale === "en" ? "zh" : "en";

  const handleSwitchLocale = () => {
    // 记住用户手动选择的语言（365 天）
    document.cookie = `NEXT_LOCALE=${otherLocale}; path=/; max-age=31536000; SameSite=Lax`;
    const newPath = pathname.replace(new RegExp(`^/${locale}(?=/|$)`), `/${otherLocale}`);
    const search = typeof window !== "undefined" ? window.location.search : "";
    router.push(`${newPath || `/${otherLocale}`}${search}`);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href={`/${locale}`}
          className="flex items-center gap-2.5 font-semibold text-slate-900"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <FileStack className="h-5 w-5" />
          </span>
          <span className="text-lg tracking-tight">{SITE_NAME}</span>
        </Link>

        <nav className="flex items-center gap-5 text-sm font-medium text-slate-600">
          <Link href={`/${locale}`} className="transition hover:text-blue-600">
            {t.navTools}
          </Link>
          <Link
            href={`/${locale}/privacy`}
            className="hidden transition hover:text-blue-600 sm:inline"
          >
            {t.navPrivacy}
          </Link>
          <Link
            href={`/${locale}/terms`}
            className="hidden transition hover:text-blue-600 sm:inline"
          >
            {t.navTerms}
          </Link>

          <button
            type="button"
            onClick={handleSwitchLocale}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-500 hover:text-blue-600"
            aria-label={locale === "zh" ? "切换到英文" : "Switch to Chinese"}
          >
            <Globe className="h-3.5 w-3.5" />
            {t.langSwitchLabel}
          </button>
        </nav>
      </div>
    </header>
  );
}
