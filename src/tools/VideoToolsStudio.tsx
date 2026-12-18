import React, { useState, useRef } from "react";
import {
  AlertTriangle,
  Camera,
  Download,
  Film,
  Loader2,
  RotateCcw,
  Scissors,
  Server,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { formatBytes, triggerDownload } from "../utils/imageProcessor";
import {
  fetchFileBytes,
  formatSeconds,
  getFFmpeg,
  MAX_VIDEO_FILE_BYTES,
} from "../utils/videoProcessor";

export type VideoToolMode =
  | "compress"
  | "convert"
  | "resize"
  | "trim"
  | "gif"
  | "thumbnail"
  | "watermark";

interface VideoToolsStudioProps {
  initialMode?: VideoToolMode;
}

const VIDEO_MODES: Array<{ id: VideoToolMode; label: string }> = [
  { id: "compress", label: "Video Compressor" },
  { id: "convert", label: "Format Converter" },
  { id: "resize", label: "Video Resizer" },
  { id: "trim", label: "Video Trimmer" },
  { id: "gif", label: "Video to GIF" },
  { id: "thumbnail", label: "Thumbnail Generator" },
  { id: "watermark", label: "Watermark Removal" },
];

export const VideoToolsStudio: React.FC<VideoToolsStudioProps> = ({
  initialMode = "compress",
}) => {
  const [mode, setMode] = useState<VideoToolMode>(initialMode);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState<number>(0);
  const [videoDims, setVideoDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  // Tool settings
  const [crf, setCrf] = useState<number>(28);
  const [targetContainer, setTargetContainer] = useState<"mp4" | "webm" | "mov">("mp4");
  const [resizePreset, setResizePreset] = useState<"1280x720" | "854x480" | "1080x1080" | "720x1280">("1280x720");
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(5);
  const [gifFps, setGifFps] = useState<number>(12);
  const [gifWidth, setGifWidth] = useState<number>(480);

  // Static delogo coordinates (authorized footage corner mask)
  const [delogoRect, setDelogoRect] = useState({ x: 20, y: 20, w: 180, h: 52 });
  const [permissionConfirmed, setPermissionConfirmed] = useState(false);

  // Execution state
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [stageText, setStageText] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputName, setOutputName] = useState<string>("output.mp4");
  const [thumbnails, setThumbnails] = useState<Array<{ time: number; dataUrl: string }>>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadVideoFile = (file: File) => {
    setError(null);
    setOutputUrl(null);
    setOutputBlob(null);
    setThumbnails([]);

    if (file.size > MAX_VIDEO_FILE_BYTES) {
      setError(
        `Video size (${formatBytes(file.size)}) exceeds the 150 MB browser WebAssembly limit. Larger videos require server-side transcoding.`
      );
      return;
    }

    const valid =
      file.type.startsWith("video/") || /\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name);
    if (!valid) {
      setError("Unsupported video format. Please upload MP4, WebM, or MOV.");
      return;
    }

    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoUrl(url);
  };

  // Synthesize a real 3-second WebM clip locally so users can immediately test FFmpeg.wasm
  const generateSampleClip = async () => {
    setError(null);
    setStageText("Generating sample 720p WebM clip...");
    setProcessing(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");

      const stream = canvas.captureStream(24);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
        ? "video/webm;codecs=vp8"
        : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
      });

      recorder.start();
      const start = performance.now();
      const renderLoop = () => {
        const elapsed = (performance.now() - start) / 1000;
        const grad = ctx.createLinearGradient(0, 0, 640, 360);
        grad.addColorStop(0, "#0f172a");
        grad.addColorStop(1, "#4c1d95");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 640, 360);

        // Moving geometric ring
        ctx.strokeStyle = "#a78bfa";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(140 + elapsed * 120, 180, 44, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText("AI Media Cleaner · Sample Clip", 40, 70);
        ctx.font = '14px "JetBrains Mono", monospace';
        ctx.fillText(`t = ${elapsed.toFixed(2)}s`, 40, 320);

        if (elapsed < 2.6) {
          requestAnimationFrame(renderLoop);
        } else {
          recorder.stop();
        }
      };
      renderLoop();

      const blob = await done;
      const sampleFile = new File([blob], "sample-studio-clip.webm", { type: "video/webm" });
      loadVideoFile(sampleFile);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate sample clip.");
    } finally {
      setProcessing(false);
      setStageText("");
    }
  };

  const captureThumbnailAt = (timeSec: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const video = videoRef.current;
      if (!video) {
        reject(new Error("Video element not ready."));
        return;
      }
      const onSeeked = () => {
        video.removeEventListener("seeked", onSeeked);
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable."));
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      };
      video.addEventListener("seeked", onSeeked);
      video.currentTime = Math.max(0, Math.min(duration || 10, timeSec));
    });
  };

  const runThumbnailExtraction = async () => {
    if (!videoRef.current) return;
    setError(null);
    setProcessing(true);
    setStageText("Extracting crisp full-resolution frames...");
    try {
      const current = videoRef.current.currentTime;
      const stamps = duration > 1.5
        ? [current, duration * 0.2, duration * 0.5, duration * 0.8]
        : [current];
      const shots: Array<{ time: number; dataUrl: string }> = [];
      for (const t of stamps) {
        const dataUrl = await captureThumbnailAt(t);
        shots.push({ time: t, dataUrl });
      }
      setThumbnails(shots);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Thumbnail capture failed.");
    } finally {
      setProcessing(false);
      setStageText("");
    }
  };

  const runFfmpegTask = async () => {
    if (!videoFile) return;
    if (mode === "watermark" && !permissionConfirmed) {
      setError("Please confirm you own or have permission to edit this video.");
      return;
    }

    setError(null);
    setOutputUrl(null);
    setOutputBlob(null);
    setProcessing(true);
    setProgress(0);
    setStageText("Loading local FFmpeg WebAssembly engine...");

    try {
      const ffmpeg = await getFFmpeg();
      ffmpeg.on("progress", ({ progress: p }) => {
        setProgress(Math.max(0, Math.min(100, Math.round(p * 100))));
      });

      const inExt = videoFile.name.split(".").pop()?.toLowerCase() || "mp4";
      const inFile = `input.${inExt}`;
      await ffmpeg.writeFile(inFile, await fetchFileBytes(videoFile));

      const baseName = videoFile.name.replace(/\.[^.]+$/, "");
      let args: string[] = [];
      let outFile = "output.mp4";
      let outMime = "video/mp4";

      if (mode === "compress") {
        setStageText(`Compressing video (CRF ${crf})...`);
        outFile = `${baseName}-compressed.mp4`;
        args = [
          "-i",
          inFile,
          "-c:v",
          "libx264",
          "-crf",
          String(crf),
          "-preset",
          "veryfast",
          "-c:a",
          "aac",
          "-b:a",
          "128k",
          outFile,
        ];
      } else if (mode === "convert") {
        setStageText(`Converting to ${targetContainer.toUpperCase()}...`);
        outFile = `${baseName}.${targetContainer}`;
        if (targetContainer === "webm") {
          outMime = "video/webm";
          args = ["-i", inFile, "-c:v", "libvpx", "-crf", "24", "-b:v", "1M", "-c:a", "libvorbis", outFile];
        } else if (targetContainer === "mov") {
          outMime = "video/quicktime";
          args = ["-i", inFile, "-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac", "-f", "mov", outFile];
        } else {
          outMime = "video/mp4";
          args = ["-i", inFile, "-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac", outFile];
        }
      } else if (mode === "resize") {
        const [rw, rh] = resizePreset.split("x");
        setStageText(`Resizing video to ${rw}×${rh}...`);
        outFile = `${baseName}-${rw}x${rh}.mp4`;
        args = [
          "-i",
          inFile,
          "-vf",
          `scale=${rw}:${rh}:force_original_aspect_ratio=decrease,pad=${rw}:${rh}:(ow-iw)/2:(oh-ih)/2`,
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-c:a",
          "aac",
          outFile,
        ];
      } else if (mode === "trim") {
        setStageText(`Trimming from ${formatSeconds(trimStart)} to ${formatSeconds(trimEnd)}...`);
        outFile = `${baseName}-trimmed.mp4`;
        const safeDur = Math.max(0.5, trimEnd - trimStart);
        args = [
          "-ss",
          String(trimStart),
          "-i",
          inFile,
          "-t",
          String(safeDur),
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-c:a",
          "aac",
          outFile,
        ];
      } else if (mode === "gif") {
        setStageText("Generating palette-optimized GIF...");
        outFile = `${baseName}.gif`;
        outMime = "image/gif";
        args = [
          "-i",
          inFile,
          "-vf",
          `fps=${gifFps},scale=${gifWidth}:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`,
          outFile,
        ];
      } else if (mode === "watermark") {
        setStageText("Applying localized static delogo filter...");
        outFile = `${baseName}-delogo.mp4`;
        const safeW = Math.max(4, Math.min((videoDims.w || 640) - delogoRect.x - 2, delogoRect.w));
        const safeH = Math.max(4, Math.min((videoDims.h || 360) - delogoRect.y - 2, delogoRect.h));
        args = [
          "-i",
          inFile,
          "-vf",
          `delogo=x=${delogoRect.x}:y=${delogoRect.y}:w=${safeW}:h=${safeH}`,
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-c:a",
          "copy",
          outFile,
        ];
      }

      const exitCode = await ffmpeg.exec(args);
      if (exitCode !== 0) {
        throw new Error(`FFmpeg exited with code ${exitCode}. Check clip codecs or duration.`);
      }

      const data = await ffmpeg.readFile(outFile);
      const bytes = data instanceof Uint8Array ? data : new TextEncoder().encode(String(data));
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: outMime });
      const url = URL.createObjectURL(blob);

      setOutputBlob(blob);
      setOutputUrl(url);
      setOutputName(outFile);

      // Clean temporary virtual FS buffers
      await ffmpeg.deleteFile(inFile).catch(() => {});
      await ffmpeg.deleteFile(outFile).catch(() => {});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Video processing failed.");
    } finally {
      setProcessing(false);
      setStageText("");
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 rounded-xl">
        {VIDEO_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setMode(m.id);
              setOutputUrl(null);
              setError(null);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === m.id
                ? "bg-white text-slate-950 shadow-xs"
                : "text-slate-600 hover:text-slate-950"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {!videoFile ? (
        <div className="space-y-4">
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files[0]) loadVideoFile(e.dataTransfer.files[0]);
            }}
            className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 hover:border-violet-400 px-6 py-12 text-center cursor-pointer transition-colors"
          >
            <input
              ref={inputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) loadVideoFile(e.target.files[0]);
                e.target.value = "";
              }}
            />
            <div className="mx-auto w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-violet-700 mb-4">
              <Film className="w-5 h-5" />
            </div>
            <p className="font-display text-lg font-semibold text-slate-900">
              Drop a video clip here, or browse files
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              Supports MP4, WebM, and MOV up to 150 MB · Runs locally via FFmpeg.wasm
            </p>
            <div className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium">
              <Upload className="w-4 h-4" />
              <span>Select Video</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
            <span className="text-xs text-slate-600">
              No video file handy? Generate a 3-second studio test clip locally to test FFmpeg compression, GIF, and trimming.
            </span>
            <button
              type="button"
              disabled={processing}
              onClick={generateSampleClip}
              className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-800 hover:border-violet-500 hover:text-violet-700 disabled:opacity-50 whitespace-nowrap"
            >
              {processing ? "Generating..." : "Generate Sample Clip"}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 truncate max-w-xs">
                  {videoFile.name}
                </h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  {videoDims.w} × {videoDims.h} · {formatSeconds(duration)} · {formatBytes(videoFile.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setVideoFile(null);
                  setVideoUrl(null);
                  setOutputUrl(null);
                  setThumbnails([]);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Video</span>
              </button>
            </div>

            <video
              ref={videoRef}
              src={videoUrl || undefined}
              controls
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                const dur = Number.isFinite(v.duration) ? v.duration : 5;
                setDuration(dur);
                setVideoDims({ w: v.videoWidth, h: v.videoHeight });
                setTrimStart(0);
                setTrimEnd(Math.min(dur, 10));
              }}
              className="w-full max-h-[380px] rounded-xl bg-slate-950"
            />

            {outputUrl && outputBlob && (
              <div className="border border-emerald-200 bg-emerald-50/70 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-emerald-950">Output Ready</div>
                    <div className="text-xs text-emerald-800 font-mono tabular-nums">
                      {outputName} · {formatBytes(outputBlob.size)} (vs {formatBytes(videoFile.size)})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerDownload(outputBlob, outputName)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Result</span>
                  </button>
                </div>
                {outputBlob.type.startsWith("image/") ? (
                  <img src={outputUrl} alt="Animated GIF output" className="max-h-60 rounded-lg border border-emerald-200" />
                ) : (
                  <video src={outputUrl} controls className="w-full max-h-60 rounded-lg bg-slate-950" />
                )}
              </div>
            )}

            {thumbnails.length > 0 && (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-800">Extracted Video Frames</div>
                <div className="grid grid-cols-2 gap-3">
                  {thumbnails.map((shot, idx) => (
                    <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                      <img src={shot.dataUrl} alt={`Frame at ${shot.time.toFixed(1)}s`} className="w-full h-32 object-cover" />
                      <div className="px-3 py-2 flex items-center justify-between bg-white border-t border-slate-200">
                        <span className="font-mono text-xs text-slate-600 tabular-nums">
                          {formatSeconds(shot.time)}
                        </span>
                        <button
                          type="button"
                          onClick={() => triggerDownload(shot.dataUrl, `frame-${idx + 1}.png`)}
                          className="text-xs font-semibold text-violet-700 hover:underline"
                        >
                          Save PNG
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            {mode === "compress" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-slate-900">
                    Compression Level (CRF)
                  </span>
                  <span className="font-mono text-sm font-semibold text-violet-700 tabular-nums">
                    CRF {crf}
                  </span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={36}
                  value={crf}
                  onChange={(e) => setCrf(Number(e.target.value))}
                  className="w-full accent-violet-700"
                />
                <p className="text-xs text-slate-500">
                  Lower CRF preserves higher fidelity; CRF 26–30 achieves strong MP4 size reduction.
                </p>
              </div>
            )}

            {mode === "convert" && (
              <div className="space-y-2.5">
                <span className="block font-display text-sm font-semibold text-slate-900">
                  Target Video Container
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(["mp4", "webm", "mov"] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setTargetContainer(fmt)}
                      className={`py-2 rounded-lg text-xs font-semibold uppercase border ${
                        targetContainer === fmt
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === "resize" && (
              <div className="space-y-2.5">
                <span className="block font-display text-sm font-semibold text-slate-900">
                  Target Resolution
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "1280x720", label: "720p HD Landscape" },
                    { id: "854x480", label: "480p Web Fast" },
                    { id: "1080x1080", label: "1080×1080 Square" },
                    { id: "720x1280", label: "720×1280 Vertical" },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setResizePreset(p.id as typeof resizePreset)}
                      className={`p-2.5 rounded-lg border text-left ${
                        resizePreset === p.id
                          ? "border-violet-600 bg-violet-50 text-violet-900"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="text-xs font-semibold">{p.label}</div>
                      <div className="font-mono text-[11px] text-slate-500">{p.id}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === "trim" && (
              <div className="space-y-3">
                <span className="block font-display text-sm font-semibold text-slate-900">
                  Trim Time Range (seconds)
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Start (s)</label>
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, trimEnd - 0.5)}
                      step={0.5}
                      value={trimStart}
                      onChange={(e) => setTrimStart(Number(e.target.value))}
                      className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">End (s)</label>
                    <input
                      type="number"
                      min={trimStart + 0.5}
                      max={duration || 600}
                      step={0.5}
                      value={trimEnd}
                      onChange={(e) => setTrimEnd(Number(e.target.value))}
                      className="w-full px-3 py-2 font-mono text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}

            {mode === "gif" && (
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-800">Frame Rate</span>
                    <span className="font-mono text-violet-700">{gifFps} fps</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={24}
                    value={gifFps}
                    onChange={(e) => setGifFps(Number(e.target.value))}
                    className="w-full accent-violet-700"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-800">GIF Width</span>
                    <span className="font-mono text-violet-700">{gifWidth} px</span>
                  </div>
                  <input
                    type="range"
                    min={240}
                    max={720}
                    step={40}
                    value={gifWidth}
                    onChange={(e) => setGifWidth(Number(e.target.value))}
                    className="w-full accent-violet-700"
                  />
                </div>
              </div>
            )}

            {mode === "thumbnail" && (
              <div className="space-y-2">
                <span className="block font-display text-sm font-semibold text-slate-900">
                  Frame Extraction
                </span>
                <p className="text-xs text-slate-500">
                  Scrub the player to any frame or click below to capture the current timestamp plus key intervals as PNGs.
                </p>
              </div>
            )}

            {mode === "watermark" && (
              <div className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold">
                    <Server className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>Infrastructure Requirement Notice</span>
                  </div>
                  <p className="leading-relaxed">
                    Temporal AI inpainting for moving or semi-transparent video watermarks requires dedicated server-side GPU inference (CUDA optical-flow + diffusion). Local browser FFmpeg.wasm supports coordinate-based static corner `delogo` filtering on authorized clips.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {(["x", "y", "w", "h"] as const).map((k) => (
                    <div key={k}>
                      <label className="block text-[11px] font-medium text-slate-500 uppercase mb-1">
                        {k === "w" ? "Width (px)" : k === "h" ? "Height (px)" : `Offset ${k.toUpperCase()}`}
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={delogoRect[k]}
                        onChange={(e) =>
                          setDelogoRect((prev) => ({ ...prev, [k]: Math.max(1, Number(e.target.value)) }))
                        }
                        className="w-full px-2.5 py-1.5 font-mono text-xs border border-slate-300 rounded-lg"
                      />
                    </div>
                  ))}
                </div>

                <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permissionConfirmed}
                    onChange={(e) => setPermissionConfirmed(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-violet-700"
                  />
                  <span>I confirm this video is my own or I hold explicit editing authorization.</span>
                </label>
              </div>
            )}

            {mode === "thumbnail" ? (
              <button
                type="button"
                disabled={processing}
                onClick={runThumbnailExtraction}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-700 text-white text-sm font-semibold hover:bg-violet-800 disabled:opacity-50"
              >
                {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                <span>Extract Thumbnails</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={processing}
                onClick={runFfmpegTask}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-700 text-white text-sm font-semibold hover:bg-violet-800 disabled:opacity-50"
              >
                {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Scissors className="w-4 h-4" />}
                <span>{processing ? `${stageText || "Processing"} (${progress}%)` : "Run Video Process"}</span>
              </button>
            )}

            {processing && (
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-violet-700 transition-all duration-150"
                  style={{ width: `${Math.max(5, progress)}%` }}
                />
              </div>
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
                All FFmpeg.wasm video operations execute inside local browser memory. Files are never uploaded to external video servers.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
