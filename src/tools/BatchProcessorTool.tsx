import React, { useState, useRef } from "react";
import JSZip from "jszip";
import { Archive, CheckCircle2, Download, Loader2, Play, Square, Trash2 } from "lucide-react";
import { DropZone } from "../components/DropZone";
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

type BatchOperation = "compress" | "resize" | "convert";

export const BatchProcessorTool: React.FC = () => {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [operation, setOperation] = useState<BatchOperation>("compress");
  const [targetFormat, setTargetFormat] = useState<OutputImageFormat>("webp");
  const [quality, setQuality] = useState<number>(80);
  const [maxWidth, setMaxWidth] = useState<number>(1600);
  const [running, setRunning] = useState<boolean>(false);
  const [zipping, setZipping] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const cancelRef = useRef<boolean>(false);

  const handleFiles = async (files: File[]) => {
    setStatusMessage(null);
    const added: BatchItem[] = [];
    for (const file of files) {
      const err = validateImageFile(file);
      if (err) {
        setStatusMessage(err);
        continue;
      }
      const loaded = await loadImageSourceFromFile(file);
      added.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: file.name,
        originalSize: file.size,
        originalMime: loaded.mimeType,
        previewUrl: loaded.dataUrl,
        width: loaded.width,
        height: loaded.height,
        targetFormat,
        status: "queued",
        progress: 0,
      });
    }
    if (added.length > 0) setItems((prev) => [...prev, ...added]);
  };

  const handleSample = async (sample: SampleAsset) => {
    const loaded = await loadImageSourceFromUrl(sample.url, sample.filename);
    setItems((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file: loaded.file,
        name: loaded.file.name,
        originalSize: loaded.file.size,
        originalMime: "image/jpeg",
        previewUrl: loaded.dataUrl,
        width: loaded.width,
        height: loaded.height,
        targetFormat,
        status: "queued",
        progress: 0,
      },
    ]);
  };

  const startBatch = async () => {
    if (items.length === 0) return;
    cancelRef.current = false;
    setRunning(true);
    setStatusMessage(null);

    let doneCount = 0;

    for (const item of items) {
      if (cancelRef.current) {
        setItems((prev) =>
          prev.map((it) => (it.status === "queued" ? { ...it, status: "cancelled" } : it))
        );
        break;
      }

      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: "processing", progress: 45, error: undefined } : it))
      );

      try {
        let outW: number | undefined;
        let outH: number | undefined;
        if (operation === "resize" && item.width > maxWidth) {
          outW = maxWidth;
          outH = Math.round((maxWidth / item.width) * item.height);
        }

        const out = await processImageOutput({
          sourceDataUrl: item.previewUrl,
          filename: item.name,
          targetFormat,
          quality: operation === "compress" ? quality : 88,
          width: outW,
          height: outH,
          preferServerForPngCompression: operation === "compress" && targetFormat === "png",
        });

        doneCount++;
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id ? { ...it, status: "done", progress: 100, result: out } : it
          )
        );
      } catch (e) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id
              ? {
                  ...it,
                  status: "error",
                  progress: 0,
                  error: e instanceof Error ? e.message : "Processing failed",
                }
              : it
          )
        );
      }
    }

    setRunning(false);
    setStatusMessage(
      cancelRef.current
        ? "Batch queue cancelled."
        : `Completed ${doneCount} of ${items.length} files.`
    );
  };

  const downloadAllZip = async () => {
    const done = items.filter((i) => i.status === "done" && i.result);
    if (done.length === 0) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      done.forEach((item, idx) => {
        if (item.result) {
          zip.file(`${idx + 1}-${item.result.filename}`, item.result.blob);
        }
      });
      const blob = await zip.generateAsync({ type: "blob" });
      triggerDownload(blob, `batch-processed-${Date.now()}.zip`);
    } finally {
      setZipping(false);
    }
  };

  const completed = items.filter((i) => i.status === "done" && i.result);

  return (
    <div className="space-y-6">
      <DropZone
        multiple
        compact={items.length > 0}
        onFilesSelected={handleFiles}
        onSampleSelected={handleSample}
        title="Drop multiple images for parallel batch processing"
        subtitle="Compress, resize, or convert dozens of assets together and download everything in one ZIP."
      />

      {items.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <span className="block text-[11px] font-medium text-slate-500 mb-1">
                  Batch Action
                </span>
                <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
                  {(["compress", "resize", "convert"] as BatchOperation[]).map((op) => (
                    <button
                      key={op}
                      type="button"
                      disabled={running}
                      onClick={() => setOperation(op)}
                      className={`px-3 py-1.5 text-xs font-semibold capitalize rounded-md transition-colors ${
                        operation === op
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {op}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Output Format
                </label>
                <select
                  value={targetFormat}
                  disabled={running}
                  onChange={(e) => setTargetFormat(e.target.value as OutputImageFormat)}
                  className="px-3 py-1.5 text-xs font-semibold uppercase border border-slate-300 rounded-lg bg-white"
                >
                  <option value="webp">WebP</option>
                  <option value="jpg">JPG</option>
                  <option value="png">PNG</option>
                  <option value="avif">AVIF</option>
                </select>
              </div>

              {operation === "compress" && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Quality ({quality}%)
                  </label>
                  <input
                    type="range"
                    min={15}
                    max={98}
                    value={quality}
                    disabled={running}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-28 accent-violet-700"
                  />
                </div>
              )}

              {operation === "resize" && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Max Width (px)
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={8000}
                    value={maxWidth}
                    disabled={running}
                    onChange={(e) => setMaxWidth(Number(e.target.value) || 1200)}
                    className="w-24 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {running ? (
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Cancel Queue</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startBatch}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-700 text-white text-xs font-semibold hover:bg-violet-800"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Process All ({items.length})</span>
                </button>
              )}

              {completed.length > 0 && (
                <button
                  type="button"
                  disabled={zipping}
                  onClick={downloadAllZip}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  {zipping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
                  <span>Download ZIP ({completed.length})</span>
                </button>
              )}
            </div>
          </div>

          {statusMessage && (
            <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-medium text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{statusMessage}</span>
            </div>
          )}

          <div className="divide-y divide-slate-200">
            {items.map((item) => {
              const delta = item.result
                ? calcSavingsPercent(item.originalSize, item.result.sizeBytes)
                : null;
              return (
                <div
                  key={item.id}
                  className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate max-w-xs">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {formatBytes(item.originalSize)}
                        {item.result && (
                          <>
                            {" "}
                            → {formatBytes(item.result.sizeBytes)} ({delta?.label})
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium capitalize text-slate-500">
                      {item.status}
                    </span>
                    {item.status === "done" && item.result && (
                      <button
                        type="button"
                        onClick={() => triggerDownload(item.result!.blob, item.result!.filename)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={running}
                      aria-label={`Remove ${item.name}`}
                      onClick={() => setItems((prev) => prev.filter((it) => it.id !== item.id))}
                      className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-40"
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
