import React from "react";

interface LegalPageProps {
  type: "privacy" | "terms" | "copyright";
}

export const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      {type === "privacy" && (
        <>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-slate-950">Privacy Policy</h1>
            <p className="text-xs text-slate-500 font-mono">Last updated: December 2026</p>
          </div>
          <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                1. Local Browser Processing
              </h2>
              <p>
                Core tools—including standard PNG/JPG/WebP conversion, resizing, cropping, tone and
                sharpening filters, batch ZIP creation, and FFmpeg.wasm video processing—execute
                locally inside your web browser. Your files do not leave your device for these
                operations.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                2. Cloud AI & Server-Assisted Processing
              </h2>
              <p>
                When you explicitly initiate AI Watermark Detection/Inpainting, AI Background
                Removal, AI 2K/4K Upscaling, or AVIF/PNG quantization, the image is sent over HTTPS
                to our processing endpoint solely to fulfill that request. Buffers remain strictly in
                volatile memory and are discarded automatically when the response completes.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                3. Analytics & Advertising
              </h2>
              <p>
                We reserve clean, non-intrusive ad slots outside active editing canvases and may
                record aggregate page-view analytics without tracking or inspecting user media
                content.
              </p>
            </section>
          </div>
        </>
      )}

      {type === "terms" && (
        <>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-slate-950">Terms of Service</h1>
            <p className="text-xs text-slate-500 font-mono">Last updated: December 2026</p>
          </div>
          <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                1. Acceptable Use
              </h2>
              <p>
                You may only upload and edit images or videos that you own, created, or hold valid
                license and explicit permission to modify. Automated scraping or abusive API
                flooding is prohibited.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                2. File Limits & Availability
              </h2>
              <p>
                Browser image processing supports files up to 25 MB; browser WebAssembly video
                processing supports clips up to 150 MB. AI features depend on upstream model
                availability and quota limits.
              </p>
            </section>
          </div>
        </>
      )}

      {type === "copyright" && (
        <>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-slate-950">Copyright Policy</h1>
            <p className="text-xs text-slate-500 font-mono">Last updated: December 2026</p>
          </div>
          <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Authorized Watermark & Overlay Removal Only
              </h2>
              <p>
                AI Media Cleaner provides watermark detection and reconstruction strictly for
                authorized workflows—such as removing your own camera date stamps, cleaning draft
                proofs you created, restoring archived family scans, or editing licensed stock
                assets where removal is permitted.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                User Attestation
              </h2>
              <p>
                Users must confirm ownership or explicit editing permission before running AI
                watermark removal or video delogo operations. Removing third-party copyright notices
                without authorization violates these terms and applicable intellectual property law.
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  );
};
