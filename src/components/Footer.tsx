import Link from "next/link";
import { Locale, SITE_NAME, UI_DICT } from "@/lib/i18n";
import { LocaleSwitchLink } from "@/components/LocaleSwitchLink";

export function Footer({ locale }: { locale: Locale }) {
  const t = UI_DICT[locale];
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="max-w-md space-y-2">
          <p className="text-base font-semibold text-slate-900">{SITE_NAME}</p>
          <p className="text-sm leading-relaxed text-slate-500">{t.footerDesc}</p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
          <Link href={`/${locale}`} className="hover:text-blue-600">
            {t.navTools}
          </Link>
          <Link href={`/${locale}/privacy`} className="hover:text-blue-600">
            {t.navPrivacy}
          </Link>
          <Link href={`/${locale}/terms`} className="hover:text-blue-600">
            {t.navTerms}
          </Link>
          <LocaleSwitchLink targetLocale="en" href="/en" className="hover:text-blue-600">
            English
          </LocaleSwitchLink>
          <LocaleSwitchLink targetLocale="zh" href="/zh" className="hover:text-blue-600">
            简体中文
          </LocaleSwitchLink>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">
        © {year} {SITE_NAME}. {t.footerRights}
      </div>
    </footer>
  );
}
