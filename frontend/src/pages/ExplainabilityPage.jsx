import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScatterChart, Scatter, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from "recharts";
import api from "../services/api";

export default function ExplainabilityPage() {
  const { t } = useTranslation();
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    api.get("/predictions/model-metrics").then((r) => setMetrics(r.data)).catch(() => {});
  }, []);

  if (!metrics) return <p className="text-sm text-gray-600">{t("explainPage.loading")}</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.explainability")}</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200">
          <p className="text-xs text-gray-500 uppercase">{t("explainPage.r2")}</p>
          <p className="text-2xl font-bold text-[#14532D]">{metrics.r2_score}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200">
          <p className="text-xs text-gray-500 uppercase">{t("explainPage.rmse")}</p>
          <p className="text-2xl font-bold text-[#14532D]">{metrics.rmse} kg/ha</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200">
          <p className="text-xs text-gray-500 uppercase">{t("explainPage.mae")}</p>
          <p className="text-2xl font-bold text-[#14532D]">{metrics.mae} kg/ha</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200">
          <p className="text-xs text-gray-500 uppercase">{t("explainPage.split")}</p>
          <p className="text-2xl font-bold text-[#14532D]">{metrics.training_samples} / {metrics.testing_samples}</p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-gray-200 text-sm space-y-1">
        <p><b>{t("explainPage.model")}</b> {metrics.model_type}</p>
        <p><b>{t("explainPage.arch")}</b> {metrics.architecture}</p>
        <p><b>{t("explainPage.dataset")}</b> {metrics.dataset_type} ({metrics.total_samples} {t("explainPage.samples")})</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <h2 className="font-bold text-[#14532D] mb-3">{t("explainPage.actualVsPred")}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid />
                <XAxis type="number" dataKey="actual" name="Actual" />
                <YAxis type="number" dataKey="predicted" name="Predicted" />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                <Scatter data={metrics.actual_vs_predicted} fill="#22C55E" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200">
          <h2 className="font-bold text-[#14532D] mb-3">{t("explainPage.errorDist")}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.actual_vs_predicted.slice(0, 25)}>
                <XAxis dataKey="sample" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="error" fill="#14532D" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
