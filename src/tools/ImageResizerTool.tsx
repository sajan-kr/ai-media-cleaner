import React, { useState, useEffect } from "react";
import { AlertTriangle, Download, Link2, Link2Off, Loader2, Maximize2, RotateCcw } from "lucide-react";
import { DropZone } from "../components/DropZone";
import {
  formatBytes,
  loadImageSourceFromFile,
  loadImageSourceFromUrl,
  processImageOutput,
  triggerDownload,
  validateImageFile,
} from "../utils/imageProcessor";
import type { OutputImageFormat, ProcessedImageResult, SampleAsset } from "../types/media";

interface ImageResizerToolProps {
  initialFile?: File | null;
}

const SOCIAL_PRESETS = [
  { label: "Instagram Square", w: 1080, h: 1080 },
  { label: "Instagram Portrait", w: 1080, h: 1350 },
  { label: "Instagram Story", w: 1080, h: 1920 },
  { label: "Facebook Post", w: 1200, h: 630 },
  { label: "Facebook Cover", w: 820, h: 312 },
  { label: "LinkedIn Post", w: 1200, h: 627 },
  { label: "LinkedIn Banner", w: 1584, h: 396 },
  { label: "YouTube Thumbnail", w: 1280, h: 720 },
];

export const ImageResizerTool: React.FC<ImageResizerToolProps> = ({ initialFile }) => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [filename, setFilename] = useState<string>("resized.png");
  const [origDims, setOrigDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [originalSize, setOriginalSize] = useState<number>(0);

  const [width, setWidth] = useState<number>(1080);
  const [height, setHeight] = useState<number>(1080);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [format, setFormat] = useState<OutputImageFormat>("png");
  const [quality, setQuality] = useState<number>(92);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedImageResult | null>(null);

  useEffect(() => {
    if (initialFile) handleFiles([initialFile]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setResult(null);
    try {
      const loaded = await loadImageSourceFromFile(file);
      setSourceUrl(loaded.dataUrl);
      setFilename(file.name);
      setOrigDims({ w: loaded.width, h: loaded.height });
      setWidth(loaded.width);
      setHeight(loaded.height);
      setOriginalSize(file.size);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load image.");
    }
  };

  const handleSample = async (sample: SampleAsset) => {
    setError(null);
    setResult(null);
    try {
      const loaded = await loadImageSourceFromUrl(sample.url, sample.filename);
      setSourceUrl(loaded.dataUrl);
      setFilename(sample.filename);
      setOrigDims({ w: loaded.width, h: loaded.height });
      setWidth(loaded.width);
      setHeight(loaded.height);
      setOriginalSize(loaded.file.size);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load sample.");
    }
  };

  const onWidthChange = (nextW: number) => {
    const safeW = Math.max(1, Math.min(12000, nextW || 1));
    setWidth(safeW);
    if (lockAspect && origDims.w > 0 && origDims.h > 0) {
      setHeight(Math.max(1, Math.round((safeW / origDims.w) * origDims.h)));
    }
  };

  const onHeightChange = (nextH: number) => {
    const safeH = Math.max(1, Math.min(12000, nextH || 1));
    setHeight(safeH);
    if (lockAspect && origDims.w > 0 && origDims.h > 0) {
      setWidth(Math.max(1, Math.round((safeH / origDims.h) * origDims.w)));
    }
  };

  const applyPreset = (w: number, h: number) => {
    setLockAspect(false);
    setWidth(w);
    setHeight(h);
    setResult(null);
  };

  const runResize = async () => {
    if (!sourceUrl) return;
    setError(null);
    setProcessing(true);
    try {
      const out = await processImageOutput({
        sourceDataUrl: sourceUrl,
        filename,
        targetFormat: format,
        quality,
        width,
        height,
      });
      setResult(out);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Resize failed.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {!sourceUrl ? (
        <DropZone
          onFilesSelected={handleFiles}
          onSampleSelected={handleSample}
          title="Drop an image to resize to exact dimensions or social presets"
          subtitle="Instant high-quality resampling in your browser for Instagram, Facebook, LinkedIn, and YouTube."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 truncate max-w-xs">
                  {filename}
                </h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  Original {origDims.w} × {origDims.h} px ({formatBytes(originalSize)}) → Target {width} × {height} px
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSourceUrl(null);
                  setResult(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Image</span>
              </button>
            </div>

            <div className="flex items-center justify-center bg-slate-100 rounded-xl border border-slate-200 p-4 min-h-[340px]">
              <img
                src={result ? result.dataUrl : sourceUrl}
                alt={filename}
                referrerPolicy="no-referrer"
                className="max-h-[420px] w-auto object-contain rounded shadow-xs"
              />
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-slate-900">
                  Custom Dimensions (px)
                </span>
                <button
                  type="button"
                  onClick={() => setLockAspect((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${
                    lockAspect
                      ? "border-violet-300 bg-violet-50 text-violet-800"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {lockAspect ? <Link2 className="w-3.5 h-3.5" /> : <Link2Off className="w-3.5 h-3.5" />}
                  <span>{lockAspect ? "Aspect Locked" : "Unlocked"}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="resize-w" className="block text-xs text-slate-500 mb-1">
                    Width
                  </label>
                  <input
                    id="resize-w"
                    type="number"
                    min={1}
                    max={12000}
                    value={width}
                    onChange={(e) => onWidthChange(Number(e.target.value))}
                    className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-violet-600"
                  />
                </div>
                <div>
                  <label htmlFor="resize-h" className="block text-xs text-slate-500 mb-1">
                    Height
                  </label>
                  <input
                    id="resize-h"
                    type="number"
                    min={1}
                    max={12000}
                    value={height}
                    onChange={(e) => onHeightChange(Number(e.target.value))}
                    className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-violet-600"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-2.5">
              <span className="block font-display text-sm font-semibold text-slate-900">
                Social Media Presets
              </span>
              <div className="grid grid-cols-2 gap-2">
                {SOCIAL_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyPreset(p.w, p.h)}
                    className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                      width === p.w && height === p.h
                        ? "border-violet-600 bg-violet-50 text-violet-900"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-xs font-medium text-slate-900 truncate">{p.label}</div>
                    <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {p.w} × {p.h}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Format</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as OutputImageFormat)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="png">PNG</option>
                  <option value="jpg">JPG</option>
                  <option value="webp">WebP</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Quality ({quality}%)
                </label>
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full mt-2 accent-violet-700"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={processing}
              onClick={runResize}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-700 text-white text-sm font-semibold hover:bg-violet-800 disabled:opacity-50 transition-colors"
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Maximize2 className="w-4 h-4" />}
              <span>{processing ? "Resizing..." : "Resize Image"}</span>
            </button>

            {result && (
              <div className="border-t border-slate-200 pt-4 space-y-2.5">
                <p className="text-xs text-slate-600 font-mono tabular-nums text-center">
                  Ready: {result.width} × {result.height} px · {formatBytes(result.sizeBytes)}
                </p>
                <button
                  type="button"
                  onClick={() => triggerDownload(result.blob, `resized-${result.filename}`)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Resized Image</span>
                </button>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
