"use client";

import { useState } from "react";
import { degrees, PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { Download, FileUp, Loader2 } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { downloadBlob } from "@/lib/download";
import { FileDropzone } from "@/components/FileDropzone";
import { StatusBanner } from "@/components/StatusBanner";

async function renderUnicodeWatermarkPng(
  text: string
): Promise<{ pngBytes: Uint8Array; aspectRatio: number }> {
  const fontSizePx = 96;
  const fontSpec = `700 ${fontSizePx}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif`;

  const measureCanvas = document.createElement("canvas");
  const measureCtx = measureCanvas.getContext("2d");
  if (!measureCtx) {
    throw new Error("Canvas context unavailable");
  }
  measureCtx.font = fontSpec;
  const metrics = measureCtx.measureText(text);

  const textWidth = Math.max(fontSizePx, Math.ceil(metrics.width));
  const ascent = metrics.actualBoundingBoxAscent || fontSizePx * 0.82;
  const descent = metrics.actualBoundingBoxDescent || fontSizePx * 0.24;
  const textHeight = Math.ceil(ascent + descent);

  const padX = 28;
  const padY = 20;
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(4096, textWidth + padX * 2);
  canvas.height = Math.min(1024, textHeight + padY * 2);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable");
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = fontSpec;
  ctx.fillStyle = "rgb(115, 115, 128)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - padX);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("Watermark PNG export failed"))),
      "image/png"
    );
  });

  return {
    pngBytes: new Uint8Array(await blob.arrayBuffer()),
    aspectRatio: canvas.width / canvas.height,
  };
}

