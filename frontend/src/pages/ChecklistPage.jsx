import React, { useEffect, useState } from "react";
import { CheckSquare, Square, Info } from "lucide-react";
import api from "../services/api";

const STAGES = [
  {
    num: 1,
    title: "Stage 1: Land Preparation",
    ref: "Reference: Soil pH 6.0–6.8 | Rooting depth 450–600 mm | Optimum temp 15.5–17°C",
    items: [
      "Soil testing",
      "Soil pH verification",
      "NPK nutrient analysis",
      "Soil drainage checking",
      "Rooting depth assessment",
      "Irrigation water quality testing",
      "Deep ploughing",
      "Land preparation",
      "Weather suitability checking",
    ],
  },
  {
    num: 2,
    title: "Stage 2: Seedling Preparation",
    ref: "Reference: Use well-aerated medium; avoid oversized/leggy seedlings",
    items: [
      "Select suitable broccoli seeds",
      "Prepare nursery trays",
      "Prepare well-aerated growing medium",
      "Maintain moisture",
      "Monitor germination",
      "Check seedling health",
      "Check leaf development",
      "Avoid oversized and unhealthy seedlings",
      "Prepare seedlings for transplanting",
    ],
  },
  {
    num: 3,
    title: "Stage 3: Transplanting",
    ref: "Reference population: 20,000–40,000 plants per hectare",
    items: [
      "Verify field readiness",
      "Check seedling health",
      "Prepare planting holes",
      "Maintain suitable plant spacing",
      "Plant seedlings vertically",
      "Prevent root bending and damage",
      "Firm the soil around seedlings",
      "Irrigate immediately after transplanting",
    ],
  },
  {
    num: 4,
    title: "Stage 4: Fertilizer Management",
    ref: "Source-guideline reference (requires local soil validation): N 200–240 kg/ha, P 50–60 kg/ha, K 250 kg/ha | Summer: 7, 14, 28 DAT (5g/plant) | Winter: 14, 28, 45 DAT (5g/plant)",
    items: [
      "Upload or enter soil test results",
      "Analyse nitrogen, phosphorus and potassium",
      "Calculate nutrient requirements",
      "Recommend suitable fertilizer products",
      "Calculate fertilizer quantity according to land area",
      "Display fertilizer quantity in kg and bags",
      "Display fertilizer application timing",
      "Record applied fertilizer",
      "Compare recommended and actual application",
    ],
  },
  {
    num: 5,
    title: "Stage 5: Irrigation Management",
    ref: "Reference total water requirement: ~440 mm (plan using rainfall, soil moisture & crop stage)",
    items: [
      "Check water availability",
      "Check soil moisture",
      "Check rainfall forecast",
      "Select irrigation method",
      "Plan irrigation schedule",
      "Record water application",
      "Monitor water stress",
      "Avoid allowing soil to dry out",
    ],
  },
  {
    num: 6,
    title: "Stage 6: Crop Growth Monitoring",
    ref: "Visual stages: 1. Seedling → 2. Vegetative → 3. Head Initiation → 4. Head Development → 5. Mature",
    items: [
      "Check leaf colour",
      "Monitor plant height",
      "Inspect plant health",
      "Check pests",
      "Check diseases",
      "Monitor nutrient deficiency symptoms",
      "Check broccoli head formation",
      "Record crop photographs",
      "Update crop growth progress",
    ],
  },
  {
    num: 7,
    title: "Stage 7: Harvesting and Marketing",
    ref: "Harvest firm, compact dark-green heads before florets open",
    items: [
      "Inspect broccoli head maturity",
      "Check head quality",
      "Plan harvesting date",
      "Harvest using a sharp knife",
      "Separate damaged heads",
      "Record harvested quantity",
      "Store in a cool place",
      "Record market selling price",
      "Calculate actual revenue",
    ],
  },
];

export default function ChecklistPage() {
  const [progress, setProgress] = useState({});

  useEffect(() => {
    api.get("/planning/checklist").then((r) => {
      setProgress(r.data);
      localStorage.setItem("broccoli_checklist_cache", JSON.stringify(r.data));
    }).catch(() => {
      const cached = localStorage.getItem("broccoli_checklist_cache");
      if (cached) setProgress(JSON.parse(cached));
    });
  }, []);

  const toggle = async (stageNum, item) => {
    const key = `${stageNum}:${item}`;
    const nextVal = !progress[key];
    setProgress((prev) => ({ ...prev, [key]: nextVal }));
    try {
      await api.post("/planning/checklist/toggle", {
        stage_number: stageNum,
        item_key: item,
        completed: nextVal,
      });
    } catch {
      // keep local state for offline-friendly UX
    }
  };

  const totalItems = STAGES.reduce((acc, s) => acc + s.items.length, 0);
  const completedCount = Object.values(progress).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#14532D]">7-Stage Broccoli Cultivation Checklist</h1>
          <p className="text-sm text-gray-600">Completed: <b>{completedCount}</b> / {totalItems} tasks</p>
        </div>
        <div className="w-48 bg-gray-200 rounded-full h-3 overflow-hidden">
          <div
            className="bg-[#22C55E] h-3 transition-all"
            style={{ width: `${Math.round((completedCount / totalItems) * 100)}%` }}
          />
        </div>
      </div>

      <div className="space-y-4">
        {STAGES.map((stage) => (
          <div key={stage.num} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-3">
            <h2 className="font-bold text-[#14532D] text-lg">{stage.title}</h2>
            <div className="p-2.5 rounded-lg bg-green-50 border border-green-100 text-xs text-[#14532D] flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{stage.ref}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {stage.items.map((item) => {
                const checked = !!progress[`${stage.num}:${item}`];
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggle(stage.num, item)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left text-sm transition-colors ${
                      checked
                        ? "bg-green-50 border-[#22C55E] text-[#14532D] font-medium"
                        : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-[#22C55E] shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-400 shrink-0" />
                    )}
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
