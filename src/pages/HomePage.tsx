import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Crop,
  Film,
  Layers,
  Lock,
  Maximize2,
  RefreshCw,
  ScanSearch,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from "lucide-react";
import { DropZone } from "../components/DropZone";
import { AdSlot } from "../components/AdSlot";
import {
  HERO_STUDIO_IMAGE,
  SAMPLE_ASSETS,
  SUPPORTED_CONVERSIONS,
  TOOL_CATALOG,
} from "../data/catalog";
import type { SampleAsset, ToolId } from "../types/media";

interface HomePageProps {
  onNavigate: (path: string) => void;
  onQuickUpload: (files: File[], targetTool?: ToolId) => void;
  onQuickSample: (asset: SampleAsset, targetTool?: ToolId) => void;
}

const HOMEPAGE_FAQS = [
  {
    q: "Do I need an account or login to use the basic tools?",
    a: "No. Image conversion, compression, resizing, cropping, enhancement, and browser video tools work immediately without creating an account.",
  },
  {
    q: "Which tools run locally in my browser vs. in the cloud?",
    a: "Image Conversion (Canvas/WebAssembly), Compression, Resizing, Cropping, Filters, Batch ZIP creation, and FFmpeg.wasm Video Tools prioritize local browser processing. Only AI Watermark Detection/Inpainting, AI Background Removal, AI 2K/4K Upscaling, and AVIF/quantized PNG acceleration use our server pipeline—and all temporary buffers are discarded immediately after processing.",
  },
  {
    q: "How does the AI Watermark Remover work without blurring my photo?",
    a: "Instead of smudging pixels with a manual brush, our AI automatically locates watermark overlays (or uses your text/region selection), reconstructs the underlying textures inside the masked region, and composites untouched pixels bit-exact from your original file.",
  },
  {
    q: "What file sizes and formats are supported?",
    a: "Image tools support PNG, JPG, JPEG, WebP, AVIF, SVG, BMP, and GIF up to 25 MB per file. Browser Video Tools support MP4, WebM, and MOV up to 150 MB.",
  },
  {
    q: "Can I convert multiple images and download them together?",
    a: "Yes. Drop multiple images into the Image Converter or Batch Processor to process them in parallel, track live progress, cancel anytime, and export everything in a single ZIP archive.",
  },
];

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  onQuickUpload,
  onQuickSample,
}) => {
  const [selectedQuickTool, setSelectedQuickTool] = useState<ToolId>("image-converter");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const getToolIcon = (id: ToolId) => {
    switch (id) {
      case "watermark-remover":
        return <ScanSearch className="w-5 h-5 text-violet-700" />;
      case "background-remover":
        return <Layers className="w-5 h-5 text-violet-700" />;
      case "image-converter":
        return <RefreshCw className="w-5 h-5 text-slate-800" />;
      case "image-compressor":
        return <SlidersHorizontal className="w-5 h-5 text-slate-800" />;
      case "image-resizer":
        return <Maximize2 className="w-5 h-5 text-slate-800" />;
      case "image-cropper":
        return <Crop className="w-5 h-5 text-slate-800" />;
      case "image-enhancer":
        return <Sliders className="w-5 h-5 text-slate-800" />;
      case "video-tools":
        return <Film className="w-5 h-5 text-violet-700" />;
      default:
        return <Sparkles className="w-5 h-5 text-slate-800" />;
    }
  };

  return (
    <div>
      {/* 1–4. HERO + LARGE DRAG-AND-DROP WORKSPACE ENTRY */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-medium text-slate-500">
                Browser-First Processing · Cloud AI Reconstruction · Zero Login Required
              </p>

              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-950 leading-[1.1] text-balance">
                All Your Media Tools. One Powerful Workspace.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Free online image and video tools built for real production workflows. Remove
                watermarks with AI, extract transparent backgrounds, batch-convert 12+ image
                formats, compress payloads, and edit video locally in your browser.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate("/free-image-converter")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-700 text-white text-sm font-semibold hover:bg-violet-800 transition-colors shadow-xs"
                >
                  <span>Open Image Converter</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("/image-watermark-remover")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm font-semibold hover:border-slate-400 hover:bg-slate-50 transition-colors"
                >
                  <span>Try AI Watermark Remover</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Launch directly into a tool:
                  </span>
                  <select
                    aria-label="Target tool for uploaded files"
                    value={selectedQuickTool}
                    onChange={(e) => setSelectedQuickTool(e.target.value as ToolId)}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-slate-50 text-slate-900"
                  >
                    <option value="image-converter">Image Converter (Batch)</option>
                    <option value="watermark-remover">AI Watermark Remover</option>
                    <option value="background-remover">AI Background Remover</option>
                    <option value="image-compressor">Image Compressor</option>
                    <option value="image-resizer">Image Resizer</option>
                    <option value="image-cropper">Image Cropper</option>
                    <option value="image-enhancer">Image Enhancer</option>
                  </select>
                </div>

                <DropZone
                  multiple={selectedQuickTool === "image-converter"}
                  compact
                  onFilesSelected={(files) => onQuickUpload(files, selectedQuickTool)}
                  onSampleSelected={(sample) => onQuickSample(sample, selectedQuickTool)}
                  title="Drop images here to start editing immediately"
                  subtitle="PNG, JPG, WebP, AVIF, SVG, BMP, GIF up to 25 MB"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. POPULAR TOOLS GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
              Complete Media Toolkit
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Every tool delivers real, full-resolution output with clear processing transparency.
            </p>
          </div>
          <a
            href="/batch-processor"
            onClick={(e) => go(e, "/batch-processor")}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-700 hover:text-violet-800 whitespace-nowrap"
          >
            <span>Open Batch Queue</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TOOL_CATALOG.map((tool) => (
            <a
              key={tool.id}
              href={tool.route}
              onClick={(e) => go(e, tool.route)}
              className="group bg-white border border-slate-200 hover:border-violet-400 rounded-2xl p-6 transition-all hover:shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-violet-50 flex items-center justify-center transition-colors">
                    {getToolIcon(tool.id)}
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {tool.processingMode} · {tool.formats}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-950 group-hover:text-violet-800 transition-colors">
                  {tool.name}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{tool.shortDesc}</p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 group-hover:text-violet-700">
                <span>Launch Tool</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 6. DEDICATED IMAGE CONVERTER SECTION */}
      <section className="bg-slate-50 border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold text-violet-700">Universal Format Engine</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
                12 Dedicated Image Conversions with Batch ZIP Export
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Convert PNG, JPG, JPEG, WebP, AVIF, SVG, BMP, and GIF files cleanly while
                preserving alpha transparency wherever supported. Inspect original vs. output
                byte savings and download everything in a single ZIP archive.
              </p>
              <div className="pt-2">
                <a
                  href="/free-image-converter"
                  onClick={(e) => go(e, "/free-image-converter")}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                  <span>Open Batch Converter</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {SUPPORTED_CONVERSIONS.map((pair) => (
                  <a
                    key={pair.id}
                    href={pair.route || "/free-image-converter"}
                    onClick={(e) => go(e, pair.route || "/free-image-converter")}
                    className="bg-white border border-slate-200 hover:border-violet-400 rounded-xl px-4 py-3.5 flex items-center justify-between transition-colors"
                  >
                    <span className="text-sm font-semibold text-slate-900">
                      {pair.fromLabel} <span className="text-slate-400 font-normal">to</span>{" "}
                      <span className="text-violet-700">{pair.toLabel}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. AI IMAGE TOOLS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                <img
                  src={SAMPLE_ASSETS[0].url}
                  alt="Studio product watch asset"
                  referrerPolicy="no-referrer"
                  className="w-full h-48 object-cover"
                />
                <div className="p-3.5">
                  <div className="text-xs font-semibold text-slate-900">AI Background Cutout</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Transparent RGBA PNG · Custom backdrops
                  </div>
                </div>
              </div>
              <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                <img
                  src={SAMPLE_ASSETS[2].url}
                  alt="Architectural coastal villa"
                  referrerPolicy="no-referrer"
                  className="w-full h-40 object-cover"
                />
                <div className="p-3.5">
                  <div className="text-xs font-semibold text-slate-900">
                    Texture-Aware Inpainting
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Auto-detect overlays · Bit-exact surround
                  </div>
                </div>
              </div>
            </div>
            <div className="pt-8 space-y-4">
              <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                <img
                  src={SAMPLE_ASSETS[1].url}
                  alt="Editorial studio portrait"
                  referrerPolicy="no-referrer"
                  className="w-full h-64 object-cover"
                />
                <div className="p-3.5">
                  <div className="text-xs font-semibold text-slate-900">Fine Hair Preservation</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Zero manual brushing · 2K / 4K upscale
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold text-violet-700">Cloud AI Reconstruction</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
              Automatic Detection & Texture Reconstruction—Never Simple Blurring
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Our AI Watermark Remover automatically scans images for text overlays, corner
              logos, and date stamps without forcing manual brush strokes. Only masked regions
              are reconstructed via hard-mask AI inpainting, while surrounding pixels remain
              100% original resolution.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
                <span>Automatic AI watermark detection plus text or region-box targeting</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
                <span>Interactive before/after comparison slider and side-by-side inspection</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
                <span>Automatic subject background removal with custom color backdrops</span>
              </li>
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="/image-watermark-remover"
                onClick={(e) => go(e, "/image-watermark-remover")}
                className="px-5 py-2.5 rounded-xl bg-violet-700 text-white text-sm font-semibold hover:bg-violet-800 transition-colors"
              >
                Open Watermark Remover
              </a>
              <a
                href="/free-background-remover"
                onClick={(e) => go(e, "/free-background-remover")}
                className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 transition-colors"
              >
                Open Background Remover
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Non-workspace AdSense placement */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <AdSlot slotName="homepage-mid-leaderboard" format="leaderboard" />
      </div>

      {/* 8. VIDEO TOOLS SECTION */}
      <section className="bg-slate-950 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold text-violet-400">Local FFmpeg.wasm Engine</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                Browser-Native Video Compression, Trimming & GIF Creation
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Transcode MP4, WebM, and MOV clips, reduce video file sizes, resize for social
                feeds, extract crisp PNG frames, or generate palette-optimized GIFs directly in
                your browser—without uploading heavy video files to a server.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-slate-300">
                <div className="border border-slate-800 rounded-xl p-3.5 bg-slate-900/60">
                  <div className="font-semibold text-white">Video Compressor</div>
                  <div className="text-slate-400 mt-1">CRF H.264 & WebM size control</div>
                </div>
                <div className="border border-slate-800 rounded-xl p-3.5 bg-slate-900/60">
                  <div className="font-semibold text-white">MP4 / WebM / MOV</div>
                  <div className="text-slate-400 mt-1">Container & codec conversion</div>
                </div>
                <div className="border border-slate-800 rounded-xl p-3.5 bg-slate-900/60">
                  <div className="font-semibold text-white">Trimmer & Resizer</div>
                  <div className="text-slate-400 mt-1">Exact cut points & aspect ratios</div>
                </div>
                <div className="border border-slate-800 rounded-xl p-3.5 bg-slate-900/60">
                  <div className="font-semibold text-white">Video to GIF & Stills</div>
                  <div className="text-slate-400 mt-1">2-pass palette GIF & PNG frames</div>
                </div>
              </div>
              <div className="pt-2">
                <a
                  href="/video-tools"
                  onClick={(e) => go(e, "/video-tools")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors"
                >
                  <span>Launch Video Studio</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-900">
                <img
                  src={HERO_STUDIO_IMAGE}
                  alt="Calibrated creative studio workstation"
                  referrerPolicy="no-referrer"
                  className="w-full h-72 sm:h-80 object-cover"
                />
                <div className="p-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Honest Infrastructure Transparency
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Local WebAssembly runs up to 150 MB clips · Temporal AI video watermarks clearly disclose GPU requirements
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9 & 10. HOW IT WORKS + WHY CHOOSE US */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-950 mb-6">How It Works</h2>
            <div className="space-y-5">
              {[
                {
                  num: "01.",
                  title: "Drop Your Media Files",
                  desc: "Upload single images, multi-file batches, or MP4/WebM/MOV clips directly into the browser dropzone.",
                },
                {
                  num: "02.",
                  title: "Choose Local Speed or Cloud AI Precision",
                  desc: "Conversions, cropping, resizing, and video edits execute locally. Watermark detection, background cutouts, and 4K upscaling route securely to AI models.",
                },
                {
                  num: "03.",
                  title: "Inspect Before & After, Then Export",
                  desc: "Verify byte savings, pixel dimensions, or before/after comparison sliders before downloading individual files or a batch ZIP.",
                },
              ].map((step) => (
                <div key={step.num} className="flex gap-4 border-b border-slate-200 pb-5 last:border-b-0">
                  <span className="font-mono text-sm font-semibold text-violet-700 shrink-0 pt-0.5">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold text-slate-950 mb-6">
              Why Creators & Teams Choose AI Media Cleaner
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  icon: <Zap className="w-5 h-5 text-violet-700" />,
                  title: "Zero Account Friction",
                  desc: "Start editing immediately without mandatory signups or gated export modals.",
                },
                {
                  icon: <ShieldCheck className="w-5 h-5 text-violet-700" />,
                  title: "No Fake AI Output",
                  desc: "Real Sharp, Canvas, FFmpeg.wasm, and Gemini AI processing with transparent status.",
                },
                {
                  icon: <Lock className="w-5 h-5 text-violet-700" />,
                  title: "Automatic Cleanup",
                  desc: "Server-side AI image buffers live strictly in memory and are cleared immediately.",
                },
                {
                  icon: <RefreshCw className="w-5 h-5 text-violet-700" />,
                  title: "Batch ZIP Ready",
                  desc: "Process entire product or blog image folders together and download one ZIP.",
                },
              ].map((item) => (
                <div key={item.title} className="border border-slate-200 rounded-xl p-5 bg-white">
                  <div className="mb-3">{item.icon}</div>
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 11. PRIVACY & SECURITY SECTION */}
      <section className="bg-slate-50 border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="font-display text-2xl font-bold text-slate-950">
              Privacy-First Media Architecture
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Standard image conversions, resizing, cropping, pixel filters, and FFmpeg.wasm video
              tasks run locally on your device. When you explicitly trigger AI Watermark Removal,
              Background Removal, AI Upscaling, or AVIF/PNG quantization, files are transmitted over
              encrypted HTTPS solely for that request and never retained on disk.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href="/privacy-policy"
              onClick={(e) => go(e, "/privacy-policy")}
              className="px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              Privacy Policy
            </a>
            <a
              href="/copyright-policy"
              onClick={(e) => go(e, "/copyright-policy")}
              className="px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              Copyright Policy
            </a>
          </div>
        </div>
      </section>

      {/* 12. FAQ SECTION */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 text-center mb-8">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white overflow-hidden">
          {HOMEPAGE_FAQS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
                >
                  <span className="font-display text-sm sm:text-base font-semibold text-slate-900">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      open ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {open && (
                  <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">{item.a}</div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
