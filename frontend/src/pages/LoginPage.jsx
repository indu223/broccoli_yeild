import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sprout, Lock, Mail, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const ROLE_TABS = [
  { id: "farmer", label: "Farmer Login", redirect: "/dashboard" },
  { id: "agri_officer", label: "Agri Officer Login", redirect: "/officer" },
  { id: "admin", label: "Admin Login", redirect: "/admin" },
];

export default function LoginPage() {
  const { t } = useTranslation();
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState("farmer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");

  const redirectForRole = (role) => {
    if (role === "agri_officer") return "/officer";
    if (role === "admin") return "/admin";
    return "/dashboard";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const u = await login(email, password, selectedRole);
      navigate(redirectForRole(u.role));
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed. Please check credentials.");
    }
  };

  const quickDemoLogin = async (demoEmail, role) => {
    setError("");
    setSelectedRole(role);
    try {
      const u = await login(demoEmail, "Demo@123", role);
      navigate(redirectForRole(u.role));
    } catch (err) {
      setError(err.response?.data?.detail || "Demo login failed.");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ECFDF5] via-[#F4F7F2] to-[#FEFCE8] flex items-center justify-center p-4">
      <div className="bg-white/95 backdrop-blur-md w-full max-w-md rounded-3xl shadow-xl border border-emerald-900/10 p-7 md:p-9">
        <div className="flex items-center gap-2.5 text-[#14532D] font-extrabold text-2xl mb-1">
          <span className="p-2 rounded-xl bg-emerald-100">
            <Sprout className="w-6 h-6 text-[#16A34A]" />
          </span>
          <span>{t("appName")}</span>
        </div>
        <p className="text-sm text-gray-600 mb-4">{t("nav.login")}</p>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-3 gap-1.5 bg-[#F4F7F2] p-1 rounded-xl mb-5">
          {ROLE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setSelectedRole(tab.id); setError(""); }}
              className={`py-2 px-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedRole === tab.id
                  ? "bg-[#14532D] text-white shadow-sm"
                  : "text-gray-600 hover:bg-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#22C55E] outline-none"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type={showPwd ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#22C55E] outline-none"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-700"
                aria-label="Toggle password visibility"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#14532D] text-white font-semibold rounded-lg hover:bg-green-900 disabled:opacity-60"
          >
            {loading ? "Signing in..." : ROLE_TABS.find((r) => r.id === selectedRole)?.label}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-gray-200">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Hackathon Demo Mode (1-Click)</p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => quickDemoLogin("farmer@demo.com", "farmer")}
              className="px-2 py-2 text-xs font-semibold bg-green-50 text-[#14532D] border border-green-200 rounded-lg hover:bg-green-100"
            >
              Farmer
            </button>
            <button
              type="button"
              onClick={() => quickDemoLogin("officer@demo.com", "agri_officer")}
              className="px-2 py-2 text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 rounded-lg hover:bg-amber-100"
            >
              Agri Officer
            </button>
            <button
              type="button"
              onClick={() => quickDemoLogin("admin@demo.com", "admin")}
              className="px-2 py-2 text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 rounded-lg hover:bg-slate-200"
            >
              Admin
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-gray-600">
          New user?{" "}
          <Link to="/register" className="text-[#14532D] font-semibold hover:underline">
            {t("nav.register")}
          </Link>
        </p>
      </div>
    </div>
  );
}
