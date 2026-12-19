import React from "react";
import { Link } from "react-router-dom";
import { Sprout, Brain, CloudSun, ShieldCheck, ArrowRight, Globe } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F4F7F2] via-white to-[#ECFDF5] text-[#111827]">
      <header className="bg-white/80 backdrop-blur-md border-b border-emerald-900/10 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[#14532D] font-extrabold text-xl tracking-tight">
            <span className="p-1.5 rounded-xl bg-emerald-100">
              <Sprout className="w-6 h-6 text-[#16A34A]" />
            </span>
            <span>Broccoli AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="px-4 py-2 text-sm font-semibold text-[#14532D] hover:bg-emerald-50 rounded-xl transition-colors">
              Login
            </Link>
            <Link to="/register" className="px-5 py-2 text-sm font-semibold bg-gradient-to-r from-[#14532D] to-[#166534] text-white rounded-xl hover:shadow-md transition-all">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-4 py-10 md:py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="text-left">
            <span className="inline-block px-3 py-1 rounded-full bg-green-100 text-[#14532D] text-xs font-bold uppercase tracking-wider mb-4">
              HackWithAditya 2026 • Team Quantum_hack (#106)
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold text-[#14532D] leading-tight">
              AI-Powered Broccoli Yield Prediction &amp; Fertilizer Recommendation
            </h1>
            <p className="mt-4 text-base md:text-lg text-gray-600">
              Precision agriculture powered by Multi-Layer Perceptron (MLP) neural networks, SHAP explainable AI,
              Open-Meteo live weather, and multilingual voice support in English, తెలుగు, and हिन्दी.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#14532D] text-white font-semibold rounded-xl hover:bg-green-900 shadow-sm"
              >
                Launch Platform <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-gray-300 text-[#14532D] font-semibold rounded-xl hover:bg-gray-50"
              >
                Create Farmer Account
              </Link>
            </div>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="w-full rounded-2xl shadow-lg border border-green-100 bg-gradient-to-br from-[#F8FAF5] via-[#ECFDF5] to-[#D1FAE5] p-8 flex items-center justify-center">
              <svg viewBox="0 0 480 270" className="w-full h-auto" role="img" aria-label="AI-Powered Broccoli Yield Prediction Illustration">
                <defs>
                  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#22C55E" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#22C55E" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="300" cy="125" r="95" fill="url(#glow)" />
                <circle cx="300" cy="125" r="82" fill="none" stroke="#22C55E" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.6" />
                <circle cx="300" cy="125" r="64" fill="none" stroke="#EAB308" strokeWidth="1" strokeDasharray="3 5" opacity="0.7" />
                <path d="M180 215 Q300 200 420 215 L420 250 L180 250 Z" fill="#4B3621" />
                <path d="M298 205 Q285 225 270 238 M300 205 Q300 230 302 244 M302 205 Q318 225 332 236" stroke="#A1887F" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <path d="M288 208 L292 145 L308 145 L312 208 Z" fill="#4ADE80" />
                <path d="M290 175 Q245 160 235 135 Q265 140 290 162 Z" fill="#16A34A" />
                <path d="M310 175 Q355 160 365 135 Q335 140 310 162 Z" fill="#16A34A" />
                <circle cx="300" cy="105" r="32" fill="#14532D" />
                <circle cx="272" cy="120" r="24" fill="#15803D" />
                <circle cx="328" cy="120" r="24" fill="#15803D" />
                <circle cx="285" cy="92" r="22" fill="#166534" />
                <circle cx="315" cy="92" r="22" fill="#166534" />
                <circle cx="220" cy="80" r="4" fill="#22C55E" opacity="0.8" />
                <circle cx="385" cy="75" r="5" fill="#EAB308" opacity="0.85" />
                <circle cx="395" cy="155" r="3.5" fill="#22C55E" opacity="0.75" />
                <circle cx="215" cy="150" r="3.5" fill="#3B82F6" opacity="0.75" />
              </svg>
            </div>
          </div>
        </div>

        {/* Step 1: 4-Stage Broccoli Growth Cycle Visualization */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-emerald-900/10 shadow-sm text-left">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#22C55E]">
                Step 1 • Broccoli Cultivation Lifecycle
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-[#14532D]">
                Broccoli Growth Stages &amp; Nutrient Timeline
              </h2>
            </div>
            <span className="text-xs text-gray-500">Basal → 1st Top Dressing → 2nd Top Dressing → Harvest</span>
          </div>

          <div className="rounded-xl bg-gradient-to-b from-[#F8FAF5] to-[#ECFDF5] border border-green-100 p-4 overflow-x-auto">
            <svg viewBox="0 0 960 280" className="w-full min-w-[640px] h-auto" role="img" aria-label="Four Broccoli Growth Stages">
              <path d="M120 110 Q240 85 360 105 T600 95 T840 85" fill="none" stroke="#22C55E" strokeWidth="2" strokeDasharray="6 5" opacity="0.7" />
              <circle cx="240" cy="95" r="4" fill="#EAB308" />
              <circle cx="480" cy="100" r="4" fill="#22C55E" />
              <circle cx="720" cy="90" r="4" fill="#EAB308" />
              <rect x="20" y="210" width="920" height="55" rx="8" fill="#4B3621" />
              <path d="M20 210 Q250 203 480 210 T940 210" fill="none" stroke="#6D4C41" strokeWidth="3" />
              <g transform="translate(120, 0)">
                <path d="M0 210 Q-8 228 -16 238 M0 210 Q4 230 8 242" stroke="#D7CCC8" strokeWidth="1.8" fill="none" />
                <path d="M0 210 L0 182" stroke="#4ADE80" strokeWidth="3" strokeLinecap="round" />
                <ellipse cx="-9" cy="180" rx="9" ry="5" transform="rotate(-25 -9 180)" fill="#22C55E" />
                <ellipse cx="9" cy="180" rx="9" ry="5" transform="rotate(25 9 180)" fill="#22C55E" />
              </g>
              <g transform="translate(360, 0)">
                <path d="M0 210 Q-14 230 -28 245 M0 210 Q0 235 2 250 M0 210 Q14 230 26 244" stroke="#D7CCC8" strokeWidth="2" fill="none" />
                <path d="M-4 210 L-2 155 L2 155 L4 210 Z" fill="#4ADE80" />
                <path d="M0 185 Q-35 170 -45 145 Q-18 152 0 175 Z" fill="#16A34A" />
                <path d="M0 185 Q35 170 45 145 Q18 152 0 175 Z" fill="#16A34A" />
                <path d="M0 165 Q-25 145 -30 122 Q-10 132 0 155 Z" fill="#22C55E" />
                <path d="M0 165 Q25 145 30 122 Q10 132 0 155 Z" fill="#22C55E" />
              </g>
              <g transform="translate(600, 0)">
                <path d="M0 210 Q-18 232 -34 248 M0 210 Q-2 238 0 254 M0 210 Q18 232 34 248" stroke="#D7CCC8" strokeWidth="2.2" fill="none" />
                <path d="M-6 210 L-4 140 L4 140 L6 210 Z" fill="#4ADE80" />
                <path d="M-3 180 Q-48 165 -58 135 Q-24 145 -3 168 Z" fill="#15803D" />
                <path d="M3 180 Q48 165 58 135 Q24 145 3 168 Z" fill="#15803D" />
                <circle cx="0" cy="126" r="18" fill="#166534" />
                <circle cx="-12" cy="133" r="13" fill="#15803D" />
                <circle cx="12" cy="133" r="13" fill="#15803D" />
              </g>
              <g transform="translate(840, 0)">
                <path d="M0 210 Q-22 234 -42 252 M0 210 Q-4 240 -2 258 M0 210 Q22 234 42 252" stroke="#D7CCC8" strokeWidth="2.5" fill="none" />
                <path d="M-8 210 L-5 130 L5 130 L8 210 Z" fill="#4ADE80" />
                <path d="M-5 178 Q-58 160 -70 125 Q-30 138 -5 165 Z" fill="#16A34A" />
                <path d="M5 178 Q58 160 70 125 Q30 138 5 165 Z" fill="#16A34A" />
                <circle cx="0" cy="100" r="30" fill="#14532D" />
                <circle cx="-24" cy="114" r="22" fill="#15803D" />
                <circle cx="24" cy="114" r="22" fill="#15803D" />
                <circle cx="-14" cy="86" r="20" fill="#166534" />
                <circle cx="14" cy="86" r="20" fill="#166534" />
              </g>
            </svg>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 text-xs">
            <div className="p-3 rounded-lg bg-[#F8FAF5] border border-gray-200">
              <p className="font-bold text-[#14532D]">Stage 1: Germination &amp; Seedling</p>
              <p className="text-gray-600 mt-1">Early crop establishment with two fresh leaves &amp; delicate white roots.</p>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAF5] border border-gray-200">
              <p className="font-bold text-[#14532D]">Stage 2: Vegetative Growth</p>
              <p className="text-gray-600 mt-1">Expanding leaf canopy &amp; stronger stem (1st Top Dressing: 25–30 DAT).</p>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAF5] border border-gray-200">
              <p className="font-bold text-[#14532D]">Stage 3: Crown Development</p>
              <p className="text-gray-600 mt-1">Central broccoli curd initiation (2nd Top Dressing: 45–50 DAT).</p>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAF5] border border-gray-200">
              <p className="font-bold text-[#14532D]">Stage 4: Full Maturity &amp; Harvest</p>
              <p className="text-gray-600 mt-1">Dense dark-green broccoli crown ready for optimal yield harvest.</p>
            </div>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-6 text-left">
          {[
            { icon: Brain, title: "MLP + SHAP AI", desc: "Real-time yield prediction (<1s) with transparent feature-level SHAP explanations." },
            { icon: Sprout, title: "Smart Bag Calculator", desc: "Accurate Urea, DAP & MOP bag counts without nutrient double-counting." },
            { icon: CloudSun, title: "Live Weather & What-If", desc: "Open-Meteo 7-day forecast integration and interactive ₹ profit simulation." },
            { icon: Globe, title: "EN / తెలుగు / हिन्दी", desc: "Full multilingual UI with Web Speech API voice output & PDF reports." },
          ].map((f) => (
            <div key={f.title} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
              <f.icon className="w-8 h-8 text-[#22C55E] mb-3" />
              <h3 className="font-bold text-[#14532D] text-lg">{f.title}</h3>
              <p className="text-sm text-gray-600 mt-1">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
