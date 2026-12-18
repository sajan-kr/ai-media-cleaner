import React, { useState, useEffect } from "react";
import { AlertTriangle, Download, Loader2, RotateCcw, SlidersHorizontal } from "lucide-react";
import { DropZone } from "../components/DropZone";
import { BeforeAfterSlider } from "../components/BeforeAfterSlider";
import {
  calcSavingsPercent,
  formatBytes,
  loadImageSourceFromFile,
  loadImageSourceFromUrl,
  processImageOutput,
  triggerDownload,
  validateImageFile,
} from "../utils/imageProcessor";
import type { OutputImageFormat, ProcessedImageResult, SampleAsset } from "../types/media";

interface ImageCompressorToolProps {
  initialFile?: File | null;
}

export const ImageCompressorTool: React.FC<ImageCompressorToolProps> = ({ initialFile }) => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [filename, setFilename] = useState<string>("photo.jpg");
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [originalSize, setOriginalSize] = useState<number>(0);

  const [format, setFormat] = useState<OutputImageFormat>("webp");
  const [quality, setQuality] = useState<number>(78);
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
      setDimensions({ w: loaded.width, h: loaded.height });
      setOriginalSize(file.size);
      const ext = file.name.split(".").pop()?.toLowerCase();
      if (ext === "png") setFormat("png");
      else if (ext === "webp") setFormat("webp");
      else setFormat("jpg");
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
      setDimensions({ w: loaded.width, h: loaded.height });
      setOriginalSize(loaded.file.size);
      setFormat("jpg");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load sample.");
    }
  };

  const runCompress = async () => {
    if (!sourceUrl) return;
    setError(null);
    setProcessing(true);
    try {
      const out = await processImageOutput({
        sourceDataUrl: sourceUrl,
        filename,
        targetFormat: format,
        quality,
        preferServerForPngCompression: format === "png",
      });
      setResult(out);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Compression failed.");
    } finally {
      setProcessing(false);
    }
  };

  const savings = result ? calcSavingsPercent(originalSize, result.sizeBytes) : null;

  return (
    <div className="space-y-6">
      {!sourceUrl ? (
        <DropZone
          onFilesSelected={handleFiles}
          onSampleSelected={handleSample}
          title="Drop a JPG, PNG, or WebP image to compress"
          subtitle="Adjust quality with real-time byte metrics and transparent PNG quantization."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 truncate max-w-xs sm:max-w-md">
                  {filename}
                </h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  {dimensions.w} × {dimensions.h} px · Original {formatBytes(originalSize)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSourceUrl(null);
                  setResult(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Image</span>
              </button>
            </div>

            {result ? (
              <BeforeAfterSlider
                beforeSrc={sourceUrl}
                afterSrc={result.dataUrl}
                beforeLabel={`Original (${formatBytes(originalSize)})`}
                afterLabel={`Compressed (${formatBytes(result.sizeBytes)})`}
              />
            ) : (
              <div className="flex items-center justify-center bg-slate-100 rounded-xl border border-slate-200 p-4 min-h-[320px]">
                <img
                  src={sourceUrl}
                  alt={filename}
                  referrerPolicy="no-referrer"
                  className="max-h-[420px] w-auto object-contain rounded"
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            <div>
              <span className="block font-display text-sm font-semibold text-slate-900 mb-2">
                Output Format
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(["jpg", "png", "webp"] as OutputImageFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      setFormat(fmt);
                      setResult(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-semibold uppercase border transition-colors ${
                      format === fmt
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="compress-quality"
                  className="font-display text-sm font-semibold text-slate-900"
                >
                  Compression Quality
                </label>
                <span className="font-mono text-sm font-semibold text-violet-700 tabular-nums">
                  {quality}%
                </span>
              </div>
              <input
                id="compress-quality"
                type="range"
                min={10}
                max={98}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-violet-700"
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                <span>Smallest file</span>
                <span>Balanced (75–85)</span>
                <span>Max detail</span>
              </div>
            </div>

            <button
              type="button"
              disabled={processing}
              onClick={runCompress}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-700 text-white text-sm font-semibold hover:bg-violet-800 disabled:opacity-50 transition-colors"
            >
              {processing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <SlidersHorizontal className="w-4 h-4" />
              )}
              <span>{processing ? "Compressing..." : "Compress Image"}</span>
            </button>

            {result && savings && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div>
                    <div className="text-[11px] text-slate-500">Original</div>
                    <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums mt-0.5">
                      {formatBytes(originalSize)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Optimized</div>
                    <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums mt-0.5">
                      {formatBytes(result.sizeBytes)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Result</div>
                    <div
                      className={`font-mono text-xs font-semibold tabular-nums mt-0.5 ${
                        savings.saved ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      {savings.label}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => triggerDownload(result.blob, result.filename)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Optimized {format.toUpperCase()}</span>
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
