import React, { useState } from "react";
import { Check } from "lucide-react";

interface PricingPageProps {
  onNavigate: (path: string) => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ onNavigate }) => {
  const [annual, setAnnual] = useState(true);
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);

  const plans = [
    {
      name: "Starter Free",
      audience: "For individuals & daily browser workflows",
      price: "$0",
      cadence: "forever",
      credits: "Local unlimited + standard AI quota",
      features: [
        "Unlimited local image conversion (12 pairs)",
        "Unlimited browser image compression, resize & crop",
        "Browser FFmpeg.wasm video tools up to 150 MB",
        "Batch processing with ZIP export",
        "No compulsory login required",
      ],
      cta: "Use Free Tools Now",
      highlighted: false,
      action: () => onNavigate("/free-image-converter"),
    },
    {
      name: "Studio Pro",
      audience: "For creators, photographers & e-commerce stores",
      price: annual ? "$12" : "$16",
      cadence: annual ? "per month, billed annually" : "per month",
      credits: "500 AI Cloud Credits / month",
      features: [
        "Everything in Starter Free",
        "500 monthly Cloud AI credits (Watermark, BG, 4K Upscale)",
        "Priority batch AI queue with zero ad placements",
        "4K ultra-resolution cutout & inpainting exports",
        "Saved preset profiles for social & store dimensions",
      ],
      cta: "Select Studio Pro",
      highlighted: true,
      action: () =>
        setSelectedNotice(
          "Studio Pro subscription checkout is configured as a billing integration placeholder. All core image, AI, and video tools are currently unlocked to test directly."
        ),
    },
    {
      name: "Team & API Credits",
      audience: "For agencies & high-volume media pipelines",
      price: annual ? "$39" : "$49",
      cadence: annual ? "per month, billed annually" : "per month",
      credits: "2,500 AI Cloud Credits / month",
      features: [
        "2,500 rollover AI processing credits",
        "Pay-as-you-go top-up credit packs ($10 / 1,000 credits)",
        "Multi-seat workspace & shared brand templates",
        "Dedicated GPU video transcoding queue (roadmap)",
        "Priority technical support",
      ],
      cta: "Select Team Credits",
      highlighted: false,
      action: () =>
        setSelectedNotice(
          "Team & API Credit packs are configured as a billing integration placeholder. Contact sales or test tools directly without login."
        ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 text-balance">
          Transparent Pricing for Local Speed & Cloud AI
        </h1>
        <p className="text-base text-slate-600">
          Browser-local tools remain free with no signup. Upgrade only when you need high-volume
          Cloud AI credits or ad-free team workflows.
        </p>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl mt-2">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              !annual ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              annual ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
            }`}
          >
            Annual (Save 25%)
          </button>
        </div>
      </div>

      {selectedNotice && (
        <div className="max-w-2xl mx-auto bg-violet-50 border border-violet-200 rounded-xl px-4 py-3 text-sm text-violet-950 text-center">
          {selectedNotice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`rounded-2xl p-7 flex flex-col justify-between bg-white ${
              plan.highlighted
                ? "border-2 border-violet-600 shadow-md"
                : "border border-slate-200"
            }`}
          >
            <div>
              <h2 className="font-display text-lg font-bold text-slate-950">{plan.name}</h2>
              <p className="text-xs text-slate-500 mt-1">{plan.audience}</p>

              <div className="mt-6 flex items-baseline gap-2">
                <span className="font-display text-4xl font-extrabold text-slate-950 tabular-nums">
                  {plan.price}
                </span>
                <span className="text-xs text-slate-500">{plan.cadence}</span>
              </div>

              <div className="mt-2 font-mono text-xs font-medium text-violet-700">
                {plan.credits}
              </div>

              <ul className="mt-6 space-y-3 border-t border-slate-200 pt-5 text-sm text-slate-700">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={plan.action}
              className={`mt-8 w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors ${
                plan.highlighted
                  ? "bg-violet-700 text-white hover:bg-violet-800"
                  : "bg-slate-900 text-white hover:bg-slate-800"
              }`}
            >
              {plan.cta}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
