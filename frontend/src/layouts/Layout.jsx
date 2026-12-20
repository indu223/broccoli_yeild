import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Sprout, LayoutDashboard, Calculator, CloudSun, Sliders, FlaskConical,
  Brain, History, MapPin, IndianRupee, FileText, UserCheck, Shield,
  User, Settings, HelpCircle, LogOut, Menu, X, Globe, CheckSquare, CalendarDays, Box, Camera, Droplets
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import OnboardingModal from "../components/OnboardingModal";

export default function Layout({ children }) {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(() => !localStorage.getItem("broccoli_onboarded"));

  const closeOnboarding = () => {
    localStorage.setItem("broccoli_onboarded", "true");
    setShowOnboarding(false);
  };

  const changeLang = (lang) => {
    i18n.changeLanguage(lang);
    localStorage.setItem("broccoli_lang", lang);
  };

  const navItems = [
    { path: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/camera", label: t("nav.camera"), icon: Camera, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/calendar", label: t("nav.calendar"), icon: CalendarDays, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/growth-3d", label: t("nav.growth3d"), icon: Box, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/predict", label: t("nav.predict"), icon: Sprout, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/fertilizer", label: t("nav.fertilizer"), icon: Calculator, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/weather", label: t("nav.weather"), icon: CloudSun, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/water-quality", label: "Water Quality Analyzer", icon: Droplets, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/what-if", label: t("nav.whatIf"), icon: Sliders, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/soil", label: t("nav.soil"), icon: FlaskConical, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/explainability", label: t("nav.explainability"), icon: Brain, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/history", label: t("nav.history"), icon: History, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/fields", label: t("nav.fields"), icon: MapPin, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/cost-benefit", label: t("nav.costBenefit"), icon: IndianRupee, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/reports", label: t("nav.reports"), icon: FileText, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/officer", label: t("nav.officer"), icon: UserCheck, roles: ["agri_officer", "admin"] },
    { path: "/admin", label: t("nav.admin"), icon: Shield, roles: ["admin"] },
    { path: "/profile", label: t("nav.profile"), icon: User, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/settings", label: t("nav.settings"), icon: Settings, roles: ["farmer", "agri_officer", "admin"] },
    { path: "/help", label: t("nav.help"), icon: HelpCircle, roles: ["farmer", "agri_officer", "admin"] },
  ].filter((item) => !user || item.roles.includes(user.role));

  return (
    <div className="min-h-screen flex bg-[#F4F7F2] text-[#111827]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#14532D] focus:text-white focus:rounded-lg"
      >
        Skip to main content
      </a>
      <OnboardingModal isOpen={showOnboarding} onClose={closeOnboarding} />
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-gradient-to-b from-[#0D3B1E] via-[#14532D] to-[#114425] text-white flex flex-col shadow-xl transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 flex items-center justify-between border-b border-white/10">
          <Link to="/dashboard" className="flex items-center gap-2.5 font-extrabold text-lg tracking-tight">
            <span className="p-1.5 rounded-xl bg-white/10 border border-white/15">
              <Sprout className="w-5 h-5 text-[#4ADE80]" />
            </span>
            <span>{t("appName")}</span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-white/10"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  active
                    ? "bg-gradient-to-r from-[#22C55E] to-[#4ADE80] text-[#0D3B1E] font-bold shadow-md shadow-emerald-950/30"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              setShowOnboarding(true);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-emerald-200 hover:bg-white/10 transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Take a Tour</span>
          </button>
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-white/85 hover:bg-red-500/20 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{t("nav.logout")}</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white/85 backdrop-blur-md border-b border-emerald-900/10 px-4 md:px-6 py-3 flex items-center justify-between gap-2 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-gray-200 hover:bg-gray-50"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5 text-[#14532D]" />
            </button>
            <span className="text-sm font-semibold text-gray-600 hidden sm:inline">
              {t("tagline")}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Language Switcher */}
            <div className="flex items-center gap-1 bg-[#F4F7F2] border border-emerald-900/10 rounded-xl p-1">
              <Globe className="w-4 h-4 text-[#14532D] ml-1.5 hidden sm:inline" />
              {[
                { code: "en", label: "EN" },
                { code: "te", label: "తెలుగు" },
                { code: "hi", label: "हिन्दी" },
              ].map((l) => (
                <button
                  key={l.code}
                  onClick={() => changeLang(l.code)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    i18n.language === l.code
                      ? "bg-[#14532D] text-white shadow-sm"
                      : "text-gray-600 hover:bg-white"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            {user && (
              <div className="flex items-center gap-2 text-xs sm:text-sm bg-[#F4F7F2] px-3 py-1.5 rounded-xl border border-emerald-900/10">
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[#14532D] text-[11px] font-bold uppercase">
                  {user.role.replace("_", " ")}
                </span>
                <span className="font-semibold text-gray-800 hidden md:inline">{user.full_name}</span>
              </div>
            )}
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 md:p-7 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
