import React from "react";

interface FooterProps {
  onNavigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2">
            <a
              href="/"
              onClick={(e) => go(e, "/")}
              className="inline-flex items-center gap-2.5 text-white font-display text-lg font-bold tracking-tight"
            >
              <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <rect width="28" height="28" rx="7" fill="#1E293B" />
                <path d="M8.5 18.5L14 7.5L19.5 18.5H16.5L14 13.2L11.5 18.5H8.5Z" fill="#FFFFFF" />
                <rect x="11.5" y="19.5" width="5" height="2" rx="1" fill="#8B5CF6" />
              </svg>
              <span>AI Media Cleaner</span>
            </a>
            <p className="mt-4 text-sm text-slate-400 leading-relaxed max-w-sm">
              Browser-first image conversion, compression, resizing, and video editing paired with
              precision cloud AI reconstruction for authorized media workflows.
            </p>
            <p className="mt-4 text-xs text-slate-500">
              Browser-local processing by default · Automatic temporary buffer cleanup
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Image & AI Tools</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="/image-watermark-remover" onClick={(e) => go(e, "/image-watermark-remover")} className="hover:text-white transition-colors">
                  AI Watermark Remover
                </a>
              </li>
              <li>
                <a href="/free-background-remover" onClick={(e) => go(e, "/free-background-remover")} className="hover:text-white transition-colors">
                  Background Remover
                </a>
              </li>
              <li>
                <a href="/free-image-compressor" onClick={(e) => go(e, "/free-image-compressor")} className="hover:text-white transition-colors">
                  Image Compressor
                </a>
              </li>
              <li>
                <a href="/image-resizer" onClick={(e) => go(e, "/image-resizer")} className="hover:text-white transition-colors">
                  Image Resizer
                </a>
              </li>
              <li>
                <a href="/image-cropper" onClick={(e) => go(e, "/image-cropper")} className="hover:text-white transition-colors">
                  Image Cropper
                </a>
              </li>
              <li>
                <a href="/image-enhancer" onClick={(e) => go(e, "/image-enhancer")} className="hover:text-white transition-colors">
                  Image Enhancer
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Converters & Video</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="/free-image-converter" onClick={(e) => go(e, "/free-image-converter")} className="hover:text-white transition-colors">
                  Free Image Converter
                </a>
              </li>
              <li>
                <a href="/png-to-webp" onClick={(e) => go(e, "/png-to-webp")} className="hover:text-white transition-colors">
                  PNG to WebP
                </a>
              </li>
              <li>
                <a href="/jpg-to-webp" onClick={(e) => go(e, "/jpg-to-webp")} className="hover:text-white transition-colors">
                  JPG to WebP
                </a>
              </li>
              <li>
                <a href="/png-to-jpg" onClick={(e) => go(e, "/png-to-jpg")} className="hover:text-white transition-colors">
                  PNG to JPG
                </a>
              </li>
              <li>
                <a href="/free-video-compressor" onClick={(e) => go(e, "/free-video-compressor")} className="hover:text-white transition-colors">
                  Video Compressor
                </a>
              </li>
              <li>
                <a href="/video-converter" onClick={(e) => go(e, "/video-converter")} className="hover:text-white transition-colors">
                  Video Converter
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Company & Legal</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="/pricing" onClick={(e) => go(e, "/pricing")} className="hover:text-white transition-colors">
                  Pricing
                </a>
              </li>
              <li>
                <a href="/about" onClick={(e) => go(e, "/about")} className="hover:text-white transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="/privacy-policy" onClick={(e) => go(e, "/privacy-policy")} className="hover:text-white transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms-of-service" onClick={(e) => go(e, "/terms-of-service")} className="hover:text-white transition-colors">
                  Terms of Service
                </a>
              </li>
              <li>
                <a href="/copyright-policy" onClick={(e) => go(e, "/copyright-policy")} className="hover:text-white transition-colors">
                  Copyright Policy
                </a>
              </li>
              <li>
                <a href="/sitemap.xml" className="hover:text-white transition-colors">
                  XML Sitemap
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} AI Media Cleaner. All rights reserved.</p>
          <p>Process only media assets you own or hold explicit editing rights to.</p>
        </div>
      </div>
    </footer>
  );
};
