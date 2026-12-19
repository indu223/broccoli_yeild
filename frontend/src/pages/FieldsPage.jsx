import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { MapPin, Trash2, Plus } from "lucide-react";
import api from "../services/api";

export default function FieldsPage() {
  const { t } = useTranslation();
  const [fields, setFields] = useState([]);
  const [form, setForm] = useState({
    name: "",
    area_value: 1.5,
    area_unit: "hectare",
    district: "Guntur",
    state: "Andhra Pradesh",
    soil_type: "Loamy",
    previous_crop: "Rice",
    current_season: "Rabi",
  });

  const load = () => api.get("/fields").then((r) => setFields(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const addField = async (e) => {
    e.preventDefault();
    await api.post("/fields", { ...form, area_value: Number(form.area_value) });
    setForm({ ...form, name: "" });
    load();
  };

  const removeField = async (id) => {
    await api.delete(`/fields/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.fields")}</h1>

      <form onSubmit={addField} className="bg-white p-5 rounded-xl border border-gray-200 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input
          type="text"
          required
          placeholder={t("fieldsPage.namePlaceholder")}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
        <input
          type="number"
          step="0.1"
          required
          value={form.area_value}
          onChange={(e) => setForm({ ...form, area_value: e.target.value })}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
        <input
          type="text"
          required
          value={form.district}
          onChange={(e) => setForm({ ...form, district: e.target.value })}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
        <button type="submit" className="px-4 py-2 bg-[#14532D] text-white font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 text-sm">
          <Plus className="w-4 h-4" /> {t("fieldsPage.addBtn")}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((f) => (
          <div key={f.id} className="bg-white p-4 rounded-xl border border-gray-200 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 font-bold text-[#14532D]">
                <MapPin className="w-4 h-4 text-[#22C55E]" />
                <span>{f.name}</span>
              </div>
              <p className="text-xs text-gray-600 mt-1">
                {f.area_value} {f.area_unit} • {f.district}, {f.state} • {f.soil_type}
              </p>
            </div>
            <button onClick={() => removeField(f.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
