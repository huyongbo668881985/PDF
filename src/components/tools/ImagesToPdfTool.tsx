"use client";

import { useEffect, useRef, useState } from "react";
import { PDFDocument } from "pdf-lib";
import { ArrowDown, ArrowUp, Download, ImagePlus, Loader2, Trash2 } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { downloadBlob } from "@/lib/download";
import { FileDropzone } from "@/components/FileDropzone";
import { StatusBanner } from "@/components/StatusBanner";

interface ImageItem {
  id: string;
  file: File;
  previewUrl: string;
}

function createItemId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function detectImageMagic(bytes: Uint8Array): "png" | "jpg" | "unknown" {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }
  return "unknown";
}

function readJpegExifOrientation(bytes: Uint8Array): number {
  if (bytes.length < 12 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return 1;
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 2;

  while (offset + 4 <= view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break;
    const marker = view.getUint8(offset + 1);
    offset += 2;

    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;

    if (offset + 2 > view.byteLength) break;
    const segmentLength = view.getUint16(offset, false);
    if (segmentLength < 2 || offset + segmentLength > view.byteLength) break;

    if (marker === 0xe1 && segmentLength >= 16) {
      if (view.getUint32(offset + 2, false) === 0x45786966 && view.getUint16(offset + 6, false) === 0x0000) {
        const tiffStart = offset + 8;
        if (tiffStart + 8 <= view.byteLength) {
          const byteOrder = view.getUint16(tiffStart, false);
          const littleEndian = byteOrder === 0x4949;
          if (littleEndian || byteOrder === 0x4d4d) {
            const ifdOffset = view.getUint32(tiffStart + 4, littleEndian);
            const ifdStart = tiffStart + ifdOffset;
            if (ifdStart + 2 <= view.byteLength) {
              const entries = view.getUint16(ifdStart, littleEndian);
              for (let i = 0; i < entries; i++) {
                const entryOffset = ifdStart + 2 + i * 12;
                if (entryOffset + 12 > view.byteLength) break;
                const tag = view.getUint16(entryOffset, littleEndian);
                if (tag === 0x0112) {
                  const orientation = view.getUint16(entryOffset + 8, littleEndian);
                  return orientation >= 1 && orientation <= 8 ? orientation : 1;
                }
              }
            }
          }
        }
      }
    }

    offset += segmentLength;
  }

  return 1;
}

async function normalizeImageViaCanvas(file: File): Promise<{ bytes: Uint8Array; format: "jpg" }> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable");
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error("Canvas export failed"))),
        "image/jpeg",
        0.92
      );
    });

    return { bytes: new Uint8Array(await blob.arrayBuffer()), format: "jpg" };
  } finally {
    bitmap.close();
  }
}

async function prepareImageForPdf(file: File): Promise<{ bytes: Uint8Array; format: "png" | "jpg" }> {
  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const detected = detectImageMagic(rawBytes);

  if (detected === "png") {
    return { bytes: rawBytes, format: "png" };
  }

  if (detected === "jpg") {
    const orientation = readJpegExifOrientation(rawBytes);
    if (orientation === 1) {
      return { bytes: rawBytes, format: "jpg" };
    }
    return normalizeImageViaCanvas(file);
  }

  // WebP 或扩展名与真实格式不一致时，通过浏览器解码转为标准正立 JPEG
  return normalizeImageViaCanvas(file);
}

