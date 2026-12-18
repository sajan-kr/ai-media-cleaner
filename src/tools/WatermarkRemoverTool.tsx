import React, { useState, useRef } from "react";
import {
  AlertTriangle,
  Check,
  Download,
  Loader2,
  Plus,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  SquareDashed,
  Trash2,
} from "lucide-react";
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
import { SAMPLE_ASSETS } from "../data/catalog";
import type { SampleAsset, WatermarkRegion } from "../types/media";

interface WatermarkRemoverToolProps {
  initialFile?: File | null;
}

export const WatermarkRemoverTool: React.FC<WatermarkRemoverToolProps> = ({ initialFile }) => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceMime, setSourceMime] = useState<string>("image/png");
  const [filename, setFilename] = useState<string>("cleaned-image.png");
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [originalSize, setOriginalSize] = useState<number>(0);

  const [permissionConfirmed, setPermissionConfirmed] = useState<boolean>(false);
  const [targetText, setTargetText] = useState<string>("");
  const [regions, setRegions] = useState<WatermarkRegion[]>([]);
  const [detectionSummary, setDetectionSummary] = useState<string | null>(null);

  const [drawMode, setDrawMode] = useState<boolean>(false);
  const [draftBox, setDraftBox] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const previewWrapRef = useRef<HTMLDivElement>(null);

  const [detecting, setDetecting] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);

  React.useEffect(() => {
    if (initialFile) {
      handleFiles([initialFile]);
    }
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
    setResultUrl(null);
    setRegions([]);
    setDetectionSummary(null);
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
    setResultUrl(null);
    setRegions([]);
    setDetectionSummary(null);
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

  const loadWatermarkedDemo = async () => {
    setError(null);
    setResultUrl(null);
    setRegions([]);
    setDetectionSummary(null);
    try {
      const villa = SAMPLE_ASSETS[2];
      const img = await loadHtmlImage(villa.url);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");
      ctx.drawImage(img, 0, 0);

      // Render a realistic removable sample watermark overlay for testing AI detection & inpainting
      ctx.save();
      ctx.font = `700 ${Math.round(canvas.width * 0.042)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
      ctx.textAlign = "center";
      ctx.translate(canvas.width * 0.5, canvas.height * 0.52);
      ctx.rotate(-0.22);
      ctx.fillText("STUDIO PROOF · DRAFT", 0, 0);
      ctx.restore();

      ctx.save();
      ctx.font = `600 ${Math.round(canvas.width * 0.018)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.fillText("2026-12-18  PREVIEW", Math.round(canvas.width * 0.04), Math.round(canvas.height * 0.92));
      ctx.restore();

      const dataUrl = canvas.toDataURL("image/jpeg", 0.93);
      const blob = await (await fetch(dataUrl)).blob();
      setSourceUrl(dataUrl);
      setSourceMime("image/jpeg");
      setFilename("coastal-villa-proof.jpg");
      setDimensions({ w: canvas.width, h: canvas.height });
      setOriginalSize(blob.size);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not prepare demo image.");
    }
  };

  const runAutoDetect = async () => {
    if (!sourceUrl) return;
    setError(null);
    setDetecting(true);
    setProgressText("Scanning image for watermarks, stamps, and overlays...");
    try {
      const resp = await fetch("/api/ai/detect-watermarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageData: sourceUrl,
          mimeType: sourceMime,
          targetText: targetText.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || "Watermark detection failed.");
      }

      const detected: WatermarkRegion[] = (data.regions || []).map(
        (r: Omit<WatermarkRegion, "id" | "enabled">, idx: number) => ({
          ...r,
          id: `det-${Date.now()}-${idx}`,
          enabled: true,
        })
      );

      setRegions(detected);
      setDetectionSummary(
        detected.length > 0
          ? `${data.summary} (${detected.length} region${detected.length > 1 ? "s" : ""} selected)`
          : data.summary || "No removable watermark detected. You can enter target text or draw a region box."
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Detection error.");
    } finally {
      setDetecting(false);
      setProgressText("");
    }
  };

  const runAiRemoval = async () => {
    if (!sourceUrl) return;
    if (!permissionConfirmed) {
      setError("Please confirm that you own or have permission to edit this image.");
      return;
    }

    const activeRegions = regions.filter((r) => r.enabled);
    if (activeRegions.length === 0 && !targetText.trim()) {
      setError("Run Auto-Detect Watermarks first, or enter watermark text / draw a region box.");
      return;
    }

    setError(null);
    setProcessing(true);
    setProgressText("Reconstructing underlying textures with AI inpainting...");
    try {
      const resp = await fetch("/api/ai/remove-watermark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageData: sourceUrl,
          mimeType: sourceMime,
          regions: activeRegions.map(({ ymin, xmin, ymax, xmax, label }) => ({
            ymin,
            xmin,
            ymax,
            xmax,
            label,
          })),
          targetText: targetText.trim() || undefined,
          permissionConfirmed: true,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || "Watermark removal failed.");
      }
      setResultUrl(data.dataUrl);
      setResultSize(data.sizeBytes);
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI reconstruction failed.");
    } finally {
      setProcessing(false);
      setProgressText("");
    }
  };

  const toNormalizedCoords = (clientX: number, clientY: number) => {
    const el = previewWrapRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1000, ((clientX - rect.left) / rect.width) * 1000));
    const y = Math.max(0, Math.min(1000, ((clientY - rect.top) / rect.height) * 1000));
    return { x, y };
  };

  const handleBoxPointerDown = (e: React.PointerEvent) => {
    if (!drawMode) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const pt = toNormalizedCoords(e.clientX, e.clientY);
    setDraftBox({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
  };

  const handleBoxPointerMove = (e: React.PointerEvent) => {
    if (!drawMode || !draftBox) return;
    const pt = toNormalizedCoords(e.clientX, e.clientY);
    setDraftBox((prev) => (prev ? { ...prev, x2: pt.x, y2: pt.y } : null));
  };

  const handleBoxPointerUp = () => {
    if (!drawMode || !draftBox) return;
    const xmin = Math.min(draftBox.x1, draftBox.x2);
    const xmax = Math.max(draftBox.x1, draftBox.x2);
    const ymin = Math.min(draftBox.y1, draftBox.y2);
    const ymax = Math.max(draftBox.y1, draftBox.y2);
    if (xmax - xmin > 12 && ymax - ymin > 12) {
      setRegions((prev) => [
        ...prev,
        {
          id: `manual-${Date.now()}`,
          ymin: Math.round(ymin),
          xmin: Math.round(xmin),
          ymax: Math.round(ymax),
          xmax: Math.round(xmax),
          label: `Custom Region ${prev.length + 1}`,
          type: "region",
          confidence: 1,
          enabled: true,
        },
      ]);
    }
    setDraftBox(null);
    setDrawMode(false);
  };

  const resetAll = () => {
    setSourceUrl(null);
    setResultUrl(null);
    setRegions([]);
    setDetectionSummary(null);
    setTargetText("");
    setError(null);
  };

  return (
    <div className="space-y-6">
      {!sourceUrl ? (
        <div className="space-y-4">
          <DropZone
            onFilesSelected={handleFiles}
            onSampleSelected={handleSample}
            title="Drop an image to detect & remove watermarks"
            subtitle="Automatic AI detection + texture-aware inpainting. Preserves full original dimensions."
            hint="Supported formats: PNG, JPG, WebP up to 25 MB"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
            <div className="text-xs text-slate-600">
              Want to test automatic watermark detection right now? Generate a sample proof image with overlay stamps.
            </div>
            <button
              type="button"
              onClick={loadWatermarkedDemo}
              className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-800 hover:border-violet-500 hover:text-violet-700 transition-colors whitespace-nowrap"
            >
              Load Watermarked Demo Photo
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Main Viewport */}
          <div className="lg:col-span-8 space-y-4">
            {resultUrl ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      Reconstructed Result
                    </h3>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      {dimensions.w} × {dimensions.h} px · Original {formatBytes(originalSize)} · Output{" "}
                      {formatBytes(resultSize)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setResultUrl(null)}
                      className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      Adjust Regions
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerDownload(resultUrl, `cleaned-${filename}`)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download Full Resolution</span>
                    </button>
                  </div>
                </div>

                <BeforeAfterSlider
                  beforeSrc={sourceUrl}
                  afterSrc={resultUrl}
                  beforeLabel="Original"
                  afterLabel="AI Reconstructed"
                />
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 truncate max-w-xs sm:max-w-md">
                      {filename}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      {dimensions.w} × {dimensions.h} px · {formatBytes(originalSize)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDrawMode((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        drawMode
                          ? "bg-violet-700 text-white border-violet-700"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <SquareDashed className="w-3.5 h-3.5" />
                      <span>{drawMode ? "Drag Box on Image..." : "Add Region Box"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetAll}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>New Image</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-center bg-slate-100 rounded-xl border border-slate-200 p-3 overflow-hidden">
                  <div
                    ref={previewWrapRef}
                    onPointerDown={handleBoxPointerDown}
                    onPointerMove={handleBoxPointerMove}
                    onPointerUp={handleBoxPointerUp}
                    className={`relative inline-block max-w-full select-none ${
                      drawMode ? "cursor-crosshair" : ""
                    }`}
                  >
                    <img
                      src={sourceUrl}
                      alt={filename}
                      referrerPolicy="no-referrer"
                      className="block max-h-[460px] w-auto max-w-full rounded pointer-events-none"
                    />

                    {/* Detected / Selected Region Overlays */}
                    {regions.map((r) => (
                      <div
                        key={r.id}
                        style={{
                          top: `${r.ymin / 10}%`,
                          left: `${r.xmin / 10}%`,
                          height: `${(r.ymax - r.ymin) / 10}%`,
                          width: `${(r.xmax - r.xmin) / 10}%`,
                        }}
                        className={`absolute border-2 rounded-sm transition-opacity pointer-events-none ${
                          r.enabled
                            ? "border-violet-500 bg-violet-500/20"
                            : "border-slate-400/50 bg-slate-400/10 opacity-40"
                        }`}
                      >
                        <span className="absolute -top-5 left-0 px-1.5 py-0.5 text-[10px] font-medium bg-slate-900 text-white rounded whitespace-nowrap">
                          {r.label}
                        </span>
                      </div>
                    ))}

                    {draftBox && (
                      <div
                        style={{
                          top: `${Math.min(draftBox.y1, draftBox.y2) / 10}%`,
                          left: `${Math.min(draftBox.x1, draftBox.x2) / 10}%`,
                          height: `${Math.abs(draftBox.y2 - draftBox.y1) / 10}%`,
                          width: `${Math.abs(draftBox.x2 - draftBox.x1) / 10}%`,
                        }}
                        className="absolute border-2 border-dashed border-violet-600 bg-violet-500/20 pointer-events-none"
                      />
                    )}
                  </div>
                </div>

                {detectionSummary && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                    {detectionSummary}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right Controls Panel */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            <div>
              <h4 className="font-display text-sm font-semibold text-slate-900">
                1. Automatic Detection
              </h4>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                AI scans the frame for text overlays, corner logos, and date stamps without manual brushing.
              </p>
              <button
                type="button"
                disabled={detecting || processing}
                onClick={runAutoDetect}
                className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                {detecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ScanSearch className="w-4 h-4" />
                )}
                <span>{detecting ? "Scanning Image..." : "Auto-Detect Watermarks"}</span>
              </button>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <label
                htmlFor="wm-target-text"
                className="block font-display text-sm font-semibold text-slate-900"
              >
                2. Target Text or Region (Optional)
              </label>
              <p className="mt-1 text-xs text-slate-500">
                Specify watermark text to target, or use Add Region Box above to mark an area.
              </p>
              <input
                id="wm-target-text"
                type="text"
                value={targetText}
                onChange={(e) => setTargetText(e.target.value)}
                placeholder="e.g. DRAFT, © 2026, 2026-12-18"
                className="mt-2.5 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-violet-600"
              />
            </div>

            {regions.length > 0 && (
              <div className="border-t border-slate-200 pt-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Selected Regions ({regions.filter((r) => r.enabled).length}/{regions.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setRegions([])}
                    className="text-xs text-slate-500 hover:text-red-600"
                  >
                    Clear All
                  </button>
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                  {regions.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setRegions((prev) =>
                            prev.map((item) =>
                              item.id === r.id ? { ...item, enabled: !item.enabled } : item
                            )
                          )
                        }
                        className="flex items-center gap-2 min-w-0 text-left"
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                            r.enabled
                              ? "bg-violet-700 border-violet-700 text-white"
                              : "bg-white border-slate-300"
                          }`}
                        >
                          {r.enabled && <Check className="w-3 h-3" />}
                        </span>
                        <span className="truncate font-medium text-slate-800">{r.label}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${r.label}`}
                        onClick={() => setRegions((prev) => prev.filter((item) => item.id !== r.id))}
                        className="text-slate-400 hover:text-red-600 p-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-slate-200 pt-4 space-y-3">
              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={permissionConfirmed}
                  onChange={(e) => setPermissionConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-violet-700 focus:ring-violet-600"
                />
                <span>
                  I confirm I own this image or hold explicit permission to remove overlays from it.
                </span>
              </label>

              <button
                type="button"
                disabled={processing || detecting || !permissionConfirmed}
                onClick={runAiRemoval}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-700 text-white text-sm font-semibold hover:bg-violet-800 disabled:opacity-50 transition-colors"
              >
                {processing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4 rotate-45" />
                )}
                <span>{processing ? "Reconstructing..." : "Remove Watermark with AI"}</span>
              </button>

              {progressText && (
                <p className="text-xs text-violet-700 font-medium text-center">{progressText}</p>
              )}

              {error && (
                <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-start gap-2 text-[11px] text-slate-500 pt-1">
                <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  Cloud AI inpainting reconstructs only masked regions and composites untouched pixels bit-exact from your original file. Temporary buffers are cleared immediately.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
