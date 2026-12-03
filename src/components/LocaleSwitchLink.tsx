"use client";

import Link from "next/link";
import type { Locale } from "@/lib/i18n";

export function LocaleSwitchLink({
  targetLocale,
  href,
  className,
  children,
}: {
  targetLocale: Locale;
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const handleClick = () => {
    document.cookie = `NEXT_LOCALE=${targetLocale}; path=/; max-age=31536000; SameSite=Lax`;
  };

  return (
    <Link href={href} onClick={handleClick} className={className}>
      {children}
    </Link>
  );
}
