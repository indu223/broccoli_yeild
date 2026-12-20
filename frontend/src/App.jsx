import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./layouts/Layout";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import PredictPage from "./pages/PredictPage";
import WeatherPage from "./pages/WeatherPage";
import WhatIfPage from "./pages/WhatIfPage";
import ExplainabilityPage from "./pages/ExplainabilityPage";
import FieldsPage from "./pages/FieldsPage";
import HistoryPage from "./pages/HistoryPage";
import OfficerPage from "./pages/OfficerPage";
import AdminPage from "./pages/AdminPage";
import CalendarPage from "./pages/CalendarPage";
import Growth3DPage from "./pages/Growth3DPage";
import CameraAssistantPage from "./pages/CameraAssistantPage";
import WaterQualityPage from "./pages/WaterQualityPage";
import {
  FertilizerPage,
  SoilAnalysisPage,
  CostBenefitPage,
  ReportsPage,
  ProfilePage,
  SettingsPage,
  HelpPage,
} from "./pages/SecondaryPages";

function Protected({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/predict" element={<Protected><PredictPage /></Protected>} />
          <Route path="/fertilizer" element={<Protected><FertilizerPage /></Protected>} />
          <Route path="/weather" element={<Protected><WeatherPage /></Protected>} />
          <Route path="/what-if" element={<Protected><WhatIfPage /></Protected>} />
          <Route path="/soil" element={<Protected><SoilAnalysisPage /></Protected>} />
          <Route path="/explainability" element={<Protected><ExplainabilityPage /></Protected>} />
          <Route path="/history" element={<Protected><HistoryPage /></Protected>} />
          <Route path="/fields" element={<Protected><FieldsPage /></Protected>} />
          <Route path="/cost-benefit" element={<Protected><CostBenefitPage /></Protected>} />
          <Route path="/reports" element={<Protected><ReportsPage /></Protected>} />
          <Route path="/officer" element={<Protected><OfficerPage /></Protected>} />
          <Route path="/admin" element={<Protected><AdminPage /></Protected>} />
          <Route path="/calendar" element={<Protected><CalendarPage /></Protected>} />
          <Route path="/growth-3d" element={<Protected><Growth3DPage /></Protected>} />
          <Route path="/camera" element={<Protected><CameraAssistantPage /></Protected>} />
          <Route path="/water-quality" element={<Protected><WaterQualityPage /></Protected>} />
          <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
          <Route path="/settings" element={<Protected><SettingsPage /></Protected>} />
          <Route path="/help" element={<Protected><HelpPage /></Protected>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
