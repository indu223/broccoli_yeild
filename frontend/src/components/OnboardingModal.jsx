import React, { useEffect, useState } from "react";
import { Sprout, MapPin, Brain, Camera, FileText, X, ChevronLeft, ChevronRight } from "lucide-react";

const STEPS = [
  {
    num: 1,
    title: "Welcome to Smart Broccoli AI",
    desc: "Smart Broccoli AI helps farmers make better broccoli cultivation decisions using AI yield prediction, fertilizer planning, and crop monitoring.",
    icon: Sprout,
  },
  {
    num: 2,
    title: "Enter Your Farm Information",
    desc: "Easily enter your farm location, land area, soil information (pH, N, P, K, moisture), crop details, and irrigation water parameters.",
    icon: MapPin,
  },
  {
    num: 3,
    title: "Get AI-Powered Recommendations",
    desc: "Use AI broccoli yield prediction, N-P-K fertilizer bag recommendations, FAO water quality analysis, and live Open-Meteo weather forecasts.",
    icon: Brain,
  },
  {
    num: 4,
    title: "Monitor Your Crop",
    desc: "Use the AI Camera Assistant to inspect leaves and heads, track 3D broccoli growth stages, and follow your farming calendar activities.",
    icon: Camera,
  },
  {
    num: 5,
    title: "View and Save Reports",
    desc: "View prediction results, review fertilizer & water recommendations, track your prediction history, and download bilingual PDF reports.",
    icon: FileText,
  },
];

export default function OnboardingModal({ isOpen, onClose }) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setStepIdx(0);
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const current = STEPS[stepIdx];
  const Icon = current.icon;
  const isLast = stepIdx === STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-emerald-900/15 space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
            Step {current.num} of {STEPS.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800"
            aria-label="Close tutorial"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden" aria-hidden="true">
          <div
            className="bg-[#22C55E] h-2 transition-all duration-200"
            style={{ width: `${((stepIdx + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        <div className="flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-emerald-100 text-[#14532D] shrink-0">
            <Icon className="w-7 h-7" />
          </div>
          <div>
            <h2 id="onboarding-title" className="text-lg font-bold text-[#14532D]">
              {current.title}
            </h2>
            <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">{current.desc}</p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-gray-500 hover:text-gray-800 px-2 py-1.5"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i - 1)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-bold hover:bg-green-900"
              >
                Finish
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i + 1)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-bold hover:bg-green-900"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
