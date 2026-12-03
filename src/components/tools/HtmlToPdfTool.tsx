"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Download, Loader2, Server } from "lucide-react";
import { formatApiError, formatDailyQuotaNote, Locale, UI_DICT } from "@/lib/i18n";
import { downloadBlob } from "@/lib/download";
import { StatusBanner } from "@/components/StatusBanner";

const SAMPLE_HTML = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: system-ui, sans-serif; padding: 32px; color: #0f172a; }
      h1 { color: #1d4ed8; margin-bottom: 8px; }
      table { width: 100%; border-collapse: collapse; margin-top: 20px; }
      th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
      th { background: #f1f5f9; }
    </style>
  </head>
  <body>
    <h1>Sample Invoice #2026-001</h1>
    <p>Generated cleanly with headless Chromium via Gotenberg.</p>
    <table>
      <thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead>
      <tbody>
        <tr><td>Consulting Service</td><td>1</td><td>$500.00</td></tr>
      </tbody>
    </table>
  </body>
</html>`;

export function HtmlToPdfTool({ locale }: { locale: Locale }) {
  const isZh = locale === "zh";
  const t = UI_DICT[locale];
  const [mode, setMode] = useState<"url" | "html">("url");
  const [targetUrl, setTargetUrl] = useState("https://example.com");
  const [html, setHtml] = useState(SAMPLE_HTML);
  const [paperFormat, setPaperFormat] = useState<"A4" | "Letter">("A4");
  const [landscape, setLandscape] = useState(false);
  const [printBackground, setPrintBackground] = useState(true);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [dailyLimit, setDailyLimit] = useState<number>(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => {
        setConfigured(Boolean(d.gotenbergConfigured));
        if (typeof d.dailyLimit === "number" && Number.isFinite(d.dailyLimit)) {
          setDailyLimit(d.dailyLimit);
        }
      })
      .catch(() => setConfigured(false));
  }, []);

  const handleGenerate = async () => {
    setBusy(true);
    setError(null);
    setDoneMsg(null);
    try {
      const res = await fetch("/api/convert/html", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          targetUrl,
          html,
          paperFormat,
          landscape,
          printBackground,
        }),
      });

      if (!res.ok) {
        if (res.status === 413) {
          setError(formatApiError(locale, "PAYLOAD_TOO_LARGE", { maxOfficeMb: 2, status: 413 }));
          return;
        }
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          message?: string;
          limit?: number;
          reasonCode?: string;
        };
        setError(
          formatApiError(locale, data.error, {
            dailyLimit: typeof data.limit === "number" ? data.limit : dailyLimit,
            maxOfficeMb: 2,
            reasonCode: data.reasonCode,
            status: res.status,
            fallbackMessage: data.message,
          })
        );
        return;
      }

      const blob = await res.blob();
      downloadBlob(blob, `rendered-${Date.now()}.pdf`);

      const remaining = res.headers.get("X-Quota-Remaining");
      setDoneMsg(
        isZh
          ? `PDF 生成成功，已开始下载。今日剩余免费云端次数：${remaining ?? "-"}`
          : `PDF generated. Remaining free cloud quota today: ${remaining ?? "-"}`
      );
    } catch {
      setError(isZh ? "网络请求失败，请稍后重试。" : "Network error. Please retry.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {configured === false && (
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p className="font-semibold">{t.serverNotConfiguredTitle}</p>
            <p className="text-xs leading-relaxed text-amber-800">{t.serverNotConfiguredDesc}</p>
          </div>
        </div>
      )}

      <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setMode("url")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            mode === "url" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
          }`}
        >
          {isZh ? "公开网址 (URL)" : "Public URL"}
        </button>
        <button
          type="button"
          onClick={() => setMode("html")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            mode === "html" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
          }`}
        >
          {isZh ? "HTML 代码" : "Raw HTML"}
        </button>
      </div>

      {mode === "url" ? (
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-slate-700">
            {isZh ? "输入公开网页地址" : "Enter Public Webpage URL"}
          </label>
          <input
            type="url"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://example.com"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm focus:border-rose-500 focus:outline-none"
          />
        </div>
      ) : (
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-slate-700">
            {isZh ? "粘贴 HTML / CSS 源码" : "Paste HTML / CSS Source"}
          </label>
          <textarea
            rows={10}
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white p-3.5 font-mono text-xs focus:border-rose-500 focus:outline-none"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-6 rounded-xl border border-slate-200 bg-white p-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-700">{isZh ? "纸张：" : "Paper:"}</span>
          {(["A4", "Letter"] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setPaperFormat(fmt)}
              className={`rounded-md border px-3 py-1 text-xs font-semibold ${
                paperFormat === fmt
                  ? "border-rose-500 bg-rose-50 text-rose-700"
                  : "border-slate-200 text-slate-600"
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-slate-700">
          <input
            type="checkbox"
            checked={landscape}
            onChange={(e) => setLandscape(e.target.checked)}
            className="rounded accent-rose-600"
          />
          {isZh ? "横向排版" : "Landscape"}
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-slate-700">
          <input
            type="checkbox"
            checked={printBackground}
            onChange={(e) => setPrintBackground(e.target.checked)}
            className="rounded accent-rose-600"
          />
          {isZh ? "打印背景色与图片" : "Print backgrounds"}
        </label>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Server className="h-4 w-4 text-rose-500" />
        <span>{formatDailyQuotaNote(locale, dailyLimit)}</span>
      </div>

      <StatusBanner error={error} doneMsg={doneMsg} />

      <button
        type="button"
        onClick={handleGenerate}
        disabled={busy || configured !== true}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {isZh ? "Chromium 正在渲染..." : "Rendering with Chromium..."}
          </>
        ) : configured === null ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {isZh ? "正在检查服务状态..." : "Checking service..."}
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            {isZh ? "生成并下载 PDF" : "Generate & Download PDF"}
          </>
        )}
      </button>
    </div>
  );
}
