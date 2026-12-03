"use client";

import { useRef, useState } from "react";

type DropzoneAccent = "blue" | "emerald" | "amber" | "purple" | "indigo";

const ACCENT_STYLES: Record<DropzoneAccent, { idle: string; active: string }> = {
  blue: {
    idle: "border-slate-300 bg-slate-50 hover:border-blue-500 hover:bg-blue-50/40",
    active: "border-blue-500 bg-blue-50/70 ring-4 ring-blue-100",
  },
  emerald: {
    idle: "border-slate-300 bg-slate-50 hover:border-emerald-500 hover:bg-emerald-50/40",
    active: "border-emerald-500 bg-emerald-50/70 ring-4 ring-emerald-100",
  },
  amber: {
    idle: "border-slate-300 bg-slate-50 hover:border-amber-500 hover:bg-amber-50/40",
    active: "border-amber-500 bg-amber-50/70 ring-4 ring-amber-100",
  },
  purple: {
    idle: "border-slate-300 bg-slate-50 hover:border-purple-500 hover:bg-purple-50/40",
    active: "border-purple-500 bg-purple-50/70 ring-4 ring-purple-100",
  },
  indigo: {
    idle: "border-slate-300 bg-slate-50 hover:border-indigo-500 hover:bg-indigo-50/40",
    active: "border-indigo-500 bg-indigo-50/70 ring-4 ring-indigo-100",
  },
};

interface FileDropzoneProps {
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  accent: DropzoneAccent;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onFilesSelected: (files: FileList | null) => void;
  className?: string;
}

export function FileDropzone({
  accept,
  multiple = false,
  disabled = false,
  accent,
  icon,
  title,
  subtitle,
  onFilesSelected,
  className = "py-10",
}: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);
  const styles = ACCENT_STYLES[accent];

  return (
    <label
      onDragEnter={(e) => {
        e.preventDefault();
        if (disabled) return;
        dragDepthRef.current += 1;
        setIsDragging(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        if (disabled) return;
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) {
          setIsDragging(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragDepthRef.current = 0;
        setIsDragging(false);
        if (disabled) return;
        onFilesSelected(e.dataTransfer.files);
      }}
      className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition ${className} ${
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
      } ${isDragging ? styles.active : styles.idle}`}
    >
      {icon}
      <p className="max-w-full truncate text-base font-semibold text-slate-800">{title}</p>
      <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="hidden"
        onChange={(e) => {
          onFilesSelected(e.target.files);
          e.target.value = "";
        }}
      />
    </label>
  );
}
