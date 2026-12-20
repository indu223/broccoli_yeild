import React, { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("broccoli_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  const login = async (email, password, selectedRole = null) => {
    setLoading(true);
    try {
      const payload = { email, password };
      if (selectedRole) payload.selected_role = selectedRole;
      const res = await api.post("/auth/login", payload);
      localStorage.setItem("broccoli_token", res.data.access_token);
      localStorage.setItem("broccoli_user", JSON.stringify(res.data.user));
      setUser(res.data.user);
      return res.data.user;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      const res = await api.post("/auth/register", payload);
      localStorage.setItem("broccoli_token", res.data.access_token);
      localStorage.setItem("broccoli_user", JSON.stringify(res.data.user));
      setUser(res.data.user);
      return res.data.user;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    const token = localStorage.getItem("broccoli_token");
    if (token) {
      api.post("/auth/logout").catch(() => {});
    }
    localStorage.removeItem("broccoli_token");
    localStorage.removeItem("broccoli_user");
    setUser(null);
  };

  const refreshMe = async () => {
    const token = localStorage.getItem("broccoli_token");
    if (!token) return;
    try {
      const res = await api.get("/auth/me");
      localStorage.setItem("broccoli_user", JSON.stringify(res.data));
      setUser(res.data);
    } catch {
      logout();
    }
  };

  useEffect(() => {
    refreshMe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