export function WatermarkPdfTool({ locale }: { locale: Locale }) {
  const isZh = locale === "zh";
  const [file, setFile] = useState<File | null>(null);
  const [watermarkText, setWatermarkText] = useState(isZh ? "内部机密" : "CONFIDENTIAL");
  const [opacity, setOpacity] = useState(0.25);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const handleSelect = (incoming: FileList | null) => {
    const picked = incoming?.[0];
    if (!picked) return;
    setError(null);
    setDoneMsg(null);
    const isPdf = picked.type === "application/pdf" || picked.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setFile(null);
      setError(isZh ? "请选择有效的 PDF 文件。" : "Please select a valid PDF file.");
      return;
    }
    setFile(picked);
  };

  const handleApply = async () => {
    if (!file) return;
    const rawText = watermarkText.trim();
    if (!rawText && rotation === 0) {
      setError(
        isZh
          ? "请输入水印文字，或选择一个页面旋转角度。"
          : "Enter watermark text or select a rotation angle."
      );
      return;
    }

    setBusy(true);
    setError(null);
    setDoneMsg(null);
    try {
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes);

      const isAsciiOnly = rawText.length > 0 && /^[\x20-\x7E]+$/.test(rawText);
      const vectorFont = isAsciiOnly ? await doc.embedFont(StandardFonts.HelveticaBold) : null;
      let unicodePng: { img: Awaited<ReturnType<typeof doc.embedPng>>; aspectRatio: number } | null =
        null;

      if (rawText && !isAsciiOnly) {
        const rendered = await renderUnicodeWatermarkPng(rawText);
        const img = await doc.embedPng(rendered.pngBytes);
        unicodePng = { img, aspectRatio: rendered.aspectRatio };
      }

      const pages = doc.getPages();
      for (const page of pages) {
        if (rotation !== 0) {
          const current = page.getRotation().angle;
          const normalized = (((current + rotation) % 360) + 360) % 360;
          page.setRotation(degrees(normalized));
        }

        if (rawText) {
          const box = page.getCropBox();
          const width = box.width;
          const height = box.height;
          const centerX = box.x + width / 2;
          const centerY = box.y + height / 2;
          const effAngle = ((page.getRotation().angle % 360) + 360) % 360;
          const visW = effAngle === 90 || effAngle === 270 ? height : width;
          const visH = effAngle === 90 || effAngle === 270 ? width : height;

          const drawDeg = (35 + effAngle) % 360;
          const theta = (drawDeg * Math.PI) / 180;

          if (vectorFont) {
            let fontSize = Math.max(24, Math.min(54, Math.floor(visW / 12)));
            let textWidth = vectorFont.widthOfTextAtSize(rawText, fontSize);
            if (textWidth > visW * 0.78 && textWidth > 0) {
              fontSize = Math.max(12, Math.floor((fontSize * visW * 0.78) / textWidth));
              textWidth = vectorFont.widthOfTextAtSize(rawText, fontSize);
            }
            const textHeight = vectorFont.heightAtSize(fontSize, { descender: false });
            const x =
              centerX - (textWidth / 2) * Math.cos(theta) + (textHeight / 2) * Math.sin(theta);
            const y =
              centerY - (textWidth / 2) * Math.sin(theta) - (textHeight / 2) * Math.cos(theta);

            page.drawText(rawText, {
              x,
              y,
              size: fontSize,
              font: vectorFont,
              color: rgb(0.45, 0.45, 0.5),
              opacity,
              rotate: degrees(drawDeg),
            });
          } else if (unicodePng) {
            const drawW = Math.min(visW * 0.72, visH * 0.55 * unicodePng.aspectRatio);
            const drawH = drawW / unicodePng.aspectRatio;
            const x = centerX - (drawW / 2) * Math.cos(theta) + (drawH / 2) * Math.sin(theta);
            const y = centerY - (drawW / 2) * Math.sin(theta) - (drawH / 2) * Math.cos(theta);

            page.drawImage(unicodePng.img, {
              x,
              y,
              width: drawW,
              height: drawH,
              opacity,
              rotate: degrees(drawDeg),
            });
          }
        }
      }

      const outBytes = await doc.save();
      const blob = new Blob([new Uint8Array(outBytes)], { type: "application/pdf" });
      downloadBlob(blob, `${file.name.replace(/\.pdf$/i, "")}-edited.pdf`);
      setDoneMsg(
        isZh
          ? `处理完成（共 ${pages.length} 页），已开始下载。`
          : `Processed ${pages.length} page(s) locally. Download started.`
      );
    } catch {
      setError(
        isZh
          ? "处理失败：请确认 PDF 未加密且文件完整。"
          : "Processing failed. Ensure the PDF is not encrypted."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="application/pdf,.pdf"
        accent="purple"
        icon={<FileUp className="mb-3 h-10 w-10 text-purple-600" />}
        title={
          file
            ? file.name
            : isZh
              ? "点击或拖拽一份 PDF 到此处"
              : "Click or drop a PDF file here"
        }
        subtitle={
          isZh ? "浏览器本地添加水印与旋转，不上传服务器" : "Processed 100% locally in your browser"
        }
        onFilesSelected={handleSelect}
      />

      <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-slate-700">
            {isZh
              ? "水印文字（可选，支持中文/英文/数字）"
              : "Watermark Text (Optional, English & Unicode)"}
          </label>
          <input
            type="text"
            value={watermarkText}
            onChange={(e) => setWatermarkText(e.target.value)}
            placeholder={isZh ? "内部机密 / CONFIDENTIAL" : "CONFIDENTIAL / DRAFT"}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-purple-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-slate-700">
            {isZh ? `水印透明度 (${Math.round(opacity * 100)}%)` : `Opacity (${Math.round(opacity * 100)}%)`}
          </label>
          <input
            type="range"
            min={0.1}
            max={0.7}
            step={0.05}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="mt-2 w-full accent-purple-600"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label className="block text-sm font-semibold text-slate-700">
            {isZh ? "批量顺时针旋转页面" : "Rotate All Pages (Clockwise)"}
          </label>
          <div className="flex flex-wrap gap-2">
            {([0, 90, 180, 270] as const).map((deg) => (
              <button
                key={deg}
                type="button"
                onClick={() => setRotation(deg)}
                className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                  rotation === deg
                    ? "border-purple-600 bg-purple-50 text-purple-700"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {deg === 0 ? (isZh ? "不旋转 (0°)" : "None (0°)") : `${deg}°`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <StatusBanner error={error} doneMsg={doneMsg} />

      <button
        type="button"
        onClick={handleApply}
        disabled={busy || !file}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {isZh ? "正在处理..." : "Processing..."}
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            {isZh ? "应用并下载 PDF" : "Apply & Download PDF"}
          </>
        )}
      </button>
    </div>
  );
}
