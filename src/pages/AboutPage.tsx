import React from "react";
import { Cpu, Globe, Lock, Layers } from "lucide-react";

interface AboutPageProps {
  onNavigate: (path: string) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="space-y-4 max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 text-balance">
          Built for Fast, Honest Online Media Processing
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          AI Media Cleaner brings everyday format conversion, lossless optimization, video
          transcoding, and precision AI image reconstruction into a single coherent workspace—without
          forcing accounts, hiding quality controls, or faking results.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            icon: <Globe className="w-5 h-5 text-violet-700" />,
            title: "Browser-First Execution",
            desc: "Canvas and WebAssembly (FFmpeg.wasm) handle resizing, cropping, filtering, format conversion, and video compression directly inside your device memory.",
          },
          {
            icon: <Cpu className="w-5 h-5 text-violet-700" />,
            title: "Real AI Vision & Reconstruction",
            desc: "Watermark detection, hard-mask texture inpainting, hair-preserving background cutouts, and 2K/4K upscaling use dedicated vision models instead of simple blurring.",
          },
          {
            icon: <Lock className="w-5 h-5 text-violet-700" />,
            title: "Zero Persistent Storage",
            desc: "Server-assisted requests operate purely on ephemeral in-memory buffers that are discarded immediately after returning your result.",
          },
          {
            icon: <Layers className="w-5 h-5 text-violet-700" />,
            title: "Responsible Copyright Guardrails",
            desc: "Watermark editing tools are designed strictly for creators cleaning their own proofs, drafts, camera date stamps, or licensed assets.",
          },
        ].map((card) => (
          <div key={card.title} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
            <div>{card.icon}</div>
            <h2 className="font-display text-lg font-semibold text-slate-950">{card.title}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </div>

      <div className="bg-slate-950 text-white rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <h2 className="font-display text-xl font-bold">Ready to process your media?</h2>
          <p className="text-sm text-slate-300 mt-1">
            Open any image converter, AI editor, or video tool with zero signup.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("/free-image-converter")}
          className="px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 whitespace-nowrap"
        >
          Open Workspace
        </button>
      </div>
    </div>
  );
};
