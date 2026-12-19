import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Sprout, CloudSun, Volume2, VolumeX, FileDown, AlertTriangle, CheckCircle2, Clock, Mic, MicOff
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import api from "../services/api";

export default function PredictPage() {
  const { t, i18n } = useTranslation();
  const [form, setForm] = useState({
    soil_ph: 6.5,
    nitrogen: 85,
    phosphorus: 45,
    potassium: 55,
    soil_moisture: 68,
    organic_carbon: 0.75,
    soil_type: "Loamy",
    farm_area: 2.0,
    area_unit: "hectare",
    district: "Guntur",
    state: "Andhra Pradesh",
    previous_crop: "Rice",
    current_season: "Rabi",
    sowing_date: "2026-11-15",
    temperature: 21.5,
    rainfall: 620,
    humidity: 68,
    expected_price_per_kg: 35,
  });

  const [loading, setLoading] = useState(false);
  const [weatherMsg, setWeatherMsg] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");

  const startVoiceInput = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceTranscript("Voice recognition is not supported in this browser. Please use Chrome or Edge.");
      return;
    }
    const rec = new SpeechRec();
    const langMap = { en: "en-IN", te: "te-IN", hi: "hi-IN" };
    rec.lang = langMap[i18n.language] || "en-IN";
    rec.interimResults = false;
    setListening(true);
    setVoiceTranscript("Listening... Speak e.g. 'pH 6.5 nitrogen 90 phosphorus 45 potassium 55 moisture 70 area 2'");

    rec.onresult = (event) => {
      const text = event.results[0][0].transcript;
      setVoiceTranscript(`Heard: "${text}"`);
      const lower = text.toLowerCase();
      const extract = (regex) => {
        const m = lower.match(regex);
        return m ? parseFloat(m[1]) : null;
      };
      const updates = {};
      const ph = extract(/(?:soil\s*p\s*h|p\s*h|పిహెచ్|పి\s*హెచ్|నేల\s*పిహెచ్|पीएच|पी\s*एच|मिट्टी\s*का\s*पीएच)(?:\s*(?:is|of|value))?\s*[:=]?\s*(\d+\.?\d*)/);
      const n = extract(/(?:nitrogen|\bn\b|నత్రజని|నైట్రోజన్|नाइट्रोजन)(?:\s*(?:is|of|value))?\s*[:=]?\s*(\d+\.?\d*)/);
      const p = extract(/(?:phosphorus|\bp\b|భాస్వరం|ఫాస్ఫరస్|फास्फोरस|फॉस्फोरस)(?:\s*(?:is|of|value))?\s*[:=]?\s*(\d+\.?\d*)/);
      const k = extract(/(?:potassium|\bk\b|పొటాషియం|पोटाशियम|पोटेशियम)(?:\s*(?:is|of|value))?\s*[:=]?\s*(\d+\.?\d*)/);
      const m = extract(/(?:soil\s*moisture|moisture|తేమ|నేల\s*తేమ|नमी|मिट्टी\s*की\s*नमी)(?:\s*(?:is|of|value))?\s*[:=]?\s*(\d+\.?\d*)/);
      const oc = extract(/(?:organic\s*carbon|carbon|కర్బనం|సేంద్రీయ\s*కర్బనం|कार्बन|जैविक\s*कार्बन)(?:\s*(?:is|of|value))?\s*[:=]?\s*(\d+\.?\d*)/);
      const area = extract(/(?:farm\s*area|area|విస్తీర్ణం|పొలం\s*విస్తీర్ణం|क्षेत्रफल|खेत\s*का\s*क्षेत्रफल)(?:\s*(?:is|of|value))?\s*[:=]?\s*(\d+\.?\d*)/);
      const temp = extract(/(?:temp(?:erature)?|ఉష్ణోగ్రత|तापमान)(?:\s*(?:is|of|value))?\s*[:=]?\s*(\d+\.?\d*)/);
      const rain = extract(/(?:rain(?:fall)?|వర్షపాతం|వర్షం|वर्षा|बारिश)(?:\s*(?:is|of|value))?\s*[:=]?\s*(\d+\.?\d*)/);
      const hum = extract(/(?:humidity|గాలిలో\s*తేమ|ఆర్ద్రత|आर्द्रता)(?:\s*(?:is|of|value))?\s*[:=]?\s*(\d+\.?\d*)/);
      const price = extract(/(?:price|ధర|అమ్మకపు\s*ధర|मूल्य|कीमत|दाम)(?:\s*(?:is|of|value))?\s*[:=]?\s*(\d+\.?\d*)/);

      if (ph !== null) updates.soil_ph = ph;
      if (n !== null) updates.nitrogen = n;
      if (p !== null) updates.phosphorus = p;
      if (k !== null) updates.potassium = k;
      if (m !== null) updates.soil_moisture = m;
      if (oc !== null) updates.organic_carbon = oc;
      if (area !== null) updates.farm_area = area;
      if (temp !== null) updates.temperature = temp;
      if (rain !== null) updates.rainfall = rain;
      if (hum !== null) updates.humidity = hum;
      if (price !== null) updates.expected_price_per_kg = price;

      if (lower.includes("acre") || lower.includes("ఎకర") || lower.includes("एकड़")) updates.area_unit = "acre";
      else if (lower.includes("hectare") || lower.includes("హెక్టార") || lower.includes("हेक्टेयर")) updates.area_unit = "hectare";

      if (lower.includes("clay") || lower.includes("బంకమట్టి") || lower.includes("चिकनी")) updates.soil_type = "Clay Loam";
      else if (lower.includes("sandy") || lower.includes("ఇసుక") || lower.includes("बलुई")) updates.soil_type = "Sandy Loam";
      else if (lower.includes("black cotton") || lower.includes("నల్ల రేగడి") || lower.includes("काली")) updates.soil_type = "Black Cotton";
      else if (lower.includes("loamy") || lower.includes("లోమీ") || lower.includes("दोमट")) updates.soil_type = "Loamy";

      const changedKeys = Object.keys(updates);
      if (changedKeys.length > 0) {
        setForm((prev) => ({ ...prev, ...updates }));
        setVoiceTranscript(`Heard: "${text}" → Updated: ${changedKeys.join(", ")}`);
      } else {
        setVoiceTranscript(`Heard: "${text}" (No matching soil/farm numbers detected. Try: "pH 6.5 nitrogen 90 phosphorus 45 potassium 55 moisture 70")`);
      }
      setListening(false);
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceTranscript("Could not capture voice. Please try again.");
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleChange = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const fetchLiveWeather = async () => {
    setWeatherMsg("Detecting your live location...");
    const fetchByParams = async (url, label) => {
      try {
        const res = await api.get(url);
        if (res.data.available && res.data.current) {
          setForm((prev) => ({
            ...prev,
            temperature: res.data.current.temperature_c ?? prev.temperature,
            humidity: res.data.current.humidity_pct ?? prev.humidity,
          }));
          setWeatherMsg(`Live Open-Meteo weather loaded for ${label}.`);
        } else {
          setWeatherMsg(res.data.error || "Weather API unavailable. Enter values manually.");
        }
      } catch {
        setWeatherMsg("Could not reach weather service. Enter values manually.");
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(4);
          const lon = pos.coords.longitude.toFixed(4);
          fetchByParams(`/weather?lat=${lat}&lon=${lon}`, `your live location (${lat}, ${lon})`);
        },
        () => {
          fetchByParams(`/weather?district=${encodeURIComponent(form.district)}`, form.district);
        },
        { timeout: 6000 }
      );
    } else {
      fetchByParams(`/weather?district=${encodeURIComponent(form.district)}`, form.district);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const payload = {
        ...form,
        soil_ph: Number(form.soil_ph),
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
        soil_moisture: Number(form.soil_moisture),
        organic_carbon: Number(form.organic_carbon),
        farm_area: Number(form.farm_area),
        temperature: Number(form.temperature),
        rainfall: Number(form.rainfall),
        humidity: Number(form.humidity),
        expected_price_per_kg: Number(form.expected_price_per_kg),
      };
      const res = await api.post("/predictions/predict", payload);
      setResult(res.data);
      localStorage.setItem("broccoli_last_prediction", JSON.stringify(res.data));
    } catch (err) {
      setError(err.response?.data?.detail || "Prediction failed. Please check your inputs.");
    } finally {
      setLoading(false);
    }
  };

  const downloadPdf = async () => {
    if (!result?.prediction_id) return;
    try {
      const res = await api.get(`/predictions/history/${result.prediction_id}/pdf`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `broccoli_report_${result.prediction_id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      setError("Failed to download PDF report.");
    }
  };

  const toggleSpeak = () => {
    if (!("speechSynthesis" in window) || !result) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const langMap = { en: "en-IN", te: "te-IN", hi: "hi-IN" };
    const npk = result.npk_recommendation;
    const text =
      i18n.language === "te"
        ? `అంచనా వేసిన బ్రోకలీ దిగుబడి హెక్టారుకు ${result.predicted_yield_kg_ha} కిలోలు. నత్రజని ${npk.n_kg_ha}, భాస్వరం ${npk.p2o5_kg_ha}, పొటాషియం ${npk.k2o_kg_ha} కిలోలు సిఫార్సు చేయబడింది.`
        : i18n.language === "hi"
        ? `अनुमानित ब्रोकली उपज ${result.predicted_yield_kg_ha} किलोग्राम प्रति हेक्टेयर है। अनुशंसित नाइट्रोजन ${npk.n_kg_ha}, फास्फोरस ${npk.p2o5_kg_ha}, पोटाशियम ${npk.k2o_kg_ha} किलोग्राम प्रति हेक्टेयर है।`
        : `Predicted broccoli yield is ${result.predicted_yield_kg_ha} kg per hectare. Recommended N P K is ${npk.n_kg_ha}, ${npk.p2o5_kg_ha}, and ${npk.k2o_kg_ha} kg per hectare.`;

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langMap[i18n.language] || "en-IN";
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.predict")}</h1>
        <button
          type="button"
          onClick={startVoiceInput}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
            listening
              ? "bg-red-50 text-red-700 border-red-300 animate-pulse"
              : "bg-white text-[#14532D] border-green-300 hover:bg-green-50"
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#22C55E]" />}
          <span>{listening ? "Listening..." : "Speak Inputs (Voice Chat)"}</span>
        </button>
      </div>
      {voiceTranscript && (
        <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-[#14532D] text-xs font-medium">
          {voiceTranscript}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        {/* Soil Details */}
        <div>
          <h2 className="font-bold text-[#14532D] mb-3">{t("form.soilDetails")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ["soil_ph", t("form.soilPh"), "0.1"],
              ["nitrogen", t("form.nitrogen"), "1"],
              ["phosphorus", t("form.phosphorus"), "1"],
              ["potassium", t("form.potassium"), "1"],
              ["soil_moisture", t("form.soilMoisture"), "0.5"],
              ["organic_carbon", t("form.organicCarbon"), "0.05"],
            ].map(([key, label, step]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-gray-700 mb-1">{label}</label>
                <input
                  type="number"
                  step={step}
                  required
                  value={form[key]}
                  onChange={(e) => handleChange(key, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">{t("form.soilType")}</label>
              <select
                value={form.soil_type}
                onChange={(e) => handleChange("soil_type", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="Loamy">{t("form.soilTypes.loamy")}</option>
                <option value="Clay Loam">{t("form.soilTypes.clayLoam")}</option>
                <option value="Sandy Loam">{t("form.soilTypes.sandyLoam")}</option>
                <option value="Black Cotton">{t("form.soilTypes.blackCotton")}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Farm Details */}
        <div>
          <h2 className="font-bold text-[#14532D] mb-3">{t("form.farmDetails")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">{t("form.farmArea")}</label>
              <input
                type="number"
                step="0.1"
                required
                value={form.farm_area}
                onChange={(e) => handleChange("farm_area", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">{t("form.areaUnit")}</label>
              <select
                value={form.area_unit}
                onChange={(e) => handleChange("area_unit", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="hectare">Hectare</option>
                <option value="acre">Acre</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">{t("form.district")}</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => handleChange("district", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">{t("form.expectedPrice")}</label>
              <input
                type="number"
                step="1"
                value={form.expected_price_per_kg}
                onChange={(e) => handleChange("expected_price_per_kg", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          </div>
        </div>

        {/* Weather Details */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-bold text-[#14532D]">{t("form.weatherDetails")}</h2>
            <button
              type="button"
              onClick={fetchLiveWeather}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 rounded-lg hover:bg-amber-100"
            >
              <CloudSun className="w-4 h-4" /> {t("form.fetchWeather")}
            </button>
          </div>
          {weatherMsg && <p className="text-xs text-[#14532D] mb-2">{weatherMsg}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">{t("form.temperature")}</label>
              <input
                type="number"
                step="0.1"
                required
                value={form.temperature}
                onChange={(e) => handleChange("temperature", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">{t("form.rainfall")}</label>
              <input
                type="number"
                step="1"
                required
                value={form.rainfall}
                onChange={(e) => handleChange("rainfall", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">{t("form.humidity")}</label>
              <input
                type="number"
                step="0.5"
                required
                value={form.humidity}
                onChange={(e) => handleChange("humidity", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto px-6 py-3 bg-[#14532D] text-white font-semibold rounded-xl hover:bg-green-900 disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          <Sprout className="w-5 h-5 text-[#22C55E]" />
          <span>{loading ? t("form.generating") : t("form.generateBtn")}</span>
        </button>
      </form>

      {/* Results Dashboard */}
      {result && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-gray-200">
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <Clock className="w-4 h-4 text-[#22C55E]" />
              <span>
                {t("results.execTime")}: <b>{result.execution_time_ms} ms</b> (ML Inference: {result.inference_time_ms} ms)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleSpeak}
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-[#14532D] border border-green-200 rounded-lg text-sm font-semibold hover:bg-green-100"
              >
                {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{speaking ? t("results.stopAudio") : t("results.listenBtn")}</span>
              </button>
              <button
                type="button"
                onClick={downloadPdf}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#14532D] text-white rounded-lg text-sm font-semibold hover:bg-green-900"
              >
                <FileDown className="w-4 h-4" />
                <span>{t("results.downloadPdf")}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <p className="text-xs text-gray-500 uppercase font-semibold">{t("results.predictedYield")}</p>
              <p className="text-3xl font-extrabold text-[#14532D] mt-1">
                {result.predicted_yield_kg_ha.toLocaleString()} <span className="text-sm font-normal">kg/ha</span>
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <p className="text-xs text-gray-500 uppercase font-semibold">{t("results.totalProduction")}</p>
              <p className="text-3xl font-extrabold text-[#14532D] mt-1">
                {result.total_production_kg.toLocaleString()} <span className="text-sm font-normal">kg</span>
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <p className="text-xs text-gray-500 uppercase font-semibold">{t("results.npkRec")}</p>
              <p className="text-lg font-bold text-[#14532D] mt-2">
                N: {result.npk_recommendation.n_kg_ha} | P₂O₅: {result.npk_recommendation.p2o5_kg_ha} | K₂O: {result.npk_recommendation.k2o_kg_ha} kg/ha
              </p>
            </div>
          </div>

          {/* Bag Calculator */}
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
            <h3 className="font-bold text-[#14532D] mb-3">{t("results.bagCalc")}</h3>
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F8FAF5] text-gray-700">
                <tr>
                  <th className="p-2.5">{i18n.language === "te" ? "ఎరువు" : i18n.language === "hi" ? "उर्वरक" : "Fertilizer"}</th>
                  <th className="p-2.5">{i18n.language === "te" ? "అవసరం (kg)" : i18n.language === "hi" ? "आवश्यक (kg)" : "Required (kg)"}</th>
                  <th className="p-2.5">{i18n.language === "te" ? "బస్తా పరిమాణం" : i18n.language === "hi" ? "बैग आकार" : "Bag Size"}</th>
                  <th className="p-2.5">{i18n.language === "te" ? "బస్తాలు (ఖచ్చితమైన / సిఫార్సు)" : i18n.language === "hi" ? "बैग (सटीक / अनुशंसित)" : "Bags (Exact / Rec.)"}</th>
                  <th className="p-2.5">{i18n.language === "te" ? "అంచనా ఖర్చు (₹)" : i18n.language === "hi" ? "अनुमानित लागत (₹)" : "Est. Cost (₹)"}</th>
                </tr>
              </thead>
              <tbody>
                {result.fertilizer_plan.fertilizers.map((f) => (
                  <tr key={f.fertilizer} className="border-t border-gray-100">
                    <td className="p-2.5 font-semibold">{f.fertilizer}</td>
                    <td className="p-2.5">{f.required_kg} kg</td>
                    <td className="p-2.5">{f.bag_size_kg} kg</td>
                    <td className="p-2.5">{f.bags_exact} / <b>{f.bags_recommended} bags</b></td>
                    <td className="p-2.5">₹{f.estimated_cost_inr.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Agronomy Validation & SHAP */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <h3 className="font-bold text-[#14532D] mb-3">{t("results.agronomyCheck")}</h3>
              <div className="space-y-2">
                {result.agronomy_validation.map((v) => (
                  <div key={v.nutrient} className="p-3 rounded-lg bg-[#F8FAF5] border border-gray-200 text-sm flex items-start gap-2">
                    {v.within_safe_range ? (
                      <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold">
                        {v.nutrient}: {v.recommended_dose} {v.unit} ({i18n.language === "te" ? "సరైన పరిధి" : i18n.language === "hi" ? "उपयुक्त सीमा" : "Optimal"}: {v.optimal_range})
                      </p>
                      {v.warning && <p className="text-xs text-amber-700 mt-0.5">{v.warning}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <h3 className="font-bold text-[#14532D] mb-1">{t("results.shapTitle")}</h3>
              <p className="text-xs text-gray-600 mb-3">
                {i18n.language === "te"
                  ? `మీ అంచనా దిగుబడిని ప్రధానంగా ప్రభావితం చేసే అంశాలు: ${result.shap_explanation.contributions.slice(0, 4).map((c) => c.label).join(", ")}.`
                  : i18n.language === "hi"
                  ? `आपकी अनुमानित उपज मुख्य रूप से इन कारकों से प्रभावित है: ${result.shap_explanation.contributions.slice(0, 4).map((c) => c.label).join(", ")}.`
                  : result.shap_explanation.summary}
              </p>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.shap_explanation.contributions.slice(0, 6)} layout="vertical">
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="label" width={110} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="shap_value">
                      {result.shap_explanation.contributions.slice(0, 6).map((entry, idx) => (
                        <Cell key={idx} fill={entry.shap_value >= 0 ? "#22C55E" : "#EF4444"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
