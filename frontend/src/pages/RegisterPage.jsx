import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sprout, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { t } = useTranslation();
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);
  const [form, setForm] = useState({
    role: "farmer",
    full_name: "",
    email: "",
    mobile: "",
    password: "",
    confirm_password: "",
    village: "",
    district: "Guntur",
    state: "Andhra Pradesh",
    farm_location: "",
    land_area: "2.0",
    officer_id: "",
    department: "Horticulture / Agriculture",
    assigned_district: "Guntur",
    admin_invite_code: "",
    language_pref: "en",
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }
    try {
      const payload = {
        ...form,
        land_area: form.role === "farmer" && form.land_area ? Number(form.land_area) : null,
      };
      const u = await register(payload);
      if (u.role === "agri_officer") navigate("/officer");
      else if (u.role === "admin") navigate("/admin");
      else navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed.");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ECFDF5] via-[#F4F7F2] to-[#FEFCE8] flex items-center justify-center p-4">
      <div className="bg-white/95 backdrop-blur-md w-full max-w-lg rounded-3xl shadow-xl border border-emerald-900/10 p-6 md:p-8">
        <div className="flex items-center gap-2 text-[#14532D] font-extrabold text-2xl mb-1">
          <Sprout className="w-7 h-7 text-[#22C55E]" />
          <span>{t("appName")}</span>
        </div>
        <p className="text-sm text-gray-600 mb-4">{t("nav.register")}</p>

        {/* Role Selection */}
        <div className="grid grid-cols-3 gap-1.5 bg-[#F4F7F2] p-1 rounded-xl mb-5">
          {[
            { id: "farmer", label: "Farmer" },
            { id: "agri_officer", label: "Agri Officer" },
            { id: "admin", label: "Admin" },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => { setForm({ ...form, role: r.id }); setError(""); }}
              className={`py-2 rounded-lg text-xs font-bold transition-all ${
                form.role === r.id ? "bg-[#14532D] text-white shadow-sm" : "text-gray-600 hover:bg-white"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Mobile Number</label>
              <input
                type="tel"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="9876543210"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Password (min 6 chars)</label>
              <div className="relative">
                <input
                  type={showPwd ? "text" : "password"}
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-2.5 top-2.5 text-gray-400"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Confirm Password</label>
              <input
                type={showPwd ? "text" : "password"}
                required
                minLength={6}
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          </div>

          {form.role === "farmer" && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Village</label>
                <input
                  type="text"
                  value={form.village}
                  onChange={(e) => setForm({ ...form, village: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Land Area (ha)</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.land_area}
                  onChange={(e) => setForm({ ...form, land_area: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">District</label>
                <input
                  type="text"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">State</label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>
          )}

          {form.role === "agri_officer" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Officer ID *</label>
                <input
                  type="text"
                  required
                  value={form.officer_id}
                  onChange={(e) => setForm({ ...form, officer_id: e.target.value })}
                  placeholder="AGRI-104"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Department</label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Assigned District</label>
                <input
                  type="text"
                  value={form.assigned_district}
                  onChange={(e) => setForm({ ...form, assigned_district: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#14532D] text-white font-semibold rounded-lg hover:bg-green-900 disabled:opacity-60 mt-2"
          >
            {loading ? "Creating account..." : t("nav.register")}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link to="/login" className="text-[#14532D] font-semibold hover:underline">
            {t("nav.login")}
          </Link>
        </p>
      </div>
    </div>
  );
}
