import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Camera, RefreshCw, Upload, RotateCcw, Sparkles, Volume2, VolumeX,
  Bookmark, AlertTriangle, CheckCircle2, Trash2
} from "lucide-react";
import api from "../services/api";

export default function CameraAssistantPage() {
  const { t, i18n } = useTranslation();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState("environment");
  const [cameraError, setCameraError] = useState("");

  const [previewUrl, setPreviewUrl] = useState("");
  const [imageBlob, setImageBlob] = useState(null);
  const [captureType, setCaptureType] = useState("whole_plant");
  const [fields, setFields] = useState([]);
  const [selectedFieldId, setSelectedFieldId] = useState("");

  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [savedMsg, setSavedMsg] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [diary, setDiary] = useState([]);

  const loadDiaryAndFields = () => {
    api.get("/fields").then((r) => setFields(r.data)).catch(() => {});
    api.get("/camera/diary").then((r) => {
      setDiary(r.data);
      localStorage.setItem("broccoli_diary_cache", JSON.stringify(r.data.slice(0, 6)));
    }).catch(() => {
      const cached = localStorage.getItem("broccoli_diary_cache");
      if (cached) setDiary(JSON.parse(cached));
    });
  };

  useEffect(() => {
    loadDiaryAndFields();
    return () => {
      if (stream) stream.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((tr) => tr.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  const startCamera = async (mode = facingMode) => {
    setCameraError("");
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera API not supported in this browser. Use Upload from Gallery below.");
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode } },
        audio: false,
      });
      setStream(s);
      setCameraActive(true);
      setPreviewUrl("");
      setResult(null);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = s;
      }, 50);
    } catch (err) {
      setCameraError("Camera permission denied or unavailable. Use Upload from Gallery.");
    }
  };

  const switchCamera = () => {
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    startCamera(next);
  };

  const compressImageToBlob = (imgElementOrVideo, maxDim = 960) =>
    new Promise((resolve) => {
      const canvas = canvasRef.current;
      const w = imgElementOrVideo.videoWidth || imgElementOrVideo.width;
      const h = imgElementOrVideo.videoHeight || imgElementOrVideo.height;
      const scale = Math.min(1, maxDim / Math.max(w, h));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(imgElementOrVideo, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      canvas.toBlob((blob) => resolve({ blob, dataUrl }), "image/jpeg", 0.82);
    });

  const capturePhoto = async () => {
    if (!videoRef.current) return;
    const { blob, dataUrl } = await compressImageToBlob(videoRef.current);
    setImageBlob(blob);
    setPreviewUrl(dataUrl);
    setResult(null);
    setSavedMsg("");
    stopCamera();
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = async () => {
        const { blob, dataUrl } = await compressImageToBlob(img);
        setImageBlob(blob);
        setPreviewUrl(dataUrl);
        setResult(null);
        setSavedMsg("");
        stopCamera();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const analyzePhoto = async () => {
    if (!imageBlob) return;
    setAnalyzing(true);
    setCameraError("");
    setSavedMsg("");
    try {
      const fd = new FormData();
      fd.append("file", imageBlob, "plant.jpg");
      fd.append("capture_type", captureType);
      const res = await api.post("/camera/analyze", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(res.data);
    } catch (err) {
      setCameraError(err.response?.data?.detail || "Image analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const saveToDiary = async () => {
    if (!result || !previewUrl) return;
    try {
      await api.post("/camera/diary", {
        field_id: selectedFieldId ? Number(selectedFieldId) : null,
        capture_type: captureType,
        image_data_url: previewUrl,
        condition_label: result.condition,
        growth_stage: result.growth_stage,
        confidence: result.confidence,
        analysis_json: JSON.stringify(result),
      });
      setSavedMsg(t("cameraPage.savedDiary"));
      loadDiaryAndFields();
    } catch {
      setCameraError("Could not save to diary.");
    }
  };

  const deleteDiary = async (id) => {
    await api.delete(`/camera/diary/${id}`);
    loadDiaryAndFields();
  };

  const toggleSpeak = () => {
    if (!("speechSynthesis" in window) || !result) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const langMap = { en: "en-IN", te: "te-IN", hi: "hi-IN" };
    const text = `${result.condition}. ${result.growth_stage}. ${result.recommendations.join(" ")}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langMap[i18n.language] || "en-IN";
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14532D]">{t("cameraPage.title")}</h1>
        <p className="text-sm text-gray-600">{t("cameraPage.subtitle")}</p>
      </div>

      {cameraError && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          {cameraError}
        </div>
      )}

      {/* Controls */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t("cameraPage.captureType")}</label>
            <select
              value={captureType}
              onChange={(e) => setCaptureType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="whole_plant">{t("cameraPage.typeWhole")}</option>
              <option value="leaf">{t("cameraPage.typeLeaf")}</option>
              <option value="head">{t("cameraPage.typeHead")}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">{t("cameraPage.selectField")}</label>
            <select
              value={selectedFieldId}
              onChange={(e) => setSelectedFieldId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="">—</option>
              {fields.map((f) => (
                <option key={f.id} value={f.id}>{f.name} ({f.district})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => startCamera()}
            className="px-4 py-2.5 bg-[#14532D] text-white font-semibold rounded-xl inline-flex items-center gap-2 text-sm hover:bg-green-900"
          >
            <Camera className="w-4 h-4 text-[#22C55E]" /> {t("cameraPage.openCamera")}
          </button>
          {cameraActive && (
            <>
              <button
                type="button"
                onClick={switchCamera}
                className="px-4 py-2.5 bg-white border border-gray-300 text-[#14532D] font-semibold rounded-xl inline-flex items-center gap-2 text-sm"
              >
                <RefreshCw className="w-4 h-4" /> {t("cameraPage.switchCamera")}
              </button>
              <button
                type="button"
                onClick={capturePhoto}
                className="px-5 py-2.5 bg-[#22C55E] text-[#14532D] font-bold rounded-xl inline-flex items-center gap-2 text-sm"
              >
                <Camera className="w-4 h-4" /> {t("cameraPage.capturePhoto")}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2.5 bg-green-50 border border-green-200 text-[#14532D] font-semibold rounded-xl inline-flex items-center gap-2 text-sm hover:bg-green-100"
          >
            <Upload className="w-4 h-4" /> {t("cameraPage.uploadGallery")}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {/* Live Video */}
        {cameraActive && (
          <div className="rounded-xl overflow-hidden bg-black max-w-xl">
            <video ref={videoRef} autoPlay playsInline className="w-full h-auto" />
          </div>
        )}

        {/* Preview + Bounding Boxes */}
        {previewUrl && (
          <div className="space-y-3">
            <div className="relative inline-block max-w-xl w-full rounded-xl overflow-hidden border border-gray-200">
              <img src={previewUrl} alt="Captured broccoli plant" className="w-full h-auto block" />
              {result?.detections?.map((det, idx) => (
                <div
                  key={idx}
                  style={{
                    left: `${det.bbox_norm.x * 100}%`,
                    top: `${det.bbox_norm.y * 100}%`,
                    width: `${det.bbox_norm.w * 100}%`,
                    height: `${det.bbox_norm.h * 100}%`,
                  }}
                  className="absolute border-2 border-amber-400 bg-amber-400/15 pointer-events-none"
                >
                  <span className="bg-amber-500 text-black text-[10px] font-bold px-1 rounded-br">
                    {det.label} ({Math.round(det.confidence * 100)}%)
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={analyzePhoto}
                disabled={analyzing}
                className="px-5 py-2.5 bg-[#14532D] text-white font-semibold rounded-xl inline-flex items-center gap-2 text-sm disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4 text-[#22C55E]" />
                {analyzing ? t("cameraPage.analyzing") : t("cameraPage.analyzeBtn")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewUrl("");
                  setImageBlob(null);
                  setResult(null);
                }}
                className="px-4 py-2.5 bg-white border border-gray-300 text-gray-700 font-semibold rounded-xl inline-flex items-center gap-2 text-sm"
              >
                <RotateCcw className="w-4 h-4" /> {t("cameraPage.retake")}
              </button>
            </div>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Results Dashboard */}
      {result && (
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleSpeak}
                className="px-4 py-2 bg-green-50 text-[#14532D] border border-green-200 rounded-lg text-sm font-semibold inline-flex items-center gap-2"
              >
                {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {speaking ? t("cameraPage.stop") : t("cameraPage.listen")}
              </button>
              <button
                type="button"
                onClick={saveToDiary}
                className="px-4 py-2 bg-[#14532D] text-white rounded-lg text-sm font-semibold inline-flex items-center gap-2"
              >
                <Bookmark className="w-4 h-4" /> {t("cameraPage.saveDiary")}
              </button>
            </div>
            {savedMsg && <span className="text-sm font-semibold text-[#22C55E]">{savedMsg}</span>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#F8FAF5] border border-gray-200">
              <p className="text-xs text-gray-500 uppercase font-semibold">{t("cameraPage.condition")}</p>
              <p className="text-lg font-bold text-[#14532D] mt-1">{result.condition}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAF5] border border-gray-200">
              <p className="text-xs text-gray-500 uppercase font-semibold">{t("cameraPage.growthStage")}</p>
              <p className="text-lg font-bold text-[#14532D] mt-1">{result.growth_stage}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAF5] border border-gray-200">
              <p className="text-xs text-gray-500 uppercase font-semibold">{t("cameraPage.confidence")}</p>
              <p className="text-lg font-bold text-[#14532D] mt-1">{Math.round(result.confidence * 100)}%</p>
            </div>
          </div>

          {result.quality.warnings.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> {t("cameraPage.qualityWarnings")}
              </p>
              {result.quality.warnings.map((w, i) => <p key={i} className="text-xs">• {w}</p>)}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl border border-gray-200">
              <h3 className="font-bold text-[#14532D] mb-2">{t("cameraPage.symptoms")}</h3>
              <ul className="space-y-1 text-gray-700">
                {result.symptoms.map((s, i) => <li key={i}>• {s}</li>)}
              </ul>
            </div>
            <div className="p-4 rounded-xl border border-gray-200">
              <h3 className="font-bold text-[#14532D] mb-2">{t("cameraPage.recommendations")}</h3>
              <ul className="space-y-1 text-gray-700">
                {result.recommendations.map((r, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {result.harvest_assessment && (
            <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-sm">
              <p className="font-bold text-[#14532D]">{t("cameraPage.harvestTitle")}: {result.harvest_assessment.status}</p>
              {result.harvest_assessment.indicators.map((ind, i) => <p key={i} className="text-xs text-gray-700 mt-1">• {ind}</p>)}
            </div>
          )}

          <p className="text-xs text-gray-500">{result.model_disclosure}</p>
        </div>
      )}

      {/* Before & After Photo Diary */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <h2 className="font-bold text-[#14532D] text-lg">{t("cameraPage.diaryTitle")}</h2>
        {diary.length === 0 ? (
          <p className="text-sm text-gray-600">{t("cameraPage.noDiary")}</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {diary.map((entry) => (
              <div key={entry.id} className="border border-gray-200 rounded-xl overflow-hidden bg-[#F8FAF5]">
                <img src={entry.image_data_url} alt={entry.condition_label} className="w-full h-44 object-cover" />
                <div className="p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#14532D]">{entry.condition_label}</span>
                    <button onClick={() => deleteDiary(entry.id)} className="text-red-500 hover:text-red-700" aria-label="Delete photo">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-gray-600">{entry.growth_stage}</p>
                  <p className="text-gray-500">{entry.created_at ? new Date(entry.created_at).toLocaleDateString() : ""}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
