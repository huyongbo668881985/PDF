"use client";

import { useState } from "react";
import { PDFDocument } from "pdf-lib";
import { ArrowDown, ArrowUp, Download, FileUp, Loader2, Trash2 } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { downloadBlob } from "@/lib/download";
import { FileDropzone } from "@/components/FileDropzone";
import { StatusBanner } from "@/components/StatusBanner";

interface FileItem {
  id: string;
  file: File;
  pageCount: number | null | "error";
}

function createItemId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function MergePdfTool({ locale }: { locale: Locale }) {
  const isZh = locale === "zh";
  const [items, setItems] = useState<FileItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const inspectPageCount = async (id: string, file: File) => {
    try {
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      const count = doc.getPageCount();
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, pageCount: count } : item))
      );
    } catch {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, pageCount: "error" } : item))
      );
    }
  };

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    setError(null);
    setDoneMsg(null);
    const pdfs = Array.from(incoming).filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (pdfs.length === 0) {
      setError(isZh ? "请选择有效的 PDF 文件。" : "Please select valid PDF files.");
      return;
    }

    const newItems: FileItem[] = pdfs.map((file) => ({
      id: createItemId(),
      file,
      pageCount: null,
    }));
    setItems((prev) => [...prev, ...newItems]);

    for (const item of newItems) {
      void inspectPageCount(item.id, item.file);
    }
  };

  const move = (idx: number, dir: -1 | 1) => {
    setItems((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const remove = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMerge = async () => {
    if (items.length < 2) {
      setError(isZh ? "请至少添加 2 份 PDF 文件进行合并。" : "Please add at least 2 PDF files.");
      return;
    }
    setBusy(true);
    setError(null);
    setDoneMsg(null);
    try {
      const merged = await PDFDocument.create();
      for (const { file } of items) {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => merged.addPage(p));
      }
      const outBytes = await merged.save();
      const blob = new Blob([new Uint8Array(outBytes)], { type: "application/pdf" });
      downloadBlob(blob, `merged-${Date.now()}.pdf`);
      setDoneMsg(
        isZh
          ? `合并完成，共 ${merged.getPageCount()} 页，已开始下载。`
          : `Merged ${merged.getPageCount()} pages locally. Download started.`
      );
    } catch (e) {
      console.error(e);
      setError(
        isZh
          ? "合并失败：请确认所选 PDF 未加密且文件完整。"
          : "Merge failed. Make sure the PDFs are not password-protected or corrupted."
      );
    } finally {
      setBusy(false);
    }
  };

  const totalKnownPages = items.reduce(
    (sum, item) => (typeof item.pageCount === "number" ? sum + item.pageCount : sum),
    0
  );
  const totalMb = (items.reduce((sum, item) => sum + item.file.size, 0) / 1024 / 1024).toFixed(2);

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="application/pdf,.pdf"
        multiple
        accent="blue"
        className="py-12"
        icon={<FileUp className="mb-3 h-10 w-10 text-blue-600" />}
        title={isZh ? "点击或拖拽多份 PDF 到此处" : "Click or drop multiple PDF files here"}
        subtitle={
          isZh
            ? "纯浏览器本地合并，文件不上传任何服务器"
            : "Processed 100% inside your browser — files never leave your device"
        }
        onFilesSelected={addFiles}
      />

      {items.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>
              {isZh
                ? `已选择 ${items.length} 个文件 · 共 ${totalKnownPages} 页 · ${totalMb} MB`
                : `${items.length} files selected · ${totalKnownPages} pages · ${totalMb} MB`}
            </span>
            <button
              type="button"
              onClick={() => setItems([])}
              className="text-rose-600 hover:underline"
            >
              {isZh ? "清空列表" : "Clear all"}
            </button>
          </div>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {items.map(({ id, file, pageCount }, idx) => (
              <li key={id} className="flex items-center justify-between px-4 py-3">
                <div className="min-w-0 pr-4">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {idx + 1}. {file.name}
                  </p>
                  <p className="text-xs text-slate-400">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                    {typeof pageCount === "number"
                      ? ` · ${pageCount} ${isZh ? "页" : "pages"}`
                      : pageCount === "error"
                        ? isZh
                          ? " · 无法读取（可能已加密）"
                          : " · Unreadable (may be encrypted)"
                        : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    title={isZh ? "上移" : "Move up"}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === items.length - 1}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    title={isZh ? "下移" : "Move down"}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(id)}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    title={isZh ? "移除" : "Remove"}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <StatusBanner error={error} doneMsg={doneMsg} />

      <button
        type="button"
        onClick={handleMerge}
        disabled={busy || items.length < 2}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {isZh ? "正在本地合并..." : "Merging locally..."}
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            {isZh ? "立即合并并下载 PDF" : "Merge & Download PDF"}
          </>
        )}
      </button>
    </div>
  );
}
