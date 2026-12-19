import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../services/api";

export default function AdminPage() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);

  const load = () => {
    api.get("/admin/stats").then((r) => setStats(r.data)).catch(() => {});
    api.get("/admin/users").then((r) => setUsers(r.data)).catch(() => {});
    api.get("/admin/audit-logs?limit=30").then((r) => setLogs(r.data)).catch(() => {});
  };

  useEffect(() => { load(); }, []);

  const changeRole = async (id, role) => {
    await api.put(`/admin/users/${id}/role`, { role });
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
                    onChange={(e) => changeRole(u.id, e.target.value)}
                    className="px-2 py-1 border border-gray-300 rounded text-xs"
                  >
                    <option value="farmer">farmer</option>
                    <option value="agri_officer">agri_officer</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white p-5 rounded-xl border border-gray-200 overflow-x-auto">
        <h2 className="font-bold text-[#14532D] mb-3">Security Audit Logs</h2>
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