export function ImagesToPdfTool({ locale }: { locale: Locale }) {
  const isZh = locale === "zh";
  const [items, setItems] = useState<ImageItem[]>([]);
  const [pageMode, setPageMode] = useState<"a4" | "fit">("a4");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const itemsRef = useRef<ImageItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const addImages = (incoming: FileList | null) => {
    if (!incoming) return;
    setError(null);
    setDoneMsg(null);
    const imgs = Array.from(incoming).filter(
      (f) =>
        ["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(f.type) ||
        /\.(jpe?g|png|webp)$/i.test(f.name)
    );
    if (imgs.length === 0) {
      setError(isZh ? "请选择 JPG、PNG 或 WebP 格式图片。" : "Please select JPG, PNG, or WebP images.");
      return;
    }
    setItems((prev) => [
      ...prev,
      ...imgs.map((file) => ({
        id: createItemId(),
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    ]);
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
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const clearAll = () => {
    for (const item of items) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setItems([]);
  };

  const handleConvert = async () => {
    if (items.length === 0) return;
    setBusy(true);
    setError(null);
    setDoneMsg(null);
    let currentFileName = "";
    try {
      const doc = await PDFDocument.create();
      const A4_W = 595.28;
      const A4_H = 841.89;
      const MARGIN = 28;

      for (const { file } of items) {
        currentFileName = file.name;
        const prepared = await prepareImageForPdf(file);
        const embedded =
          prepared.format === "png"
            ? await doc.embedPng(prepared.bytes)
            : await doc.embedJpg(prepared.bytes);

        if (pageMode === "fit") {
          const page = doc.addPage([embedded.width, embedded.height]);
          page.drawImage(embedded, {
            x: 0,
            y: 0,
            width: embedded.width,
            height: embedded.height,
          });
        } else {
          const page = doc.addPage([A4_W, A4_H]);
          const maxW = A4_W - MARGIN * 2;
          const maxH = A4_H - MARGIN * 2;
          const scale = Math.min(maxW / embedded.width, maxH / embedded.height, 1);
          const drawW = embedded.width * scale;
          const drawH = embedded.height * scale;
          page.drawImage(embedded, {
            x: (A4_W - drawW) / 2,
            y: (A4_H - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }

      const outBytes = await doc.save();
      const blob = new Blob([new Uint8Array(outBytes)], { type: "application/pdf" });
      downloadBlob(blob, `images-${Date.now()}.pdf`);
      setDoneMsg(
        isZh
          ? `已将 ${items.length} 张图片合成为 PDF，开始下载。`
          : `Converted ${items.length} image(s) into PDF locally.`
      );
    } catch {
      setError(
        isZh
          ? `图片转换失败（${currentFileName || "未知文件"}），请确认图片未损坏且为标准 JPG/PNG/WebP。`
          : `Conversion failed (${currentFileName || "unknown file"}). Please ensure all files are valid JPG, PNG, or WebP images.`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        accent="amber"
        icon={<ImagePlus className="mb-3 h-10 w-10 text-amber-600" />}
        title={
          isZh ? "点击或拖拽 JPG / PNG / WebP 图片到此处" : "Click or drop JPG / PNG / WebP images here"
        }
        subtitle={isZh ? "支持多选排序，浏览器本地合成" : "Select multiple images — processed locally"}
        onFilesSelected={addImages}
      />

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setPageMode("a4")}
          className={`rounded-xl border p-3.5 text-left text-sm transition ${
            pageMode === "a4"
              ? "border-amber-500 bg-amber-50 text-amber-900"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <p className="font-semibold">{isZh ? "标准 A4 纸张" : "Standard A4 Page"}</p>
          <p className="mt-0.5 text-xs opacity-75">
            {isZh ? "居中缩放并保留打印边距" : "Centered with clean print margins"}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setPageMode("fit")}
          className={`rounded-xl border p-3.5 text-left text-sm transition ${
            pageMode === "fit"
              ? "border-amber-500 bg-amber-50 text-amber-900"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <p className="font-semibold">{isZh ? "原图自适应尺寸" : "Fit to Image Size"}</p>
          <p className="mt-0.5 text-xs opacity-75">
            {isZh ? "无白边，保留每张图原始宽高" : "No borders, matches image dimensions"}
          </p>
        </button>
      </div>

      {items.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>
              {isZh ? `已选择 ${items.length} 张图片` : `${items.length} images selected`}
            </span>
            <button
              type="button"
              onClick={clearAll}
              className="text-rose-600 hover:underline"
            >
              {isZh ? "清空列表" : "Clear all"}
            </button>
          </div>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {items.map(({ id, file, previewUrl }, idx) => (
              <li key={id} className="flex items-center justify-between px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-3 pr-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={file.name}
                    className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {idx + 1}. {file.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    title={isZh ? "上移" : "Move up"}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === items.length - 1}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    title={isZh ? "下移" : "Move down"}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(id)}
                    className="rounded p-1.5 text-rose-500 hover:bg-rose-50"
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
        onClick={handleConvert}
        disabled={busy || items.length === 0}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {isZh ? "正在生成 PDF..." : "Creating PDF..."}
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            {isZh ? "生成并下载 PDF" : "Create & Download PDF"}
          </>
        )}
      </button>
    </div>
  );
}
