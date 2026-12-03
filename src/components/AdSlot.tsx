"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { Locale, UI_DICT } from "@/lib/i18n";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdSlotProps {
  locale: Locale;
  slotId?: string;
  className?: string;
  minHeightClass?: string;
}

export function AdSlot({
  locale,
  slotId,
  className = "",
  minHeightClass = "min-h-[100px] sm:min-h-[120px]",
}: AdSlotProps) {
  const pathname = usePathname();
  const insRef = useRef<HTMLModElement>(null);
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  const resolvedSlot = slotId || process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP;

  useEffect(() => {
    if (!clientId || !resolvedSlot) return;
    const el = insRef.current;
    if (!el) return;
    if (el.dataset.adsbygoogleStatus || el.dataset.adPushed === "1") {
      return;
    }

    el.dataset.adPushed = "1";
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // 忽略广告拦截器导致的 push 异常
    }
  }, [clientId, resolvedSlot, pathname]);

  if (!clientId || !resolvedSlot) {
    // 生产环境未配置 AdSense 时静默隐藏，开发环境显示布局占位提示
    if (process.env.NODE_ENV === "production") {
      return null;
    }
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-100/70 px-4 py-6 text-center text-xs text-slate-500 ${className}`}
      >
        {UI_DICT[locale].adPlaceholderLabel}
      </div>
    );
  }

  return (
    <aside
      aria-label={UI_DICT[locale].adLabel}
      className={`overflow-hidden rounded-xl border border-slate-100 bg-white ${className}`}
    >
      <p className="border-b border-slate-100 bg-slate-50/70 px-3 py-1 text-center text-[11px] font-medium tracking-wide text-slate-400">
        {UI_DICT[locale].adLabel}
      </p>
      <div
        key={`${pathname}-${resolvedSlot}`}
        className={`flex items-center justify-center ${minHeightClass}`}
      >
        <ins
          ref={insRef}
          className="adsbygoogle block w-full"
          style={{ display: "block" }}
          data-ad-client={clientId}
          data-ad-slot={resolvedSlot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
