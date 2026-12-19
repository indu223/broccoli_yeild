import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

function getLastPrediction() {
  try {
    const raw = localStorage.getItem("broccoli_last_prediction");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function FertilizerPage() {
  const { t } = useTranslation();
  const last = getLastPrediction();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.fertilizer")}</h1>
      {!last ? (
        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <p className="text-sm text-gray-600 mb-3">{t("fertilizerPlan.noPrediction")}</p>
          <Link to="/predict" className="px-4 py-2 bg-[#14532D] text-white rounded-lg text-sm font-semibold">
            {t("fertilizerPlan.goToPredict")}
          </Link>
        </div>
      ) : (
        <div className="bg-white p-5 rounded-xl border border-gray-200 space-y-4">
          <h2 className="font-bold text-[#14532D]">{t("fertilizerPlan.scheduleTitle")}</h2>
          {last.application_schedule.map((s) => {
            const trStage = t(`fertilizerPlan.stages.${s.stage}.stage`, { defaultValue: s.stage });
            const trTiming = t(`fertilizerPlan.stages.${s.stage}.timing`, { defaultValue: s.timing });
            const trNotes = t(`fertilizerPlan.stages.${s.stage}.notes`, { defaultValue: s.notes });
            return (
              <div key={s.stage} className="p-3 rounded-lg bg-[#F8FAF5] border border-gray-200 text-sm">
                <p className="font-bold text-[#14532D]">{trStage} — {trTiming}</p>
                <p className="text-gray-700">
                  {t("fertilizerPlan.urea")}: {s.urea_kg} {t("fertilizerPlan.kg")} |{" "}
                  {t("fertilizerPlan.dap")}: {s.dap_kg} {t("fertilizerPlan.kg")} |{" "}
                  {t("fertilizerPlan.mop")}: {s.mop_kg} {t("fertilizerPlan.kg")}
                </p>
                <p className="text-xs text-gray-500 mt-1">{trNotes}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SoilAnalysisPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.soil")}</h1>
      <div className="bg-white p-5 rounded-xl border border-gray-200 text-sm space-y-2">
        <p><b>{t("soilPage.phLabel")}</b> {t("soilPage.phVal")}</p>
        <p><b>{t("soilPage.nLabel")}</b> {t("soilPage.nVal")}</p>
        <p><b>{t("soilPage.pLabel")}</b> {t("soilPage.pVal")}</p>
        <p><b>{t("soilPage.kLabel")}</b> {t("soilPage.kVal")}</p>
        <p><b>{t("soilPage.mLabel")}</b> {t("soilPage.mVal")}</p>
      </div>
    </div>
  );
}

export function CostBenefitPage() {
  const { t } = useTranslation();
  const last = getLastPrediction();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.costBenefit")}</h1>
      {!last ? (
        <div className="bg-white p-6 rounded-xl border border-gray-200 text-sm">
          {t("costBenefitPage.noPrediction")}
        </div>
      ) : (
        <div className="bg-white p-5 rounded-xl border border-gray-200 space-y-2 text-sm">
          <p><b>{t("costBenefitPage.revenue")}</b> ₹{last.cost_benefit.estimated_revenue_inr.toLocaleString()}</p>
          <p><b>{t("costBenefitPage.cost")}</b> ₹{last.cost_benefit.fertilizer_cost_inr.toLocaleString()}</p>
          <p className="text-lg font-bold text-[#22C55E]">
            {t("costBenefitPage.netReturn")} ₹{last.cost_benefit.estimated_net_return_inr.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500 pt-2">{t("costBenefitPage.disclaimer")}</p>
        </div>
      )}
    </div>
  );
}

export function ReportsPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.reports")}</h1>
      <div className="bg-white p-5 rounded-xl border border-gray-200 text-sm">
        <p className="mb-3">{t("reportsPage.desc")}</p>
        <Link to="/history" className="px-4 py-2 bg-[#14532D] text-white rounded-lg font-semibold inline-block">
          {t("reportsPage.openHistory")}
        </Link>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { t } = useTranslation();
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.full_name || "");
  const [msg, setMsg] = useState("");

  const save = async (e) => {
    e.preventDefault();
    const res = await api.put("/auth/me", { full_name: name });
    setUser(res.data);
    localStorage.setItem("broccoli_user", JSON.stringify(res.data));
    setMsg(t("profilePage.updated"));
  };

  return (
    <div className="space-y-4 max-w-lg">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.profile")}</h1>
      {msg && <p className="text-sm text-[#22C55E] font-semibold">{msg}</p>}
      <form onSubmit={save} className="bg-white p-5 rounded-xl border border-gray-200 space-y-3">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">{t("profilePage.fullName")}</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <p className="text-xs text-gray-500">{t("profilePage.email")} {user?.email} | {t("profilePage.role")} {user?.role}</p>
        <button type="submit" className="px-4 py-2 bg-[#14532D] text-white rounded-lg text-sm font-semibold">{t("profilePage.save")}</button>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  return (
    <div className="space-y-4 max-w-lg">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.settings")}</h1>
      <div className="bg-white p-5 rounded-xl border border-gray-200 space-y-3">
        <label className="block text-sm font-semibold">Preferred Language</label>
        <select
          value={i18n.language}
          onChange={(e) => {
            i18n.changeLanguage(e.target.value);
            localStorage.setItem("broccoli_lang", e.target.value);
          }}
          className="px-3 py-2 border rounded-lg text-sm"
        >
          <option value="en">English</option>
          <option value="te">తెలుగు (Telugu)</option>
          <option value="hi">हिन्दी (Hindi)</option>
        </select>
      </div>
    </div>
  );
}

export function HelpPage() {
  const { t } = useTranslation();
  const replay = () => {
    localStorage.removeItem("broccoli_onboarded");
    window.location.href = "/dashboard";
  };
  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.help")}</h1>
      <div className="bg-white p-5 rounded-xl border border-gray-200 space-y-2 text-sm">
        <h2 className="font-bold text-[#14532D]">{t("onboarding.title")}</h2>
        <p>{t("onboarding.step1")}</p>
        <p>{t("onboarding.step2")}</p>
        <p>{t("onboarding.step3")}</p>
        <p>{t("onboarding.step4")}</p>
        <p>{t("onboarding.step5")}</p>
        <button onClick={replay} className="mt-3 px-4 py-2 bg-[#14532D] text-white rounded-lg font-semibold">
          {t("onboarding.replay")}
        </button>
      </div>
    </div>
  );
}
