import React, { useState } from "react";
import { Droplets, HelpCircle, RotateCcw, AlertTriangle, CheckCircle2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import api from "../services/api";

const INITIAL_FORM = {
  water_ph: "",
  ec_ds_m: "",
  tds_mg_l: "",
  sodium_val: "",
  sodium_unit: "meq/L",
  chloride_val: "",
  chloride_unit: "meq/L",
  sar: "",
};

const COLOR_BADGE = {
  green: "bg-emerald-100 text-emerald-900 border-emerald-200",
  yellow: "bg-amber-100 text-amber-900 border-amber-200",
  orange: "bg-orange-100 text-orange-900 border-orange-200",
  red: "bg-red-100 text-red-900 border-red-200",
  grey: "bg-gray-100 text-gray-700 border-gray-200",
};

const THRESHOLD_MAP = {
  water_ph: { limit: 8.4, label: "FAO Max (8.4)" },
  ec_ds_m: { limit: 0.7, label: "Suitable (<0.7 dS/m)" },
  tds_mg_l: { limit: 450, label: "Suitable (<450 mg/L)" },
  sodium: { limit: 3.0, label: "Suitable (<3.0 meq/L)" },
  chloride: { limit: 4.0, label: "Suitable (<4.0 meq/L)" },
  sar: { limit: 3.0, label: "Low Risk (≤3.0)" },
};

export default function WaterQualityPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(() => {
    try {
      const saved = localStorage.getItem("broccoli_water_quality");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const payload = {
        water_ph: form.water_ph === "" ? null : Number(form.water_ph),
        ec_ds_m: form.ec_ds_m === "" ? null : Number(form.ec_ds_m),
        tds_mg_l: form.tds_mg_l === "" ? null : Number(form.tds_mg_l),
        sodium_val: form.sodium_val === "" ? null : Number(form.sodium_val),
        sodium_unit: form.sodium_unit,
        chloride_val: form.chloride_val === "" ? null : Number(form.chloride_val),
        chloride_unit: form.chloride_unit,
        sar: form.sar === "" ? null : Number(form.sar),
      };
      const res = await api.post("/water-quality/analyze", payload);
      setResult(res.data);
      localStorage.setItem("broccoli_water_quality", JSON.stringify(res.data));
    } catch (err) {
      setError(err.response?.data?.detail || "Water quality analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setError("");
    setResult(null);
    localStorage.removeItem("broccoli_water_quality");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="p-2.5 rounded-xl bg-emerald-100 text-[#14532D]">
          <Droplets className="w-6 h-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-[#14532D]">Water Quality Analyzer</h1>
          <p className="text-sm text-gray-600">FAO Paper 29 Irrigation Water Assessment for Broccoli Cultivation</p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <form onSubmit={handleAnalyze} className="agri-card p-5 md:p-6 space-y-5">
        <h2 className="text-lg font-bold text-[#14532D]">Analyze Your Irrigation Water</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-gray-700 mb-1">
              <span>Water pH (dimensionless)</span>
              <span title="Normal FAO 29 range: 6.5–8.4"><HelpCircle className="w-3.5 h-3.5 text-gray-400" /></span>
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="14"
              placeholder="e.g. 7.2"
              value={form.water_ph}
              onChange={(e) => setForm({ ...form, water_ph: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-gray-700 mb-1">
              <span>Electrical Conductivity (dS/m at 25°C)</span>
              <span title="Salinity indicator. Suitable: < 0.7 dS/m"><HelpCircle className="w-3.5 h-3.5 text-gray-400" /></span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="30"
              placeholder="e.g. 0.65"
              value={form.ec_ds_m}
              onChange={(e) => setForm({ ...form, ec_ds_m: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-gray-700 mb-1">
              <span>Total Dissolved Solids (mg/L)</span>
              <span title="Dissolved salts. Suitable: < 450 mg/L"><HelpCircle className="w-3.5 h-3.5 text-gray-400" /></span>
            </label>
            <input
              type="number"
              step="1"
              min="0"
              max="20000"
              placeholder="e.g. 380"
              value={form.tds_mg_l}
              onChange={(e) => setForm({ ...form, tds_mg_l: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-gray-700 mb-1">
              <span>Sodium Concentration</span>
              <span title="Converted to meq/L internally if entered in mg/L"><HelpCircle className="w-3.5 h-3.5 text-gray-400" /></span>
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                min="0"
                max="5000"
                placeholder="e.g. 2.5"
                value={form.sodium_val}
                onChange={(e) => setForm({ ...form, sodium_val: e.target.value })}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <select
                value={form.sodium_unit}
                onChange={(e) => setForm({ ...form, sodium_unit: e.target.value })}
                className="px-2 py-2 border border-gray-300 rounded-lg text-xs font-semibold"
              >
                <option value="meq/L">meq/L</option>
                <option value="mg/L">mg/L</option>
              </select>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-gray-700 mb-1">
              <span>Chloride Concentration</span>
              <span title="Converted to meq/L internally if entered in mg/L"><HelpCircle className="w-3.5 h-3.5 text-gray-400" /></span>
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                min="0"
                max="5000"
                placeholder="e.g. 3.0"
                value={form.chloride_val}
                onChange={(e) => setForm({ ...form, chloride_val: e.target.value })}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <select
                value={form.chloride_unit}
                onChange={(e) => setForm({ ...form, chloride_unit: e.target.value })}
                className="px-2 py-2 border border-gray-300 rounded-lg text-xs font-semibold"
              >
                <option value="meq/L">meq/L</option>
                <option value="mg/L">mg/L</option>
              </select>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-gray-700 mb-1">
              <span>SAR (dimensionless, lab-reported)</span>
              <span title="Evaluated with EC for infiltration risk. Not computed from Na alone."><HelpCircle className="w-3.5 h-3.5 text-gray-400" /></span>
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              placeholder="e.g. 2.1"
              value={form.sar}
              onChange={(e) => setForm({ ...form, sar: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-[#14532D] text-white font-semibold rounded-xl hover:bg-green-900 inline-flex items-center gap-2 text-sm disabled:opacity-60"
          >
            <Droplets className="w-4 h-4 text-[#22C55E]" />
            <span>{loading ? "Analyzing..." : "Analyze Water"}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 bg-white border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 inline-flex items-center gap-2 text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-6">
          {/* A. Overall Status */}
          <div className="agri-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">Overall Preliminary Assessment</p>
                <h3 className="text-2xl font-extrabold text-[#14532D]">{result.overall_status}</h3>
              </div>
              <div className="flex gap-3 text-xs">
                <span className="px-3 py-1.5 rounded-lg bg-[#F4F7F2] font-semibold">
                  Entered: {result.entered_count} / {result.total_parameters}
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-900 font-semibold">
                  Attention Needed: {result.attention_count}
                </span>
              </div>
            </div>

            {result.identified_risks.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Identified Risks</p>
                {result.identified_risks.map((r, i) => <p key={i}>• {r}</p>)}
              </div>
            )}

            <div className="space-y-1 text-sm">
              <p className="font-bold text-[#14532D]">Broccoli-Specific Recommendations</p>
              {result.recommendations.map((rec, i) => (
                <p key={i} className="flex items-start gap-1.5 text-gray-700">
                  <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </p>
              ))}
            </div>
            <p className="text-xs text-gray-500">{result.source_reference}</p>
          </div>

          {/* B. 6 Parameter Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.parameters.map((p) => (
              <div key={p.key} className="agri-card p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold text-[#14532D] text-sm">{p.name}</h4>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${COLOR_BADGE[p.color]}`}>
                    {p.status}
                  </span>
                </div>
                <p className="text-2xl font-extrabold text-gray-900">
                  {p.value !== null ? p.value : "—"} <span className="text-xs font-normal text-gray-500">{p.unit}</span>
                </p>
                <p className="text-xs text-gray-500"><b>Reference:</b> {p.reference_range}</p>
                <p className="text-xs text-gray-700">{p.explanation}</p>
                <p className="text-xs text-gray-600"><b>Effect:</b> {p.effect}</p>
              </div>
            ))}
          </div>

          {/* C. Separate Charts for Entered Parameters */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.parameters
              .filter((p) => p.value !== null)
              .map((p) => {
                const th = THRESHOLD_MAP[p.key];
                const chartData = [{ name: p.name, value: p.value }];
                return (
                  <div key={p.key} className="agri-card p-4">
                    <h4 className="font-bold text-[#14532D] text-xs mb-2">{p.name} ({p.unit})</h4>
                    <div className="h-44">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                          <YAxis />
                          <Tooltip />
                          {th && <ReferenceLine y={th.limit} stroke="#EAB308" strokeDasharray="4 4" label={{ value: th.label, fontSize: 10 }} />}
                          <Bar dataKey="value" fill="#14532D" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
