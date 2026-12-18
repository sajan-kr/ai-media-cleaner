import React, { useState, useRef, useEffect } from "react";
import {
  Crop,
  Download,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { DropZone } from "../components/DropZone";
import {
  formatBytes,
  loadHtmlImage,
  loadImageSourceFromFile,
  loadImageSourceFromUrl,
  triggerDownload,
  validateImageFile,
} from "../utils/imageProcessor";
import type { OutputImageFormat, SampleAsset } from "../types/media";

interface ImageCropperToolProps {
  initialFile?: File | null;
}

type AspectPreset = { id: string; label: string; ratio: number | null };

const ASPECT_PRESETS: AspectPreset[] = [
  { id: "free", label: "Free", ratio: null },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "4:5", label: "4:5", ratio: 4 / 5 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
  { id: "9:16", label: "9:16", ratio: 9 / 16 },
];

export const ImageCropperTool: React.FC<ImageCropperToolProps> = ({ initialFile }) => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [filename, setFilename] = useState<string>("cropped.png");
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [rotateDeg, setRotateDeg] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);

  // Normalized crop rectangle in 0..1 relative to rotated image
  const [crop, setCrop] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0.1,
    y: 0.1,
    w: 0.8,
    h: 0.8,
  });
  const [aspectId, setAspectId] = useState<string>("free");
  const [format, setFormat] = useState<OutputImageFormat>("png");
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultInfo, setResultInfo] = useState<{ w: number; h: number; bytes: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<{
    mode: "move" | "se";
    startX: number;
    startY: number;
    orig: { x: number; y: number; w: number; h: number };
  } | null>(null);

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
    setResultUrl(null);
    try {
      const loaded = await loadImageSourceFromFile(file);
      setSourceUrl(loaded.dataUrl);
      setFilename(file.name);
      setDims({ w: loaded.width, h: loaded.height });
      setRotateDeg(0);
      setFlipH(false);
      setFlipV(false);
      setCrop({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load image.");
    }
  };

  const handleSample = async (sample: SampleAsset) => {
    setError(null);
    setResultUrl(null);
    try {
      const loaded = await loadImageSourceFromUrl(sample.url, sample.filename);
      setSourceUrl(loaded.dataUrl);
      setFilename(sample.filename);
      setDims({ w: loaded.width, h: loaded.height });
      setRotateDeg(0);
      setFlipH(false);
      setFlipV(false);
      setCrop({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load sample.");
    }
  };

  const effectiveDims =
    Math.abs(rotateDeg) % 180 === 90 ? { w: dims.h, h: dims.w } : { w: dims.w, h: dims.h };

  const selectAspect = (preset: AspectPreset) => {
    setAspectId(preset.id);
    if (!preset.ratio || effectiveDims.w === 0) return;

    const imgRatio = effectiveDims.w / effectiveDims.h;
    const targetRatio = preset.ratio;
    let w = 0.8;
    let h = (w * imgRatio) / targetRatio;
    if (h > 0.88) {
      h = 0.88;
      w = (h * targetRatio) / imgRatio;
    }
    setCrop({
      x: (1 - w) / 2,
      y: (1 - h) / 2,
      w,
      h,
    });
  };

  const onPointerDown = (mode: "move" | "se", e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragState.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...crop },
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const st = dragState.current;
    const box = stageRef.current?.getBoundingClientRect();
    if (!st || !box) return;

    const dx = (e.clientX - st.startX) / box.width;
    const dy = (e.clientY - st.startY) / box.height;

    if (st.mode === "move") {
      const nx = Math.max(0, Math.min(1 - st.orig.w, st.orig.x + dx));
      const ny = Math.max(0, Math.min(1 - st.orig.h, st.orig.y + dy));
      setCrop({ ...st.orig, x: nx, y: ny });
    } else {
      const preset = ASPECT_PRESETS.find((p) => p.id === aspectId);
      let nw = Math.max(0.08, Math.min(1 - st.orig.x, st.orig.w + dx));
      let nh = Math.max(0.08, Math.min(1 - st.orig.y, st.orig.h + dy));
      if (preset?.ratio && effectiveDims.w > 0) {
        const imgRatio = effectiveDims.w / effectiveDims.h;
        nh = (nw * imgRatio) / preset.ratio;
        if (st.orig.y + nh > 1) {
          nh = 1 - st.orig.y;
          nw = (nh * preset.ratio) / imgRatio;
        }
      }
      setCrop({ ...st.orig, w: nw, h: nh });
    }
  };

  const onPointerUp = () => {
    dragState.current = null;
  };

  const applyCrop = async () => {
    if (!sourceUrl) return;
    const img = await loadHtmlImage(sourceUrl);

    // 1. Render transformed (rotated & flipped) full canvas first
    const rad = (rotateDeg * Math.PI) / 180;
    const rotated = Math.abs(rotateDeg) % 180 === 90;
    const tw = rotated ? img.naturalHeight : img.naturalWidth;
    const th = rotated ? img.naturalWidth : img.naturalHeight;

    const workCanvas = document.createElement("canvas");
    workCanvas.width = tw;
    workCanvas.height = th;
    const wctx = workCanvas.getContext("2d");
    if (!wctx) return;

    wctx.save();
    wctx.translate(tw / 2, th / 2);
    wctx.rotate(rad);
    wctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    wctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    wctx.restore();

    // 2. Extract exact crop rectangle
    const sx = Math.round(crop.x * tw);
    const sy = Math.round(crop.y * th);
    const sw = Math.max(1, Math.round(crop.w * tw));
    const sh = Math.max(1, Math.round(crop.h * th));

    const outCanvas = document.createElement("canvas");
    outCanvas.width = sw;
    outCanvas.height = sh;
    const octx = outCanvas.getContext("2d");
    if (!octx) return;

    if (format === "jpg") {
      octx.fillStyle = "#ffffff";
      octx.fillRect(0, 0, sw, sh);
    }
    octx.drawImage(workCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

    const mime = format === "jpg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
    outCanvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setResultUrl(url);
        setResultInfo({ w: sw, h: sh, bytes: blob.size });
      },
      mime,
      0.94
    );
  };

  return (
    <div className="space-y-6">
      {!sourceUrl ? (
        <DropZone
          onFilesSelected={handleFiles}
          onSampleSelected={handleSample}
          title="Drop an image to crop, rotate, or flip"
          subtitle="Interactive drag-and-resize crop frame with 1:1, 4:5, 16:9, and 9:16 social presets."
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
                  Crop output: {Math.round(crop.w * effectiveDims.w)} ×{" "}
                  {Math.round(crop.h * effectiveDims.h)} px
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSourceUrl(null);
                  setResultUrl(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Image</span>
              </button>
            </div>

            <div className="flex items-center justify-center bg-slate-900 rounded-xl p-4 min-h-[360px] overflow-hidden">
              <div
                ref={stageRef}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                className="relative inline-block max-w-full select-none"
              >
                <img
                  src={sourceUrl}
                  alt={filename}
                  referrerPolicy="no-referrer"
                  style={{
                    transform: `rotate(${rotateDeg}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
                  }}
                  className="block max-h-[420px] w-auto max-w-full rounded pointer-events-none transition-transform duration-150"
                />

                {/* Dimmed overlay outside crop box */}
                <div
                  onPointerDown={(e) => onPointerDown("move", e)}
                  style={{
                    left: `${crop.x * 100}%`,
                    top: `${crop.y * 100}%`,
                    width: `${crop.w * 100}%`,
                    height: `${crop.h * 100}%`,
                    boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.58)",
                  }}
                  className="absolute border-2 border-white cursor-move"
                >
                  {/* Rule-of-thirds gridlines */}
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                    <div className="border-r border-b border-white/30" />
                    <div className="border-r border-b border-white/30" />
                    <div className="border-b border-white/30" />
                    <div className="border-r border-b border-white/30" />
                    <div className="border-r border-b border-white/30" />
                    <div className="border-b border-white/30" />
                    <div className="border-r border-white/30" />
                    <div className="border-r border-white/30" />
                    <div />
                  </div>

                  {/* SE Resize Handle */}
                  <div
                    onPointerDown={(e) => onPointerDown("se", e)}
                    aria-label="Resize crop frame"
                    className="absolute -right-2 -bottom-2 w-5 h-5 rounded-full bg-violet-600 border-2 border-white shadow cursor-nwse-resize"
                  />
                </div>
              </div>
            </div>

            {resultUrl && resultInfo && (
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src={resultUrl}
                    alt="Cropped preview"
                    className="w-14 h-14 object-contain rounded border border-slate-200 bg-white"
                  />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">Cropped Image Ready</div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums">
                      {resultInfo.w} × {resultInfo.h} px · {formatBytes(resultInfo.bytes)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      resultUrl,
                      `cropped-${filename.replace(/\.[^.]+$/, "")}.${format}`
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Cropped</span>
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            <div>
              <span className="block font-display text-sm font-semibold text-slate-900 mb-2.5">
                Aspect Ratio Presets
              </span>
              <div className="grid grid-cols-3 gap-2">
                {ASPECT_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectAspect(p)}
                    className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      aspectId === p.id
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-2.5">
              <span className="block font-display text-sm font-semibold text-slate-900">
                Rotate & Flip
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRotateDeg((d) => (d - 90) % 360)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rotate -90°</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRotateDeg((d) => (d + 90) % 360)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Rotate +90°</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((v) => !v)}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-medium ${
                    flipH
                      ? "border-violet-600 bg-violet-50 text-violet-800"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Flip H</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipV((v) => !v)}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-medium ${
                    flipV
                      ? "border-violet-600 bg-violet-50 text-violet-800"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <FlipVertical className="w-3.5 h-3.5" />
                  <span>Flip V</span>
                </button>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Export Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as OutputImageFormat)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="png">PNG (Lossless)</option>
                <option value="jpg">JPG</option>
                <option value="webp">WebP</option>
              </select>
            </div>

            <button
              type="button"
              onClick={applyCrop}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-700 text-white text-sm font-semibold hover:bg-violet-800 transition-colors"
            >
              <Crop className="w-4 h-4" />
              <span>Apply Crop</span>
            </button>

            {error && <p className="text-xs text-red-700">{error}</p>}
          </div>
        </div>
      )}
    </div>
  );
};
