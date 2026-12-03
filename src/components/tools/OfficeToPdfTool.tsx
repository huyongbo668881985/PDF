"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Download, FileUp, Loader2, Server } from "lucide-react";
import {
  ALLOWED_OFFICE_EXTENSIONS,
  formatApiError,
  formatDailyQuotaNote,
  Locale,
  MAX_OFFICE_MB,
  UI_DICT,
} from "@/lib/i18n";
import { downloadBlob } from "@/lib/download";
import { FileDropzone } from "@/components/FileDropzone";
import { StatusBanner } from "@/components/StatusBanner";

const ALLOWED_EXT_SET = new Set<string>(ALLOWED_OFFICE_EXTENSIONS);

export function OfficeToPdfTool({ locale }: { locale: Locale }) {
  const isZh = locale === "zh";
  const t = UI_DICT[locale];
  const [file, setFile] = useState<File | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [dailyLimit, setDailyLimit] = useState<number>(5);
  const [maxOfficeMb, setMaxOfficeMb] = useState<number>(MAX_OFFICE_MB);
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
        if (typeof d.maxOfficeMb === "number" && Number.isFinite(d.maxOfficeMb) && d.maxOfficeMb >= 1) {
          setMaxOfficeMb(d.maxOfficeMb);
        }
      })
      .catch(() => setConfigured(false));
  }, []);

  const handleSelectFile = (incoming: FileList | null) => {
    const picked = incoming?.[0];
    if (!picked) return;
    setError(null);
    setDoneMsg(null);

    const lowerName = picked.name.toLowerCase();
    const dotIdx = lowerName.lastIndexOf(".");
    const ext = dotIdx > 0 ? lowerName.slice(dotIdx) : "";
    if (!ALLOWED_EXT_SET.has(ext)) {
      setFile(null);
      setError(
        isZh
          ? "不支持的文件格式，请选择 Word / Excel / PPT / ODT / RTF 文档。"
          : "Unsupported format. Please select a Word, Excel, PowerPoint, ODT, or RTF file."
      );
      return;
    }

    const maxBytes = maxOfficeMb * 1024 * 1024;
    if (picked.size === 0 || picked.size > maxBytes) {
      setFile(null);
      setError(
        isZh
          ? `文件大小需在 1 字节到 ${maxOfficeMb} MB 之间。`
          : `File size must be between 1 byte and ${maxOfficeMb} MB.`
      );
      return;
    }

    setFile(picked);
  };

  const handleConvert = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setDoneMsg(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/convert/office", {
        method: "POST",
        body: form,
      });

      if (!res.ok) {
        if (res.status === 413) {
          setError(formatApiError(locale, "PAYLOAD_TOO_LARGE", { maxOfficeMb, status: 413 }));
          return;
        }
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          message?: string;
          limit?: number;
          maxMb?: number;
          reasonCode?: string;
        };
        setError(
          formatApiError(locale, data.error, {
            dailyLimit: typeof data.limit === "number" ? data.limit : dailyLimit,
            maxOfficeMb: typeof data.maxMb === "number" ? data.maxMb : maxOfficeMb,
            reasonCode: data.reasonCode,
            status: res.status,
            fallbackMessage: data.message,
          })
        );
        return;
      }

      const blob = await res.blob();
      const baseName = file.name.replace(/\.[^/.]+$/, "") || "converted";
      downloadBlob(blob, `${baseName}.pdf`);

      const remaining = res.headers.get("X-Quota-Remaining");
      setDoneMsg(
        isZh
          ? `转换成功，已开始下载。今日剩余免费云端次数：${remaining ?? "-"}`
          : `Converted successfully. Remaining free cloud quota today: ${remaining ?? "-"}`
      );
    } catch {
      setError(isZh ? "网络请求失败，请稍后重试。" : "Network request failed.");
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

      <FileDropzone
        accept=".doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.rtf"
        accent="indigo"
        icon={<FileUp className="mb-3 h-10 w-10 text-indigo-600" />}
        title={
          file
            ? `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`
            : isZh
              ? "点击或拖拽 Word / Excel / PPT 文件到此处"
              : "Click or drop a Word, Excel, or PowerPoint file here"
        }
        subtitle={
          isZh
            ? `支持 .docx .doc .xlsx .xls .pptx .ppt .odt（${maxOfficeMb} MB 以内）`
            : `Supports .docx .doc .xlsx .xls .pptx .ppt .odt (Max ${maxOfficeMb} MB)`
        }
        onFilesSelected={handleSelectFile}
      />

      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Server className="h-4 w-4 text-indigo-500" />
        <span>{formatDailyQuotaNote(locale, dailyLimit)}</span>
      </div>

      <StatusBanner error={error} doneMsg={doneMsg} />

      <button
        type="button"
        onClick={handleConvert}
        disabled={busy || !file || configured !== true}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {isZh ? "Gotenberg 正在渲染 PDF..." : "Rendering via Gotenberg..."}
          </>
        ) : configured === null ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {isZh ? "正在检查服务状态..." : "Checking service..."}
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            {isZh ? "转换为 PDF 并下载" : "Convert to PDF"}
          </>
        )}
      </button>
    </div>
  );
}
