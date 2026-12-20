import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../services/api";

export default function AdminPage() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [roleFilter, setRoleFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const load = () => {
    api.get("/admin/stats").then((r) => setStats(r.data)).catch(() => {});
    api.get("/admin/users").then((r) => setUsers(r.data)).catch(() => {});
    const params = new URLSearchParams({ limit: "100" });
    if (roleFilter) params.set("role", roleFilter);
    if (actionFilter) params.set("action", actionFilter);
    if (statusFilter) params.set("status", statusFilter);
    api.get(`/admin/audit-logs?${params.toString()}`).then((r) => setLogs(r.data)).catch(() => {});
  };

  useEffect(() => { load(); }, [roleFilter, actionFilter, statusFilter]);

  const changeRole = async (id, role, isActive) => {
    await api.put(`/admin/users/${id}/role`, { role, is_active: isActive });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#14532D]">{t("nav.admin")}</h1>

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(stats).map(([k, v]) => (
            <div key={k} className="bg-white p-4 rounded-xl border border-gray-200">
              <p className="text-xs text-gray-500 uppercase">{k.replace(/_/g, " ")}</p>
              <p className="text-2xl font-bold text-[#14532D] mt-1">{v}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white p-5 rounded-xl border border-gray-200 overflow-x-auto">
        <h2 className="font-bold text-[#14532D] mb-3">User &amp; Role Management</h2>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F8FAF5]">
            <tr>
              <th className="p-2.5">Name</th>
              <th className="p-2.5">Email</th>
              <th className="p-2.5">Role</th>
              <th className="p-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-gray-100">
                <td className="p-2.5 font-medium">{u.full_name}</td>
                <td className="p-2.5 text-gray-600">{u.email}</td>
                <td className="p-2.5">
                  <select
                    value={u.role}
                    onChange={(e) => changeRole(u.id, e.target.value, u.is_active)}
                    className="px-2 py-1 border border-gray-300 rounded text-xs"
                  >
                    <option value="farmer">farmer</option>
                    <option value="agri_officer">agri_officer</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td className="p-2.5">
                  <button
                    onClick={() => changeRole(u.id, u.role, !u.is_active)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                      u.is_active
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                        : "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                    }`}
                  >
                    {u.is_active ? "Active" : "Inactive"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white p-5 rounded-xl border border-gray-200 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-bold text-[#14532D]">Security Audit Logs</h2>
          <div className="flex gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-2.5 py-1 border border-gray-300 rounded-lg text-xs"
            >
              <option value="">All Roles</option>
              <option value="farmer">farmer</option>
              <option value="agri_officer">agri_officer</option>
              <option value="admin">admin</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1 border border-gray-300 rounded-lg text-xs"
            >
              <option value="">All Status</option>
              <option value="SUCCESS">SUCCESS</option>
              <option value="FAILED">FAILED</option>
              <option value="DENIED">DENIED</option>
            </select>
            <input
              type="text"
              placeholder="Filter action (e.g. LOGIN)"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="px-2.5 py-1 border border-gray-300 rounded-lg text-xs"
            />
          </div>
        </div>
        <table className="w-full text-xs text-left">
          <thead className="bg-[#F8FAF5]">
            <tr>
              <th className="p-2">Timestamp</th>
              <th className="p-2">User ID</th>
              <th className="p-2">Role</th>
              <th className="p-2">Action</th>
              <th className="p-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-t border-gray-100">
                <td className="p-2">{l.timestamp}</td>
                <td className="p-2">{l.user_id ?? "—"}</td>
                <td className="p-2">{l.user_role ?? "—"}</td>
                <td className="p-2 font-semibold">{l.action}</td>
                <td className="p-2">{l.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
