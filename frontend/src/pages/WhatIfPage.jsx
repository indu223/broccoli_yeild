import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Sliders } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import api from "../services/api";

export default function WhatIfPage() {
  const { t } = useTranslation();
  const [sim, setSim] = useState({
    nitrogen_dose: 130,
    phosphorus_dose: 70,
    potassium_dose: 70,
    irrigation_mm: 40,
    expected_rainfall: 650,
    expected_price_per_kg: 35,
  });
  const [resData, setResData] = useState(null);
  const [loading, setLoading] = useState(false);

  const runSimulation = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        base_input: {
          soil_ph: 6.5,
          nitrogen: 85,
          phosphorus: 45,
          potassium: 55,
          soil_moisture: 68,
          organic_carbon: 0.75,
          soil_type: "Loamy",
          temperature: 21.5,
          rainfall: 620,
          humidity: 68,
          farm_area: 2.0,
          area_unit: "hectare",
          district: "Guntur",
          state: "Andhra Pradesh",
          expected_price_per_kg: Number(sim.expected_price_per_kg),
        },
        nitrogen_dose: Number(sim.nitrogen_dose),
        phosphorus_dose: Number(sim.phosphorus_dose),
        potassium_dose: Number(sim.potassium_dose),
        irrigation_mm: Number(sim.irrigation_mm),
        expected_rainfall: Number(sim.expected_rainfall),
        expected_price_per_kg: Number(sim.expected_price_per_kg),
      };
      const res = await api.post("/predictions/what-if", payload);
      setResData(res.data);
    } finally {
      setLoading(false);
    }
  };

  const chartData = resData
    ? [
        { name: t("whatIfPage.baseline"), yield: resData.baseline.predicted_yield_kg_ha, cost: resData.baseline.fertilizer_cost_inr },
        { name: t("whatIfPage.simulated"), yield: resData.simulated.predicted_yield_kg_ha, cost: resData.simulated.fertilizer_cost_inr },
      ]
    : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.whatIf")}</h1>

      <form onSubmit={runSimulation} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            ["nitrogen_dose", t("whatIfPage.nDose")],
            ["phosphorus_dose", t("whatIfPage.pDose")],
            ["potassium_dose", t("whatIfPage.kDose")],
            ["irrigation_mm", t("whatIfPage.irrigation")],
            ["expected_rainfall", t("whatIfPage.expectedRain")],
            ["expected_price_per_kg", t("whatIfPage.sellingPrice")],
          ].map(([k, label]) => (
            <div key={k}>
              <label className="block text-xs font-semibold text-gray-700 mb-1">{label}</label>
              <input
                type="number"
                value={sim[k]}
                onChange={(e) => setSim({ ...sim, [k]: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          ))}
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 bg-[#14532D] text-white font-semibold rounded-xl hover:bg-green-900 inline-flex items-center gap-2"
        >
          <Sliders className="w-4 h-4 text-[#22C55E]" />
          <span>{loading ? t("whatIfPage.simulating") : t("whatIfPage.runBtn")}</span>
        </button>
      </form>

      {resData && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-xl border border-gray-200">
              <p className="text-xs text-gray-500 uppercase">{t("whatIfPage.yieldDiff")}</p>
              <p className="text-2xl font-bold text-[#14532D]">
                {resData.comparison.yield_difference_kg_ha > 0 ? "+" : ""}
                {resData.comparison.yield_difference_kg_ha} kg/ha ({resData.comparison.yield_change_percent}%)
              </p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-200">
              <p className="text-xs text-gray-500 uppercase">{t("whatIfPage.costDiff")}</p>
              <p className="text-2xl font-bold text-[#14532D]">₹{resData.comparison.cost_difference_inr.toLocaleString()}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-200">
              <p className="text-xs text-gray-500 uppercase">{t("whatIfPage.profitDiff")}</p>
              <p className="text-2xl font-bold text-[#22C55E]">₹{resData.comparison.estimated_profit_difference_inr.toLocaleString()}</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200">
            <h2 className="font-bold text-[#14532D] mb-3">{t("whatIfPage.chartTitle")}</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="yield" fill="#14532D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-gray-500 mt-2">{t("whatIfPage.disclaimer")}</p>
          </div>
        </div>
      )}
    </div>
  );
}
