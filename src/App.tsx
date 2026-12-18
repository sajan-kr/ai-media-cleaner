import React, { useState, useEffect, useRef } from "react";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { HomePage } from "./pages/HomePage";
import { ToolWorkspacePage } from "./pages/ToolWorkspacePage";
import { PricingPage } from "./pages/PricingPage";
import { AboutPage } from "./pages/AboutPage";
import { LegalPage } from "./pages/LegalPage";
import { SEO_LANDING_PAGES } from "./data/catalog";
import { applySeoMeta } from "./utils/seo";
import type { SampleAsset, ToolId } from "./types/media";
import type { VideoToolMode } from "./tools/VideoToolsStudio";

function normalizePath(p: string): string {
  const clean = p.split("?")[0].split("#")[0].replace(/\/+$/, "");
  return clean === "" ? "/" : clean;
}

function routeToToolId(path: string): ToolId | null {
  switch (path) {
    case "/image-watermark-remover":
    case "/watermark-remover":
    case "/ai-tools":
      return "watermark-remover";
    case "/free-background-remover":
    case "/background-remover":
      return "background-remover";
    case "/free-image-compressor":
    case "/image-compressor":
    case "/image-tools":
      return "image-compressor";
    case "/image-resizer":
      return "image-resizer";
    case "/image-cropper":
      return "image-cropper";
    case "/image-enhancer":
      return "image-enhancer";
    case "/free-image-converter":
    case "/image-converter":
    case "/png-to-webp":
    case "/jpg-to-webp":
    case "/png-to-jpg":
      return "image-converter";
    case "/batch-processor":
      return "batch-processor";
    case "/video-tools":
    case "/free-video-compressor":
    case "/video-converter":
      return "video-tools";
    default:
      return null;
  }
}

function toolIdToRoute(id: ToolId): string {
  switch (id) {
    case "watermark-remover":
      return "/image-watermark-remover";
    case "background-remover":
      return "/free-background-remover";
    case "image-compressor":
      return "/free-image-compressor";
    case "image-resizer":
      return "/image-resizer";
    case "image-cropper":
      return "/image-cropper";
    case "image-enhancer":
      return "/image-enhancer";
    case "image-converter":
      return "/free-image-converter";
    case "batch-processor":
      return "/batch-processor";
    case "video-tools":
      return "/video-tools";
  }
}

