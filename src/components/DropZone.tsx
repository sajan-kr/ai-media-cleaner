import React, { useRef, useState } from "react";
import { Upload, AlertCircle, Image as ImageIcon } from "lucide-react";
import { SAMPLE_ASSETS } from "../data/catalog";
import type { SampleAsset } from "../types/media";

interface DropZoneProps {
  onFilesSelected: (files: File[]) => void;
  onSampleSelected?: (asset: SampleAsset) => void;
  multiple?: boolean;
  accept?: string;
  title?: string;
  subtitle?: string;
  hint?: string;
  showSamples?: boolean;
  compact?: boolean;
}

export const DropZone: React.FC<DropZoneProps> = ({
  onFilesSelected,
  onSampleSelected,
  multiple = false,
  accept = "image/png,image/jpeg,image/webp,image/avif,image/svg+xml,image/bmp,image/gif,.png,.jpg,.jpeg,.webp,.avif,.svg,.bmp,.gif",
  title = "Drop your image here, or browse files",
  subtitle = "Supports PNG, JPG, WebP, AVIF, SVG, BMP, and GIF up to 25 MB",
  hint,
  showSamples = true,
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const files = Array.from(fileList);
    if (!multiple && files.length > 1) {
      onFilesSelected([files[0]]);
    } else {
      onFilesSelected(files);
    }
  };

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        aria-label={title}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`relative rounded-2xl border-2 border-dashed transition-colors cursor-pointer text-center focus-visible:outline-2 focus-visible:outline-violet-600 ${
          compact ? "px-6 py-8" : "px-6 py-12 sm:py-14"
        } ${
          dragging
            ? "border-violet-600 bg-violet-50/70"
            : "border-slate-300 bg-slate-50/70 hover:border-violet-400 hover:bg-slate-50"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={accept}
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <div className="mx-auto w-12 h-12 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center text-violet-700 mb-4">
          <Upload className="w-5 h-5" />
        </div>
        <p className="font-display text-base sm:text-lg font-semibold text-slate-900">{title}</p>
        <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">{subtitle}</p>
        {hint && <p className="mt-2 text-xs text-slate-400">{hint}</p>}
        <div className="mt-5">
          <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors">
            <ImageIcon className="w-4 h-4" />
            <span>{multiple ? "Select Files" : "Select Image"}</span>
          </span>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showSamples && onSampleSelected && (
        <div className="pt-1">
          <p className="text-xs font-medium text-slate-500 mb-2.5">
            Or try with a sample studio asset:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {SAMPLE_ASSETS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSampleSelected(sample)}
                className="group flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 bg-white hover:border-violet-400 hover:bg-violet-50/30 transition-colors text-left"
              >
                <img
                  src={sample.url}
                  alt={sample.title}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover shrink-0 bg-slate-100"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate group-hover:text-violet-800">
                    {sample.title}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{sample.aspect}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
