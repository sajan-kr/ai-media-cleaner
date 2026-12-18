import React, { useState, useRef } from "react";
import { MoveHorizontal } from "lucide-react";

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  checkerboard?: boolean;
  customBgColor?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeSrc,
  afterSrc,
  beforeLabel = "Original",
  afterLabel = "Processed",
  checkerboard = false,
  customBgColor,
}) => {
  const [position, setPosition] = useState(50);
  const [viewMode, setViewMode] = useState<"slider" | "side-by-side">("slider");
  const containerRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(0, Math.min(100, pct)));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.buttons !== 1) return;
    updateFromClientX(e.clientX);
  };

  const bgStyle = customBgColor ? { backgroundColor: customBgColor } : undefined;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setViewMode("slider")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              viewMode === "slider"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Comparison Slider
          </button>
          <button
            type="button"
            onClick={() => setViewMode("side-by-side")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              viewMode === "side-by-side"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Side by Side
          </button>
        </div>
        {viewMode === "slider" && (
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Split {Math.round(position)}%
          </span>
        )}
      </div>

      {viewMode === "side-by-side" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
            <div className="px-3 py-2 border-b border-slate-200 bg-white text-xs font-medium text-slate-600">
              {beforeLabel}
            </div>
            <div className="flex items-center justify-center p-2 min-h-[260px] max-h-[460px]">
              <img
                src={beforeSrc}
                alt={beforeLabel}
                referrerPolicy="no-referrer"
                className="max-h-[420px] w-auto object-contain rounded"
              />
            </div>
          </div>
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
            <div className="px-3 py-2 border-b border-slate-200 bg-white text-xs font-medium text-slate-900">
              {afterLabel}
            </div>
            <div
              className={`flex items-center justify-center p-2 min-h-[260px] max-h-[460px] ${
                checkerboard && !customBgColor ? "checkerboard-bg" : ""
              }`}
              style={bgStyle}
            >
              <img
                src={afterSrc}
                alt={afterLabel}
                referrerPolicy="no-referrer"
                className="max-h-[420px] w-auto object-contain rounded"
              />
            </div>
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          role="slider"
          tabIndex={0}
          aria-label="Before and after image comparison slider"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(position)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setPosition((p) => Math.max(0, p - 4));
            if (e.key === "ArrowRight") setPosition((p) => Math.min(100, p + 4));
          }}
          className="relative w-full h-[380px] sm:h-[460px] rounded-xl border border-slate-200 overflow-hidden select-none cursor-ew-resize bg-slate-100 focus-visible:outline-2 focus-visible:outline-violet-600"
        >
          {/* After layer (full width underneath) */}
          <div
            className={`absolute inset-0 flex items-center justify-center ${
              checkerboard && !customBgColor ? "checkerboard-bg" : ""
            }`}
            style={bgStyle}
          >
            <img
              src={afterSrc}
              alt={afterLabel}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain pointer-events-none"
            />
          </div>

          {/* Before layer clipped to left percentage */}
          <div
            className="absolute inset-0 flex items-center justify-center bg-slate-100"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          >
            <img
              src={beforeSrc}
              alt={beforeLabel}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain pointer-events-none"
            />
          </div>

          {/* Labels */}
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-slate-900/80 text-white text-xs font-medium pointer-events-none">
            {beforeLabel}
          </div>
          <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-violet-700/90 text-white text-xs font-medium pointer-events-none">
            {afterLabel}
          </div>

          {/* Divider Handle */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-md pointer-events-none"
            style={{ left: `${position}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white border border-slate-300 shadow-md flex items-center justify-center text-slate-800">
              <MoveHorizontal className="w-4 h-4" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