export default function App() {
  const [path, setPath] = useState<string>(() => normalizePath(window.location.pathname));
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const globalUploadRef = useRef<HTMLInputElement>(null);

  const navigate = (nextPath: string) => {
    const normalized = normalizePath(nextPath);
    if (normalized !== path) {
      window.history.pushState({}, "", normalized);
      setPath(normalized);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    const onPop = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Sync dynamic SEO metadata for every route
  useEffect(() => {
    const seo = SEO_LANDING_PAGES[path];
    if (seo) {
      applySeoMeta({
        title: seo.title,
        description: seo.metaDescription,
        canonicalPath: seo.slug,
        schemaType: "SoftwareApplication",
        faqs: seo.faqs,
      });
      return;
    }

    const staticMeta: Record<string, { title: string; description: string }> = {
      "/": {
        title: "AI Media Cleaner – All Your Media Tools in One Workspace",
        description:
          "Free online image and video processing studio. AI watermark removal, background removal, 12+ image format conversions, compression, resizing, and browser video tools.",
      },
      "/image-cropper": {
        title: "Free Online Image Cropper – 1:1, 4:5, 16:9, Rotate & Flip",
        description:
          "Crop, rotate, and flip images online with free crop or social media aspect ratio presets directly in your browser.",
      },
      "/image-enhancer": {
        title: "Free Image Enhancer & AI 2K/4K Upscaler – Sharpen & Denoise",
        description:
          "Sharpen blurry photos, reduce noise, tune contrast and saturation, or upscale resolution to 2K and 4K with AI.",
      },
      "/batch-processor": {
        title: "Batch Image Processor – Compress, Resize & Convert to ZIP",
        description:
          "Process multiple images simultaneously with live queue tracking, cancellation, and one-click ZIP archive download.",
      },
      "/video-tools": {
        title: "Free Online Video Tools – Compress, Convert, Trim & GIF Studio",
        description:
          "Compress MP4/WebM/MOV videos, trim clips, resize resolutions, extract PNG thumbnails, and convert videos to GIF locally via FFmpeg.wasm.",
      },
      "/pricing": {
        title: "Pricing – Free Local Tools & Pro Cloud AI Credits | AI Media Cleaner",
        description:
          "Use local browser image and video tools free without signup, or upgrade for high-volume Cloud AI watermark and cutout credits.",
      },
      "/about": {
        title: "About Us – Privacy-First Media Processing | AI Media Cleaner",
        description:
          "Learn how AI Media Cleaner combines local browser speed with honest Cloud AI reconstruction and zero persistent storage.",
      },
      "/privacy-policy": {
        title: "Privacy Policy | AI Media Cleaner",
        description:
          "How AI Media Cleaner handles local browser processing and ephemeral in-memory Cloud AI image requests.",
      },
      "/terms-of-service": {
        title: "Terms of Service | AI Media Cleaner",
        description: "Terms and acceptable use guidelines for AI Media Cleaner.",
      },
      "/copyright-policy": {
        title: "Copyright Policy | AI Media Cleaner",
        description:
          "Authorized ownership and editing permission policy for AI watermark and overlay tools.",
      },
    };

    const meta = staticMeta[path] || staticMeta["/"];
    applySeoMeta({
      title: meta.title,
      description: meta.description,
      canonicalPath: path,
    });
  }, [path]);

  const handleQuickUpload = (files: File[], targetTool?: ToolId) => {
    setQueuedFiles(files);
    const activeTool = routeToToolId(path);
    const destTool = targetTool || (activeTool && activeTool !== "video-tools" ? activeTool : "image-converter");
    navigate(toolIdToRoute(destTool));
  };

  const handleQuickSample = async (sample: SampleAsset, targetTool?: ToolId) => {
    try {
      const resp = await fetch(sample.url);
      const blob = await resp.blob();
      const file = new File([blob], sample.filename, { type: blob.type || "image/jpeg" });
      handleQuickUpload([file], targetTool);
    } catch {
      navigate(toolIdToRoute(targetTool || "image-converter"));
    }
  };

  const activeToolId = routeToToolId(path);
  const defaultVideoMode: VideoToolMode =
    path === "/video-converter" ? "convert" : "compress";

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <input
        ref={globalUploadRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml,image/bmp,image/gif,.png,.jpg,.jpeg,.webp,.avif,.svg,.bmp,.gif"
        className="hidden"
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : [];
          if (files.length > 0) {
            handleQuickUpload(files);
          }
          e.target.value = "";
        }}
      />

      <Navbar
        currentPath={path}
        onNavigate={navigate}
        onUploadClick={() => globalUploadRef.current?.click()}
      />

      <main className="flex-1">
        {activeToolId ? (
          <ToolWorkspacePage
            path={path}
            toolId={activeToolId}
            onNavigate={navigate}
            queuedFiles={queuedFiles}
            defaultVideoMode={defaultVideoMode}
          />
        ) : path === "/pricing" ? (
          <PricingPage onNavigate={navigate} />
        ) : path === "/about" ? (
          <AboutPage onNavigate={navigate} />
        ) : path === "/privacy-policy" ? (
          <LegalPage type="privacy" />
        ) : path === "/terms-of-service" ? (
          <LegalPage type="terms" />
        ) : path === "/copyright-policy" ? (
          <LegalPage type="copyright" />
        ) : (
          <HomePage
            onNavigate={navigate}
            onQuickUpload={handleQuickUpload}
            onQuickSample={handleQuickSample}
          />
        )}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
