import React, { useState } from "react";
import { AlertTriangle, Download, Layers, Loader2, RotateCcw, ShieldCheck } from "lucide-react";
import { DropZone } from "../components/DropZone";
import { BeforeAfterSlider } from "../components/BeforeAfterSlider";
import {
  formatBytes,
  loadHtmlImage,
  loadImageSourceFromFile,
  loadImageSourceFromUrl,
  triggerDownload,
  validateImageFile,
} from "../utils/imageProcessor";
import type { SampleAsset } from "../types/media";

interface BackgroundRemoverToolProps {
  initialFile?: File | null;
}

const BG_PRESETS = [
  { id: "transparent", label: "Transparent", color: "" },
  { id: "white", label: "White", color: "#FFFFFF" },
  { id: "black", label: "Black", color: "#0F172A" },
  { id: "slate", label: "Studio Gray", color: "#F1F5F9" },
  { id: "violet", label: "Brand Violet", color: "#6D28D9" },
];

export const BackgroundRemoverTool: React.FC<BackgroundRemoverToolProps> = ({ initialFile }) => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceMime, setSourceMime] = useState<string>("image/png");
  const [filename, setFilename] = useState<string>("cutout.png");
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [originalSize, setOriginalSize] = useState<number>(0);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [cutoutSize, setCutoutSize] = useState<number>(0);

  const [bgMode, setBgMode] = useState<string>("transparent");
  const [customColor, setCustomColor] = useState<string>("#EEF2FF");

  React.useEffect(() => {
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
    setCutoutUrl(null);
    try {
      const loaded = await loadImageSourceFromFile(file);
      setSourceUrl(loaded.dataUrl);
      setSourceMime(loaded.mimeType);
      setFilename(file.name);
      setDimensions({ w: loaded.width, h: loaded.height });
      setOriginalSize(file.size);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load image.");
    }
  };

  const handleSample = async (sample: SampleAsset) => {
    setError(null);
    setCutoutUrl(null);
    try {
      const loaded = await loadImageSourceFromUrl(sample.url, sample.filename);
      setSourceUrl(loaded.dataUrl);
      setSourceMime("image/jpeg");
      setFilename(sample.filename);
      setDimensions({ w: loaded.width, h: loaded.height });
      setOriginalSize(loaded.file.size);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load sample.");
    }
  };

  const runRemoveBackground = async () => {
    if (!sourceUrl) return;
    setError(null);
    setProcessing(true);
    try {
      const resp = await fetch("/api/ai/remove-background", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageData: sourceUrl,
          mimeType: sourceMime,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || "Background removal failed.");
      }
      setCutoutUrl(data.dataUrl);
      setCutoutSize(data.sizeBytes);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to remove background.");
    } finally {
      setProcessing(false);
    }
  };

  const activeHexColor =
    bgMode === "transparent"
      ? undefined
      : bgMode === "custom"
      ? customColor
      : BG_PRESETS.find((p) => p.id === bgMode)?.color;

  const downloadCutout = async () => {
    if (!cutoutUrl) return;
    const baseName = filename.replace(/\.[^.]+$/, "");
    if (!activeHexColor) {
      triggerDownload(cutoutUrl, `${baseName}-transparent.png`);
      return;
    }

    // Composite chosen solid background onto transparent cutout via Canvas
    const img = await loadHtmlImage(cutoutUrl);
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = activeHexColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) triggerDownload(blob, `${baseName}-cutout.png`);
    }, "image/png");
  };

  return (
    <div className="space-y-6">
      {!sourceUrl ? (
        <DropZone
          onFilesSelected={handleFiles}
          onSampleSelected={handleSample}
          title="Drop a portrait, product, or object to remove its background"
          subtitle="Automatic AI subject detection exports transparent RGBA PNGs with clean hair and edge detail."
          hint="Try the Studio Portrait or Titanium Chronograph sample below"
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
                  {cutoutSize > 0 ? ` · PNG Cutout ${formatBytes(cutoutSize)}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSourceUrl(null);
                  setCutoutUrl(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Image</span>
              </button>
            </div>

            {cutoutUrl ? (
              <BeforeAfterSlider
                beforeSrc={sourceUrl}
                afterSrc={cutoutUrl}
                beforeLabel="Original"
                afterLabel={activeHexColor ? "Custom Backdrop" : "Transparent PNG"}
                checkerboard={!activeHexColor}
                customBgColor={activeHexColor}
              />
            ) : (
              <div className="flex items-center justify-center bg-slate-100 rounded-xl border border-slate-200 p-4 min-h-[340px]">
                <img
                  src={sourceUrl}
                  alt={filename}
                  referrerPolicy="no-referrer"
                  className="max-h-[440px] w-auto object-contain rounded"
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            <div>
              <h4 className="font-display text-sm font-semibold text-slate-900">
                Automatic Background Removal
              </h4>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Isolates people, hair strands, and products automatically—no manual brushing required.
              </p>
              <button
                type="button"
                disabled={processing}
                onClick={runRemoveBackground}
                className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-700 text-white text-sm font-semibold hover:bg-violet-800 disabled:opacity-50 transition-colors"
              >
                {processing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Layers className="w-4 h-4" />
                )}
                <span>{processing ? "Isolating Subject..." : "Remove Background"}</span>
              </button>
            </div>

            {cutoutUrl && (
              <>
                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <span className="block font-display text-sm font-semibold text-slate-900">
                    Background Backdrop
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {BG_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setBgMode(preset.id)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                          bgMode === preset.id
                            ? "border-violet-600 bg-violet-50 text-violet-900"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded border border-slate-300 shrink-0 ${
                            preset.id === "transparent" ? "checkerboard-bg" : ""
                          }`}
                          style={preset.color ? { backgroundColor: preset.color } : undefined}
                        />
                        <span className="truncate">{preset.label}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setBgMode("custom")}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                        bgMode === "custom"
                          ? "border-violet-600 bg-violet-50 text-violet-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded border border-slate-300 shrink-0"
                        style={{ backgroundColor: customColor }}
                      />
                      <span>Custom Color</span>
                    </button>
                  </div>

                  {bgMode === "custom" && (
                    <div className="flex items-center gap-3 pt-1">
                      <input
                        type="color"
                        aria-label="Choose custom background color"
                        value={customColor}
                        onChange={(e) => setCustomColor(e.target.value)}
                        className="w-10 h-9 p-0.5 rounded border border-slate-300 cursor-pointer"
                      />
                      <span className="font-mono text-xs text-slate-600 uppercase">
                        {customColor}
                      </span>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    onClick={downloadCutout}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {activeHexColor ? "Download Composite PNG" : "Download Transparent PNG"}
                    </span>
                  </button>
                </div>
              </>
            )}

            {error && (
              <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-start gap-2 text-[11px] text-slate-500 border-t border-slate-200 pt-3">
              <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                Processed securely via Cloud AI segmentation. Input buffers are discarded immediately after cutout generation.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
