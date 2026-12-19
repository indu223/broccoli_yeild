import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sprout, MapPin, History, CloudSun, ArrowRight, X } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [fields, setFields] = useState([]);
  const [history, setHistory] = useState([]);
  const [showOnboarding, setShowOnboarding] = useState(() => !localStorage.getItem("broccoli_onboarded"));

  useEffect(() => {
    api.get("/fields").then((r) => setFields(r.data)).catch(() => {});
    api.get("/predictions/history").then((r) => setHistory(r.data)).catch(() => {});
  }, []);

  const closeOnboarding = () => {
    localStorage.setItem("broccoli_onboarded", "true");
    setShowOnboarding(false);
  };

  const chartData = history.slice(0, 6).reverse().map((h, i) => ({
    name: `#${h.id}`,
    yield: h.predicted_yield_kg_ha,
  }));

  return (
    <div className="space-y-6">
      {showOnboarding && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-[#14532D]">{t("onboarding.title")}</h2>
              <button onClick={closeOnboarding} className="p-1 text-gray-500 hover:text-gray-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="space-y-2 text-sm text-gray-700 mb-5">
              <li>{t("onboarding.step1")}</li>
              <li>{t("onboarding.step2")}</li>
              <li>{t("onboarding.step3")}</li>
              <li>{t("onboarding.step4")}</li>
              <li>{t("onboarding.step5")}</li>
            </ul>
            <button
              onClick={closeOnboarding}
              className="w-full py-2.5 bg-[#14532D] text-white font-semibold rounded-lg hover:bg-green-900"
            >
              {t("onboarding.close")}
            </button>
          </div>
        </div>
      )}

      <div className="bg-gradient-to-r from-[#0D3B1E] via-[#14532D] to-[#166534] text-white p-6 rounded-2xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-[#4ADE80] text-xs font-bold uppercase tracking-wider mb-2">
            Smart Broccoli Platform
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold">
            {t("nav.dashboard")} — {user?.full_name}
          </h1>
          <p className="text-sm text-emerald-100/80 mt-0.5">{user?.district}, {user?.state}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/camera"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white font-semibold rounded-xl border border-white/20 transition-all text-sm"
          >
            <span>AI Camera</span>
          </Link>
          <Link
            to="/predict"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#22C55E] text-[#0D3B1E] font-bold rounded-xl hover:bg-[#4ADE80] shadow-sm transition-all text-sm"
          >
            <Sprout className="w-4 h-4" />
            <span>{t("nav.predict")}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="agri-card-hover p-5">
          <div className="flex items-center justify-between text-gray-500 text-sm">
            <span className="font-medium">{t("nav.fields")}</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-[#16A34A]"><MapPin className="w-5 h-5" /></span>
          </div>
          <p className="text-3xl font-extrabold text-[#14532D] mt-2">{fields.length}</p>
        </div>
        <div className="agri-card-hover p-5">
          <div className="flex items-center justify-between text-gray-500 text-sm">
            <span className="font-medium">{t("nav.history")}</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-[#16A34A]"><History className="w-5 h-5" /></span>
          </div>
          <p className="text-3xl font-extrabold text-[#14532D] mt-2">{history.length}</p>
        </div>
        <div className="agri-card-hover p-5">
          <div className="flex items-center justify-between text-gray-500 text-sm">
            <span className="font-medium">Latest Yield</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-[#16A34A]"><Sprout className="w-5 h-5" /></span>
          </div>
          <p className="text-2xl font-extrabold text-[#14532D] mt-2">
            {history[0] ? `${history[0].predicted_yield_kg_ha.toLocaleString()} kg/ha` : "—"}
          </p>
        </div>
        <div className="agri-card-hover p-5">
          <div className="flex items-center justify-between text-gray-500 text-sm">
            <span className="font-medium">{t("nav.weather")}</span>
            <span className="p-2 rounded-xl bg-amber-50 text-[#EAB308]"><CloudSun className="w-5 h-5" /></span>
          </div>
          <Link to="/weather" className="text-sm font-bold text-[#14532D] hover:underline mt-3 inline-flex items-center gap-1">
            View Live Forecast <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
          <h2 className="font-bold text-[#14532D] mb-4">Recent Predicted Broccoli Yield (kg/ha)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="yield" fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
