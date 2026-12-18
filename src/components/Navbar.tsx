import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Menu, Upload, X } from "lucide-react";

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onUploadClick: () => void;
}

const IMAGE_TOOLS_ITEMS = [
  { label: "Image Watermark Remover", path: "/image-watermark-remover" },
  { label: "Background Remover", path: "/free-background-remover" },
  { label: "Image Compressor", path: "/free-image-compressor" },
  { label: "Image Resizer", path: "/image-resizer" },
  { label: "Image Cropper", path: "/image-cropper" },
  { label: "Image Enhancer", path: "/image-enhancer" },
  { label: "Batch Processor", path: "/batch-processor" },
];

const AI_TOOLS_ITEMS = [
  { label: "AI Watermark Remover", path: "/image-watermark-remover" },
  { label: "AI Background Remover", path: "/free-background-remover" },
  { label: "AI 2K / 4K Upscaler", path: "/image-enhancer" },
];

export const Navbar: React.FC<NavbarProps> = ({ currentPath, onNavigate, onUploadClick }) => {
  const [openDropdown, setOpenDropdown] = useState<"image" | "ai" | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleLink = (path: string) => {
    setOpenDropdown(null);
    setMobileOpen(false);
    onNavigate(path);
  };

  const isActive = (paths: string[]) => paths.includes(currentPath);

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLink("/");
          }}
          className="flex items-center gap-2.5 text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-600 rounded-md"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="7" fill="#0F172A" />
            <path
              d="M8.5 18.5L14 7.5L19.5 18.5H16.5L14 13.2L11.5 18.5H8.5Z"
              fill="#FFFFFF"
            />
            <rect x="11.5" y="19.5" width="5" height="2" rx="1" fill="#8B5CF6" />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight">
            AI Media Cleaner
          </span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleLink("/");
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentPath === "/"
                ? "text-slate-950 border-violet-600"
                : "border-transparent hover:text-slate-950"
            }`}
          >
            Home
          </a>

          {/* Image Tools Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === "image" ? null : "image")}
              aria-expanded={openDropdown === "image"}
              className={`flex items-center gap-1 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive([
                  "/image-tools",
                  "/free-image-compressor",
                  "/image-resizer",
                  "/image-cropper",
                  "/image-enhancer",
                  "/batch-processor",
                ])
                  ? "text-slate-950 border-violet-600"
                  : "border-transparent hover:text-slate-950"
              }`}
            >
              <span>Image Tools</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
            {openDropdown === "image" && (
              <div className="absolute left-0 top-full mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50">
                {IMAGE_TOOLS_ITEMS.map((item) => (
                  <a
                    key={item.path}
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      handleLink(item.path);
                    }}
                    className={`block px-4 py-2 text-sm transition-colors ${
                      currentPath === item.path
                        ? "bg-violet-50 text-violet-700 font-medium"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-950"
                    }`}
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <a
            href="/free-image-converter"
            onClick={(e) => {
              e.preventDefault();
              handleLink("/free-image-converter");
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isActive(["/free-image-converter", "/image-converter", "/png-to-webp", "/jpg-to-webp", "/png-to-jpg"])
                ? "text-slate-950 border-violet-600"
                : "border-transparent hover:text-slate-950"
            }`}
          >
            Image Converter
          </a>

          {/* AI Tools Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === "ai" ? null : "ai")}
              aria-expanded={openDropdown === "ai"}
              className={`flex items-center gap-1 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive(["/image-watermark-remover", "/free-background-remover", "/ai-tools"])
                  ? "text-slate-950 border-violet-600"
                  : "border-transparent hover:text-slate-950"
              }`}
            >
              <span>AI Tools</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
            {openDropdown === "ai" && (
              <div className="absolute left-0 top-full mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50">
                {AI_TOOLS_ITEMS.map((item) => (
                  <a
                    key={item.path + item.label}
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      handleLink(item.path);
                    }}
                    className={`block px-4 py-2 text-sm transition-colors ${
                      currentPath === item.path
                        ? "bg-violet-50 text-violet-700 font-medium"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-950"
                    }`}
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <a
            href="/video-tools"
            onClick={(e) => {
              e.preventDefault();
              handleLink("/video-tools");
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isActive(["/video-tools", "/free-video-compressor", "/video-converter"])
                ? "text-slate-950 border-violet-600"
                : "border-transparent hover:text-slate-950"
            }`}
          >
            Video Tools
          </a>

          <a
            href="/pricing"
            onClick={(e) => {
              e.preventDefault();
              handleLink("/pricing");
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentPath === "/pricing"
                ? "text-slate-950 border-violet-600"
                : "border-transparent hover:text-slate-950"
            }`}
          >
            Pricing
          </a>

          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              handleLink("/about");
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentPath === "/about"
                ? "text-slate-950 border-violet-600"
                : "border-transparent hover:text-slate-950"
            }`}
          >
            About Us
          </a>
        </nav>

        {/* Zone 3: Single primary action + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onUploadClick}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs focus-visible:outline-2 focus-visible:outline-violet-600"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Image</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="lg:hidden p-2.5 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1 max-h-[75vh] overflow-y-auto">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleLink("/");
            }}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 hover:bg-slate-50"
          >
            Home
          </a>
          <div className="pt-2 pb-1 px-3 text-xs font-semibold text-slate-400">Image Tools</div>
          {IMAGE_TOOLS_ITEMS.map((item) => (
            <a
              key={item.path}
              href={item.path}
              onClick={(e) => {
                e.preventDefault();
                handleLink(item.path);
              }}
              className="block px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-50"
            >
              {item.label}
            </a>
          ))}
          <a
            href="/free-image-converter"
            onClick={(e) => {
              e.preventDefault();
              handleLink("/free-image-converter");
            }}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 hover:bg-slate-50"
          >
            Image Converter
          </a>
          <a
            href="/video-tools"
            onClick={(e) => {
              e.preventDefault();
              handleLink("/video-tools");
            }}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 hover:bg-slate-50"
          >
            Video Tools
          </a>
          <a
            href="/pricing"
            onClick={(e) => {
              e.preventDefault();
              handleLink("/pricing");
            }}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 hover:bg-slate-50"
          >
            Pricing
          </a>
          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              handleLink("/about");
            }}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 hover:bg-slate-50"
          >
            About Us
          </a>
        </div>
      )}
    </header>
  );
};
