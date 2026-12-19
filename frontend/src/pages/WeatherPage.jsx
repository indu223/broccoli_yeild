import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CloudSun, Wind, Droplets, AlertTriangle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import api from "../services/api";

export default function WeatherPage() {
  const { t } = useTranslation();
  const [district, setDistrict] = useState("Guntur");
  const [districts, setDistricts] = useState(["Guntur", "Vijayawada", "Hyderabad", "Bengaluru", "Pune"]);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadWeather = async (dist) => {
    setLoading(true);
    try {
      const res = await api.get(`/weather?district=${encodeURIComponent(dist)}`);
      setWeather(res.data);
    } catch {
      setWeather({ available: false, error: t("weatherPage.fetchError") });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get("/weather/districts").then((r) => setDistricts(r.data.districts)).catch(() => {});
    loadWeather(district);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.weather")}</h1>
        <div className="flex items-center gap-2">
          <select
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              loadWeather(e.target.value);
            }}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
          >
            {districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      </div>

      {loading && <p className="text-sm text-gray-600">{t("weatherPage.loading")}</p>}

      {weather && !weather.available && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          {weather.error}
        </div>
      )}

      {weather?.available && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between text-gray-500 text-sm">
                <span>{t("weatherPage.temperature")}</span>
                <CloudSun className="w-5 h-5 text-[#EAB308]" />
              </div>
              <p className="text-3xl font-bold text-[#14532D] mt-2">{weather.current.temperature_c} °C</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between text-gray-500 text-sm">
                <span>{t("weatherPage.humidity")}</span>
                <Droplets className="w-5 h-5 text-[#22C55E]" />
              </div>
              <p className="text-3xl font-bold text-[#14532D] mt-2">{weather.current.humidity_pct}%</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between text-gray-500 text-sm">
                <span>{t("weatherPage.windSpeed")}</span>
                <Wind className="w-5 h-5 text-blue-500" />
              </div>
              <p className="text-3xl font-bold text-[#14532D] mt-2">{weather.current.wind_speed_kmh} km/h</p>
            </div>
          </div>

          {weather.alerts?.length > 0 && (
            <div className="space-y-2">
              {weather.alerts.map((a, i) => (
                <div key={i} className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{a}</span>
                </div>
              ))}
            </div>
          )}

          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="font-bold text-[#14532D] mb-4">{t("weatherPage.forecastTitle")} ({weather.district})</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weather.forecast}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="temp_max" stroke="#14532D" name={t("weatherPage.maxTemp")} strokeWidth={2} />
                  <Line type="monotone" dataKey="temp_min" stroke="#22C55E" name={t("weatherPage.minTemp")} strokeWidth={2} />
                  <Line type="monotone" dataKey="precipitation_mm" stroke="#3B82F6" name={t("weatherPage.rain")} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
