import React, { useState, useRef, useEffect } from "react";
import JSZip from "jszip";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  Loader2,
  Play,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { DropZone } from "../components/DropZone";
import { SUPPORTED_CONVERSIONS } from "../data/catalog";
import {
  calcSavingsPercent,
  formatBytes,
  loadImageSourceFromFile,
  loadImageSourceFromUrl,
  processImageOutput,
  triggerDownload,
  validateImageFile,
} from "../utils/imageProcessor";
import type { BatchItem, OutputImageFormat, SampleAsset } from "../types/media";

interface ImageConverterToolProps {
  defaultFormat?: OutputImageFormat;
  sourceHint?: string;
  initialFiles?: File[];
}

export const ImageConverterTool: React.FC<ImageConverterToolProps> = ({
  defaultFormat = "webp",
  sourceHint,
  initialFiles,
}) => {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [globalFormat, setGlobalFormat] = useState<OutputImageFormat>(defaultFormat);
  const [quality, setQuality] = useState<number>(85);
  const [jpgBackground, setJpgBackground] = useState<string>("#ffffff");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [zipping, setZipping] = useState<boolean>(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const cancelRef = useRef<boolean>(false);

  useEffect(() => {
    setGlobalFormat(defaultFormat);
  }, [defaultFormat]);

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      addFiles(initialFiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFiles]);

  const addFiles = async (files: File[]) => {
    setBanner(null);
    const errors: string[] = [];
    const newItems: BatchItem[] = [];

    for (const file of files) {
      const err = validateImageFile(file);
      if (err) {
        errors.push(err);
        continue;
      }
      try {
        const loaded = await loadImageSourceFromFile(file);
        newItems.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          name: file.name,
          originalSize: file.size,
          originalMime: loaded.mimeType,
          previewUrl: loaded.dataUrl,
          width: loaded.width,
          height: loaded.height,
          targetFormat: globalFormat,
          status: "queued",
          progress: 0,
        });
      } catch (e) {
        errors.push(e instanceof Error ? e.message : `Failed to load ${file.name}`);
      }
    }

    if (newItems.length > 0) {
      setItems((prev) => [...prev, ...newItems]);
    }
    if (errors.length > 0) {
      setBanner({ type: "error", text: errors[0] });
    }
  };

  const addSample = async (sample: SampleAsset) => {
    try {
      const loaded = await loadImageSourceFromUrl(sample.url, sample.filename);
      setItems((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file: loaded.file,
          name: loaded.file.name,
          originalSize: loaded.file.size,
          originalMime: "image/jpeg",
          previewUrl: loaded.dataUrl,
          width: loaded.width,
          height: loaded.height,
          targetFormat: globalFormat,
          status: "queued",
          progress: 0,
        },
      ]);
      setBanner(null);
    } catch (e) {
      setBanner({ type: "error", text: e instanceof Error ? e.message : "Sample failed to load." });
    }
  };

  const applyFormatToAll = (fmt: OutputImageFormat) => {
    setGlobalFormat(fmt);
    setItems((prev) =>
      prev.map((item) =>
        item.status === "processing"
          ? item
          : { ...item, targetFormat: fmt, status: "queued", result: undefined, progress: 0 }
      )
    );
  };

  const runBatchConversion = async () => {
    if (items.length === 0) return;
    cancelRef.current = false;
    setIsRunning(true);
    setBanner(null);

    let successCount = 0;

    for (let i = 0; i < items.length; i++) {
      if (cancelRef.current) {
        setItems((prev) =>
          prev.map((it) => (it.status === "queued" ? { ...it, status: "cancelled" } : it))
        );
        break;
      }

      const current = items[i];
      if (current.status === "done" && current.result) {
        successCount++;
        continue;
      }

      setItems((prev) =>
        prev.map((it) => (it.id === current.id ? { ...it, status: "processing", progress: 40, error: undefined } : it))
      );

      try {
        const res = await processImageOutput({
          sourceDataUrl: current.previewUrl,
          filename: current.name,
          targetFormat: current.targetFormat,
          quality,
          background: jpgBackground,
        });

        successCount++;
        setItems((prev) =>
          prev.map((it) =>
            it.id === current.id ? { ...it, status: "done", progress: 100, result: res } : it
          )
        );
      } catch (e) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === current.id
              ? {
                  ...it,
                  status: "error",
                  progress: 0,
                  error: e instanceof Error ? e.message : "Conversion failed",
                }
              : it
          )
        );
      }
    }

    setIsRunning(false);
    if (cancelRef.current) {
      setBanner({ type: "error", text: "Batch conversion cancelled. Completed files remain downloadable." });
    } else if (successCount > 0) {
      setBanner({
        type: "success",
        text: `Successfully converted ${successCount} image${successCount > 1 ? "s" : ""}.`,
      });
    }
  };

  const downloadZip = async () => {
    const completed = items.filter((i) => i.status === "done" && i.result);
    if (completed.length === 0) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      const usedNames = new Set<string>();
      for (const item of completed) {
        if (!item.result) continue;
        let name = item.result.filename;
        let counter = 1;
        while (usedNames.has(name)) {
          const dot = item.result.filename.lastIndexOf(".");
          name =
            dot > 0
              ? `${item.result.filename.slice(0, dot)}-${counter}${item.result.filename.slice(dot)}`
              : `${item.result.filename}-${counter}`;
          counter++;
        }
        usedNames.add(name);
        zip.file(name, item.result.blob);
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      triggerDownload(zipBlob, `converted-images-${Date.now()}.zip`);
    } finally {
      setZipping(false);
    }
  };

  const completedCount = items.filter((i) => i.status === "done" && i.result).length;

  return (
    <div className="space-y-6">
      {/* Supported 12 Conversion Matrix Pills (Functional Quick Selectors) */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold text-slate-700">
            Supported Conversions (Click any pair to preset output format)
          </span>
          {sourceHint && (
            <span className="text-xs font-mono text-violet-700">
              Preset: {sourceHint} → {globalFormat.toUpperCase()}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {SUPPORTED_CONVERSIONS.map((pair) => {
            const active = globalFormat === pair.toFormat;
            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => applyFormatToAll(pair.toFormat)}
                className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors text-center whitespace-nowrap ${
                  active
                    ? "bg-white border-violet-300 text-slate-900 shadow-2xs"
                    : "bg-white/70 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                <span>{pair.fromLabel}</span>
                <span className="mx-1 text-slate-400">→</span>
                <span className="font-semibold text-violet-700">{pair.toLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      <DropZone
        multiple
        onFilesSelected={addFiles}
        onSampleSelected={addSample}
        compact={items.length > 0}
        title="Drop multiple images to convert in batch"
        subtitle="Supports PNG, JPG, JPEG, WebP, AVIF, SVG, BMP, and GIF · Preserves transparency where supported"
      />

      {banner && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm ${
            banner.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-red-50 border-red-200 text-red-900"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {banner.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {items.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {/* Batch Controls Bar */}
          <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Convert All To
                </label>
                <select
                  value={globalFormat}
                  onChange={(e) => applyFormatToAll(e.target.value as OutputImageFormat)}
                  className="px-3 py-1.5 text-sm font-medium border border-slate-300 rounded-lg bg-white"
                >
                  <option value="webp">WebP (Modern & Transparent)</option>
                  <option value="png">PNG (Lossless & Transparent)</option>
                  <option value="jpg">JPG (Compact Photo)</option>
                  <option value="avif">AVIF (Next-Gen Compression)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Quality ({quality}%)
                </label>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-32 accent-violet-700"
                />
              </div>

              {globalFormat === "jpg" && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Transparency Fill
                  </label>
                  <input
                    type="color"
                    value={jpgBackground}
                    onChange={(e) => setJpgBackground(e.target.value)}
                    className="w-10 h-8 p-0.5 rounded border border-slate-300 bg-white cursor-pointer"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isRunning ? (
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Cancel</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={runBatchConversion}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-700 text-white text-sm font-semibold hover:bg-violet-800 transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Convert {items.length} File{items.length > 1 ? "s" : ""}</span>
                </button>
              )}

              {completedCount > 0 && (
                <button
                  type="button"
                  disabled={zipping}
                  onClick={downloadZip}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors"
                >
                  {zipping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Archive className="w-4 h-4" />}
                  <span>Download All as ZIP ({completedCount})</span>
                </button>
              )}

              <button
                type="button"
                disabled={isRunning}
                onClick={() => setItems([])}
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Clear List
              </button>
            </div>
          </div>

          {/* Queue Rows */}
          <div className="divide-y divide-slate-200">
            {items.map((item) => {
              const delta = item.result
                ? calcSavingsPercent(item.originalSize, item.result.sizeBytes)
                : null;
              return (
                <div
                  key={item.id}
                  className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <img
                      src={item.result ? item.result.dataUrl : item.previewUrl}
                      alt={item.name}
                      className="w-12 h-12 rounded-lg object-cover border border-slate-200 checkerboard-bg shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate max-w-[220px] sm:max-w-xs">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {item.width} × {item.height} px · {formatBytes(item.originalSize)}
                        {item.result && (
                          <>
                            {" "}
                            → <span className="text-slate-900 font-semibold">{formatBytes(item.result.sizeBytes)}</span>{" "}
                            {delta && (
                              <span className={delta.saved ? "text-emerald-700" : "text-slate-600"}>
                                ({delta.label})
                              </span>
                            )}
                          </>
                        )}
                      </div>
                      {item.error && <div className="text-xs text-red-600 mt-0.5">{item.error}</div>}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <select
                      aria-label={`Target format for ${item.name}`}
                      value={item.targetFormat}
                      disabled={isRunning}
                      onChange={(e) => {
                        const fmt = e.target.value as OutputImageFormat;
                        setItems((prev) =>
                          prev.map((it) =>
                            it.id === item.id
                              ? { ...it, targetFormat: fmt, status: "queued", result: undefined }
                              : it
                          )
                        );
                      }}
                      className="px-2.5 py-1.5 text-xs font-semibold uppercase border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="webp">WebP</option>
                      <option value="png">PNG</option>
                      <option value="jpg">JPG</option>
                      <option value="avif">AVIF</option>
                    </select>

                    {item.status === "processing" && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Converting</span>
                      </span>
                    )}

                    {item.status === "done" && item.result && (
                      <button
                        type="button"
                        onClick={() => triggerDownload(item.result!.blob, item.result!.filename)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isRunning}
                      aria-label={`Remove ${item.name}`}
                      onClick={() => setItems((prev) => prev.filter((it) => it.id !== item.id))}
                      className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
