"use client";

import { useMemo, useRef, useState } from "react";
import { PDFDocument } from "pdf-lib";
import { Download, FileUp, Loader2 } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { downloadBlob } from "@/lib/download";
import { FileDropzone } from "@/components/FileDropzone";
import { StatusBanner } from "@/components/StatusBanner";

interface ParsedPageRanges {
  indices: number[];
  invalidTokens: string[];
}

function parsePageRanges(input: string, maxPages: number): ParsedPageRanges {
  const result = new Set<number>();
  const invalidTokens: string[] = [];

  const normalized = input
    .replace(/[，、]/g, ",")
    .replace(/[～—–]/g, "-");

  const parts = normalized
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (
        Number.isInteger(start) &&
        Number.isInteger(end) &&
        start >= 1 &&
        end >= start &&
        end <= maxPages
      ) {
        for (let i = start; i <= end; i++) {
          result.add(i - 1);
        }
      } else {
        invalidTokens.push(part);
      }
      continue;
    }

    if (/^\d+$/.test(part)) {
      const page = Number(part);
      if (Number.isInteger(page) && page >= 1 && page <= maxPages) {
        result.add(page - 1);
      } else {
        invalidTokens.push(part);
      }
      continue;
    }

    invalidTokens.push(part);
  }

  return {
    indices: Array.from(result).sort((a, b) => a - b),
    invalidTokens,
  };
}

export function SplitPdfTool({ locale }: { locale: Locale }) {
  const isZh = locale === "zh";
  const [file, setFile] = useState<File | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [rangeInput, setRangeInput] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const srcDocRef = useRef<PDFDocument | null>(null);

  const parsedPreview = useMemo(
    () => (totalPages > 0 ? parsePageRanges(rangeInput, totalPages) : null),
    [rangeInput, totalPages]
  );

  const handleSelectFile = async (incoming: FileList | null) => {
    const picked = incoming?.[0];
    if (!picked) return;
    setError(null);
    setDoneMsg(null);

    const isPdf = picked.type === "application/pdf" || picked.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      srcDocRef.current = null;
      setFile(null);
      setTotalPages(0);
      setError(isZh ? "请选择有效的 PDF 文件。" : "Please select a valid PDF file.");
      return;
    }

    try {
      const bytes = await picked.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      const count = doc.getPageCount();
      srcDocRef.current = doc;
      setFile(picked);
      setTotalPages(count);
      setRangeInput(count > 1 ? `1-${Math.min(3, count)}` : "1");
    } catch {
      srcDocRef.current = null;
      setFile(null);
      setTotalPages(0);
      setError(
        isZh
          ? "无法读取该 PDF，请确认文件未加密且格式正确。"
          : "Unable to read this PDF. Make sure it is not encrypted or corrupted."
      );
    }
  };

  const handleExtract = async () => {
    if (!file || totalPages === 0) return;
    const { indices, invalidTokens } = parsePageRanges(rangeInput, totalPages);

    if (invalidTokens.length > 0) {
      setError(
        isZh
          ? `存在无效或超出范围（1-${totalPages}）的页码：${invalidTokens.join("、")}`
          : `Invalid or out-of-range (1-${totalPages}) page selection: ${invalidTokens.join(", ")}`
      );
      return;
    }

    if (indices.length === 0) {
      setError(
        isZh
          ? `请输入有效页码（1 到 ${totalPages}），例如：1-3, 5`
          : `Enter valid page numbers between 1 and ${totalPages}, e.g. 1-3, 5`
      );
      return;
    }

    setBusy(true);
    setError(null);
    setDoneMsg(null);
    try {
      const srcDoc = srcDocRef.current ?? (await PDFDocument.load(await file.arrayBuffer()));
      srcDocRef.current = srcDoc;
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(srcDoc, indices);
      copied.forEach((p) => outDoc.addPage(p));
      const outBytes = await outDoc.save();
      const blob = new Blob([new Uint8Array(outBytes)], { type: "application/pdf" });
      downloadBlob(blob, `${file.name.replace(/\.pdf$/i, "")}-extracted.pdf`);
      setDoneMsg(
        isZh
          ? `已提取 ${indices.length} 页并开始下载。`
          : `Extracted ${indices.length} page(s) locally. Download started.`
      );
    } catch {
      setError(isZh ? "拆分失败，请重试。" : "Extraction failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="application/pdf,.pdf"
        accent="emerald"
        icon={<FileUp className="mb-3 h-10 w-10 text-emerald-600" />}
        title={
          file
            ? `${file.name} (${totalPages} ${isZh ? "页" : "pages"})`
            : isZh
              ? "点击或拖拽一份 PDF 到此处"
              : "Click or drop a PDF file here"
        }
        subtitle={isZh ? "纯浏览器本地拆分，不上传服务器" : "100% browser-local page extraction"}
        onFilesSelected={handleSelectFile}
      />

      {file && totalPages > 0 && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <label className="block text-sm font-semibold text-slate-700">
            {isZh
              ? `输入需要提取的页码（总计 ${totalPages} 页）`
              : `Pages to extract (Total: ${totalPages})`}
          </label>
          <input
            type="text"
            value={rangeInput}
            onChange={(e) => setRangeInput(e.target.value)}
            placeholder="1-3, 5, 8"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
          <p className="text-xs text-slate-500">
            {isZh
              ? "支持单页和范围组合，逗号分隔（兼容中文逗号），例如：1-3, 5, 8-10"
              : "Use commas and hyphens for ranges, e.g. 1-3, 5, 8-10"}
          </p>

          {parsedPreview && (
            <div className="pt-1 text-xs">
              {parsedPreview.invalidTokens.length > 0 ? (
                <p className="font-medium text-amber-700">
                  {isZh
                    ? `存在无效或超界页码（1-${totalPages}）：${parsedPreview.invalidTokens.join("、")}`
                    : `Invalid or out-of-range (1-${totalPages}): ${parsedPreview.invalidTokens.join(", ")}`}
                </p>
              ) : parsedPreview.indices.length > 0 ? (
                <p className="font-medium text-emerald-700">
                  {isZh
                    ? `将提取第 ${parsedPreview.indices
                        .slice(0, 12)
                        .map((i) => i + 1)
                        .join(", ")}${parsedPreview.indices.length > 12 ? " ..." : ""} 页（共 ${parsedPreview.indices.length} 页）`
                    : `Will extract page(s): ${parsedPreview.indices
                        .slice(0, 12)
                        .map((i) => i + 1)
                        .join(", ")}${parsedPreview.indices.length > 12 ? " ..." : ""} (${parsedPreview.indices.length} total)`}
                </p>
              ) : null}
            </div>
          )}
        </div>
      )}

      <StatusBanner error={error} doneMsg={doneMsg} />

      <button
        type="button"
        onClick={handleExtract}
        disabled={busy || !file}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {isZh ? "正在提取..." : "Extracting..."}
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            {isZh ? "提取选中页面并下载" : "Extract Selected Pages"}
          </>
        )}
      </button>
    </div>
  );
}
