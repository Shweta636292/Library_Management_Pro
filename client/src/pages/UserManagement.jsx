import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { Users, Search, RefreshCw, AlertCircle } from "lucide-react";
import "./UserManagement.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_URL}/api/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(Array.isArray(res.data) ? res.data : res.data?.users || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load registered members.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchText =
        !q ||
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q);
      const matchRole = roleFilter === "all" || u.role === roleFilter;
      return matchText && matchRole;
    });
  }, [users, search, roleFilter]);

  const librarianCount = users.filter((u) => u.role === "librarian").length;
  const memberCount = users.filter((u) => u.role !== "librarian").length;

  return (
    <div className="page-container">
      <header className="page-header">
        <div className="page-header-copy">
          <span className="eyebrow">Administration</span>
          <h1>Member Directory</h1>
          <p>Review registered readers, roles, and account creation dates.</p>
        </div>
        <div className="page-header-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={fetchUsers}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </header>

      <div className="users-ledger">
        <div className="users-ledger-cell">
          <span>Total Accounts</span>
          <strong>{users.length}</strong>
        </div>
        <div className="users-ledger-cell">
          <span>Members</span>
          <strong>{memberCount}</strong>
        </div>
        <div className="users-ledger-cell">
          <span>Librarians</span>
          <strong>{librarianCount}</strong>
        </div>
      </div>

      <div className="users-toolbar">
        <div className="users-search">
          <Search size={15} strokeWidth={1.6} />
          <input
            type="text"
            placeholder="Search by member name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="select users-select"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filter by role"
        >
          <option value="all">All roles</option>
          <option value="user">Members</option>
          <option value="librarian">Librarians</option>
        </select>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="loading-state">
          <span className="spinner" />
          <span>Loading members…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Users size={22} /></div>
          <h3>No matching members</h3>
          <p>Adjust your search query or role filter to view other accounts.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="editorial-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const initials = (u.name || "U")
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <tr key={u._id || u.id}>
                    <td>
                      <div className="user-row-cell">
                        <span className="user-row-avatar">{initials}</span>
                        <strong>{u.name || "Unnamed"}</strong>
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span
                        className={`status-tag ${
                          u.role === "librarian" ? "status-ready" : "status-info"
                        }`}
                      >
                        {u.role === "librarian" ? "Librarian" : "Member"}
                      </span>
                    </td>
                    <td>
                      {u.createdAt
                        ? new Date(u.createdAt).toLocaleDateString("en-IN")
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
