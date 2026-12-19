import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../services/api";

export default function OfficerPage() {
  const { t } = useTranslation();
  const [records, setRecords] = useState([]);
  const [comments, setComments] = useState({});

  const load = () => api.get("/predictions/history").then((r) => setRecords(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const submitComment = async (id) => {
    const comment = comments[id];
    if (!comment) return;
    await api.post(`/predictions/history/${id}/comment`, { comment });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.officer")}</h1>
      <div className="space-y-4">
        {records.map((r) => (
          <div key={r.id} className="bg-white p-4 rounded-xl border border-gray-200 space-y-2">
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <span className="font-bold text-[#14532D]">Prediction #{r.id} • {r.input?.district}</span>
              <span className="font-semibold">Yield: {r.predicted_yield_kg_ha.toLocaleString()} kg/ha</span>
            </div>
            <p className="text-xs text-gray-600">
              N-P-K: {r.npk.n_kg_ha} / {r.npk.p2o5_kg_ha} / {r.npk.k2o_kg_ha} kg/ha
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder={r.officer_comment || "Add advisory comment..."}
                value={comments[r.id] || ""}
                onChange={(e) => setComments({ ...comments, [r.id]: e.target.value })}
                className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
              />
              <button
                onClick={() => submitComment(r.id)}
                className="px-3 py-1.5 bg-[#14532D] text-white rounded-lg text-xs font-semibold"
              >
                Save Advice
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
