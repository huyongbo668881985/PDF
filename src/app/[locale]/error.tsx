"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  const isZh = pathname?.startsWith("/zh");

  useEffect(() => {
    console.error("Localized page error:", error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
        {isZh ? "页面加载出错了" : "Something went wrong"}
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        {isZh
          ? "渲染当前页面时发生意外错误，您可以重试或返回工具首页。"
          : "An unexpected error occurred while rendering this page. You can retry or return home."}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <RotateCcw className="h-4 w-4" />
          {isZh ? "重试" : "Try again"}
        </button>
        <Link
          href={isZh ? "/zh" : "/en"}
          className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-500 hover:text-blue-600"
        >
          {isZh ? "返回首页" : "Back to Home"}
        </Link>
      </div>
    </div>
  );
}
