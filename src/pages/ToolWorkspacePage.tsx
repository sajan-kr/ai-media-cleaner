import React from "react";
import { ArrowRight, Check } from "lucide-react";
import { WatermarkRemoverTool } from "../tools/WatermarkRemoverTool";
import { BackgroundRemoverTool } from "../tools/BackgroundRemoverTool";
import { ImageCompressorTool } from "../tools/ImageCompressorTool";
import { ImageResizerTool } from "../tools/ImageResizerTool";
import { ImageCropperTool } from "../tools/ImageCropperTool";
import { ImageEnhancerTool } from "../tools/ImageEnhancerTool";
import { ImageConverterTool } from "../tools/ImageConverterTool";
import { BatchProcessorTool } from "../tools/BatchProcessorTool";
import { VideoToolsStudio, type VideoToolMode } from "../tools/VideoToolsStudio";
import { AdSlot } from "../components/AdSlot";
import { SEO_LANDING_PAGES, TOOL_CATALOG } from "../data/catalog";
import type { OutputImageFormat, ToolId } from "../types/media";

interface ToolWorkspacePageProps {
  path: string;
  toolId: ToolId;
  onNavigate: (path: string) => void;
  queuedFiles?: File[];
  defaultConverterFormat?: OutputImageFormat;
  defaultVideoMode?: VideoToolMode;
}

const TOOL_TABS: Array<{ id: ToolId; label: string; path: string }> = [
  { id: "watermark-remover", label: "Watermark Remover", path: "/image-watermark-remover" },
  { id: "background-remover", label: "Background Remover", path: "/free-background-remover" },
  { id: "image-converter", label: "Image Converter", path: "/free-image-converter" },
  { id: "image-compressor", label: "Compressor", path: "/free-image-compressor" },
  { id: "image-resizer", label: "Resizer", path: "/image-resizer" },
  { id: "image-cropper", label: "Cropper", path: "/image-cropper" },
  { id: "image-enhancer", label: "Enhancer", path: "/image-enhancer" },
  { id: "batch-processor", label: "Batch Queue", path: "/batch-processor" },
  { id: "video-tools", label: "Video Studio", path: "/video-tools" },
];

export const ToolWorkspacePage: React.FC<ToolWorkspacePageProps> = ({
  path,
  toolId,
  onNavigate,
  queuedFiles,
  defaultConverterFormat,
  defaultVideoMode,
}) => {
  const seo = SEO_LANDING_PAGES[path];
  const catalogMeta = TOOL_CATALOG.find((t) => t.id === toolId);

  const heading = seo?.h1 || catalogMeta?.name || "Media Workspace";
  const subtitle = seo?.subtitle || catalogMeta?.shortDesc || "";

  const firstFile = queuedFiles && queuedFiles.length > 0 ? queuedFiles[0] : null;

  return (
    <div className="bg-slate-50/60 min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        {/* Header + Workspace Switcher */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("/");
              }}
              className="hover:text-slate-900"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 font-medium">{heading}</span>
            {catalogMeta && (
              <>
                <span aria-hidden="true">·</span>
                <span>{catalogMeta.processingMode}</span>
              </>
            )}
          </div>

          <div className="max-w-3xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
              {heading}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">{subtitle}</p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {TOOL_TABS.map((tab) => {
              const active = tab.id === toolId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onNavigate(tab.path)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                    active
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-950"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Editing Workspace (Strictly Ad-Free) */}
        <div>
          {toolId === "watermark-remover" && <WatermarkRemoverTool initialFile={firstFile} />}
          {toolId === "background-remover" && <BackgroundRemoverTool initialFile={firstFile} />}
          {toolId === "image-compressor" && <ImageCompressorTool initialFile={firstFile} />}
          {toolId === "image-resizer" && <ImageResizerTool initialFile={firstFile} />}
          {toolId === "image-cropper" && <ImageCropperTool initialFile={firstFile} />}
          {toolId === "image-enhancer" && <ImageEnhancerTool initialFile={firstFile} />}
          {toolId === "image-converter" && (
            <ImageConverterTool
              defaultFormat={seo?.defaultTargetFormat || defaultConverterFormat || "webp"}
              sourceHint={seo?.defaultSourceHint}
              initialFiles={queuedFiles}
            />
          )}
          {toolId === "batch-processor" && <BatchProcessorTool />}
          {toolId === "video-tools" && (
            <VideoToolsStudio initialMode={defaultVideoMode || "compress"} />
          )}
        </div>

        {/* SEO Landing Content + AdSense Placement (Placed cleanly below main editing workspace) */}
        {seo && (
          <div className="pt-8 border-t border-slate-200 space-y-10">
            <AdSlot slotName={`tool-footer-${toolId}`} format="leaderboard" />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-950">
                  How to Use {seo.h1}
                </h2>
                <ol className="space-y-3">
                  {seo.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-700">
                      <span className="w-6 h-6 rounded-full bg-violet-50 text-violet-800 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <span className="pt-0.5 leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-950">
                  Technical Questions
                </h2>
                <div className="space-y-4">
                  {seo.faqs.map((faq) => (
                    <div key={faq.q} className="space-y-1">
                      <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                        <Check className="w-4 h-4 text-violet-700 shrink-0" />
                        <span>{faq.q}</span>
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed pl-6">{faq.a}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Related SEO Landing Links */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5">
              <span className="text-xs font-semibold text-slate-700">Explore Related Tools:</span>
              <div className="flex flex-wrap gap-3 text-xs font-medium">
                {Object.values(SEO_LANDING_PAGES)
                  .filter((p) => p.slug !== path)
                  .slice(0, 5)
                  .map((p) => (
                    <a
                      key={p.slug}
                      href={p.slug}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(p.slug);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-violet-700"
                    >
                      <span>{p.h1}</span>
                      <ArrowRight className="w-3 h-3" />
                    </a>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
