import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays } from "lucide-react";
import api from "../services/api";

export default function CalendarPage() {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    planting_date: "2026-11-01",
    transplanting_date: "2026-11-25",
    season: "Winter",
    land_area_ha: 2.0,
  });
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = () => api.get("/planning/calendar").then((r) => setTasks(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const generate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/planning/calendar/generate", {
        ...form,
        land_area_ha: Number(form.land_area_ha),
      });
      setTasks(res.data);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    await api.put(`/planning/calendar/${id}`, { status });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("calendarPage.title")}</h1>

      <form onSubmit={generate} className="bg-white p-5 rounded-xl border border-gray-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">{t("calendarPage.plantingDate")}</label>
          <input type="date" value={form.planting_date} onChange={(e) => setForm({ ...form, planting_date: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">{t("calendarPage.transplantingDate")}</label>
          <input type="date" value={form.transplanting_date} onChange={(e) => setForm({ ...form, transplanting_date: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">{t("calendarPage.season")}</label>
          <select value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
            <option value="Winter">{t("calendarPage.winter")}</option>
            <option value="Summer">{t("calendarPage.summer")}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">{t("calendarPage.landArea")}</label>
          <input type="number" step="0.1" value={form.land_area_ha} onChange={(e) => setForm({ ...form, land_area_ha: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <button type="submit" disabled={loading} className="px-4 py-2 bg-[#14532D] text-white font-semibold rounded-lg text-sm inline-flex items-center justify-center gap-1.5">
          <CalendarDays className="w-4 h-4" /> {loading ? t("calendarPage.generating") : t("calendarPage.generateBtn")}
        </button>
      </form>

      <div className="space-y-3">
        {tasks.map((task) => {
          const trCat = t(`calendarPage.categories.${task.category}`, { defaultValue: task.category });
          const trTitle = t(`calendarPage.tasks.${task.title}.title`, { defaultValue: task.title });
          const trNotes = t(`calendarPage.tasks.${task.title}.notes`, { defaultValue: task.notes });
          return (
            <div key={task.id} className="bg-white p-4 rounded-xl border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-green-100 text-[#14532D] text-xs font-bold uppercase">{trCat}</span>
                  <span className="text-xs text-gray-500 font-semibold">{task.due_date}</span>
                </div>
                <p className="font-bold text-[#14532D] mt-1">{trTitle}</p>
                <p className="text-xs text-gray-600">{trNotes}</p>
              </div>
              <div className="flex items-center gap-2">
                {["completed", "postponed", "skipped"].map((st) => (
                  <button
                    key={st}
                    onClick={() => updateStatus(task.id, st)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold capitalize border ${
                      task.status === st ? "bg-[#14532D] text-white border-[#14532D]" : "bg-white text-gray-700 border-gray-300"
                    }`}
                  >
                    {t(`calendarPage.${st}`)}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
