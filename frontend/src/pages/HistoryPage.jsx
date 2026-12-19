import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileDown } from "lucide-react";
import api from "../services/api";

export default function HistoryPage() {
  const { t } = useTranslation();
  const [records, setRecords] = useState([]);

  useEffect(() => {
    api.get("/predictions/history").then((r) => setRecords(r.data)).catch(() => {});
  }, []);

  const downloadPdf = async (id) => {
    const res = await api.get(`/predictions/history/${id}/pdf`, { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `broccoli_report_${id}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.history")}</h1>
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8FAF5] text-gray-700">
            <tr>
              <th className="p-3">{t("historyPage.id")}</th>
              <th className="p-3">{t("historyPage.season")}</th>
              <th className="p-3">{t("historyPage.yield")}</th>
              <th className="p-3">{t("historyPage.total")}</th>
              <th className="p-3">{t("historyPage.npk")}</th>
              <th className="p-3">{t("historyPage.comment")}</th>
              <th className="p-3">{t("historyPage.pdf")}</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id} className="border-t border-gray-100">
                <td className="p-3 font-semibold">#{r.id}</td>
                <td className="p-3">{r.season || "Rabi"}</td>
                <td className="p-3 font-bold text-[#14532D]">{r.predicted_yield_kg_ha.toLocaleString()}</td>
                <td className="p-3">{r.total_production_kg.toLocaleString()}</td>
                <td className="p-3">{r.npk.n_kg_ha} / {r.npk.p2o5_kg_ha} / {r.npk.k2o_kg_ha}</td>
                <td className="p-3 text-xs text-gray-600">{r.officer_comment || "—"}</td>
                <td className="p-3">
                  <button
                    onClick={() => downloadPdf(r.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#14532D] text-white rounded text-xs font-semibold"
                  >
                    <FileDown className="w-3.5 h-3.5" /> PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
