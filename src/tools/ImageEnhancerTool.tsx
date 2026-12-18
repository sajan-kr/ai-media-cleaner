import React, { useState, useEffect } from "react";
import { AlertTriangle, Download, Loader2, RotateCcw, Sliders, Sparkles } from "lucide-react";
import { DropZone } from "../components/DropZone";
import { BeforeAfterSlider } from "../components/BeforeAfterSlider";
import {
  enhanceImageInBrowser,
  formatBytes,
  loadImageSourceFromFile,
  loadImageSourceFromUrl,
  triggerDownload,
  validateImageFile,
  type EnhancementSettings,
} from "../utils/imageProcessor";
import type { ProcessedImageResult, SampleAsset } from "../types/media";

interface ImageEnhancerToolProps {
  initialFile?: File | null;
}

const DEFAULT_SETTINGS: EnhancementSettings = {
  brightness: 4,
  contrast: 10,
  saturation: 8,
  sharpness: 25,
  denoise: 0,
};

export const ImageEnhancerTool: React.FC<ImageEnhancerToolProps> = ({ initialFile }) => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceMime, setSourceMime] = useState<string>("image/png");
  const [filename, setFilename] = useState<string>("enhanced.png");
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [originalSize, setOriginalSize] = useState<number>(0);

  const [settings, setSettings] = useState<EnhancementSettings>(DEFAULT_SETTINGS);
  const [processing, setProcessing] = useState(false);
  const [upscaling, setUpscaling] = useState(false);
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
      setSourceMime(loaded.mimeType);
      setFilename(file.name);
      setDims({ w: loaded.width, h: loaded.height });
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
      setSourceMime("image/jpeg");
      setFilename(sample.filename);
      setDims({ w: loaded.width, h: loaded.height });
      setOriginalSize(loaded.file.size);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load sample.");
    }
  };

  const runLocalEnhance = async () => {
    if (!sourceUrl) return;
    setError(null);
    setProcessing(true);
    try {
      const out = await enhanceImageInBrowser(sourceUrl, settings, "png");
      setResult(out);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Enhancement failed.");
    } finally {
      setProcessing(false);
    }
  };

  const runAiUpscale = async (targetSize: "2K" | "4K") => {
    if (!sourceUrl) return;
    setError(null);
    setUpscaling(true);
    try {
      const resp = await fetch("/api/ai/upscale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageData: result ? result.dataUrl : sourceUrl,
          mimeType: result ? result.mimeType : sourceMime,
          targetSize,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || "AI upscaling failed.");
      }
      const blob = await (await fetch(data.dataUrl)).blob();
      setResult({
        dataUrl: data.dataUrl,
        blob,
        width: data.width,
        height: data.height,
        sizeBytes: blob.size,
        mimeType: data.mimeType,
        filename: `upscaled-${targetSize}-${filename.replace(/\.[^.]+$/, "")}.png`,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI upscaling failed.");
    } finally {
      setUpscaling(false);
    }
  };

  return (
    <div className="space-y-6">
      {!sourceUrl ? (
        <DropZone
          onFilesSelected={handleFiles}
          onSampleSelected={handleSample}
          title="Drop an image to sharpen, denoise, color-balance, or AI upscale"
          subtitle="Local convolution sharpening & noise reduction plus optional 2K / 4K AI upscaling."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 truncate max-w-xs">
                  {filename}
                </h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  Source: {dims.w} × {dims.h} px ({formatBytes(originalSize)})
                  {result ? ` · Output: ${result.width} × ${result.height} px (${formatBytes(result.sizeBytes)})` : ""}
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
                beforeLabel="Original"
                afterLabel="Enhanced"
              />
            ) : (
              <div className="flex items-center justify-center bg-slate-100 rounded-xl border border-slate-200 p-4 min-h-[340px]">
                <img
                  src={sourceUrl}
                  alt={filename}
                  referrerPolicy="no-referrer"
                  className="max-h-[420px] w-auto object-contain rounded"
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-sm font-semibold text-slate-900">
                Tone & Detail Controls
              </h4>
              <button
                type="button"
                onClick={() => setSettings({ brightness: 0, contrast: 0, saturation: 0, sharpness: 0, denoise: 0 })}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Reset
              </button>
            </div>

            {(
              [
                { key: "sharpness", label: "Sharpening", min: 0, max: 100 },
                { key: "denoise", label: "Noise Reduction", min: 0, max: 100 },
                { key: "brightness", label: "Brightness", min: -50, max: 50 },
                { key: "contrast", label: "Contrast", min: -50, max: 50 },
                { key: "saturation", label: "Saturation", min: -50, max: 50 },
              ] as const
            ).map((ctrl) => (
              <div key={ctrl.key}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor={`enh-${ctrl.key}`} className="font-medium text-slate-700">
                    {ctrl.label}
                  </label>
                  <span className="font-mono text-slate-600 tabular-nums">{settings[ctrl.key]}</span>
                </div>
                <input
                  id={`enh-${ctrl.key}`}
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  value={settings[ctrl.key]}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, [ctrl.key]: Number(e.target.value) }))
                  }
                  className="w-full accent-violet-700"
                />
              </div>
            ))}

            <button
              type="button"
              disabled={processing || upscaling}
              onClick={runLocalEnhance}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sliders className="w-4 h-4" />}
              <span>{processing ? "Applying Filters..." : "Apply Enhancements"}</span>
            </button>

            <div className="border-t border-slate-200 pt-4 space-y-2.5">
              <div className="text-xs font-semibold text-slate-900">AI Super-Resolution Upscale</div>
              <p className="text-[11px] text-slate-500">
                Uses Cloud AI image reconstruction to upscale clarity to 2K or 4K resolution.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={upscaling || processing}
                  onClick={() => runAiUpscale("2K")}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-violet-700 text-white text-xs font-semibold hover:bg-violet-800 disabled:opacity-50"
                >
                  {upscaling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>AI Upscale 2K</span>
                </button>
                <button
                  type="button"
                  disabled={upscaling || processing}
                  onClick={() => runAiUpscale("4K")}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-violet-300 bg-violet-50 text-violet-900 text-xs font-semibold hover:bg-violet-100 disabled:opacity-50"
                >
                  {upscaling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>AI Upscale 4K</span>
                </button>
              </div>
            </div>

            {result && (
              <div className="border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => triggerDownload(result.blob, result.filename)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Enhanced Image</span>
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
