import { useEffect, useState } from "react";
import { getAdminOverview, getAdminUsers, getAdminUserFinancialSummary, toggleUserStatus } from "../api/admin";

export function AdminDashboardPage() {
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUserSummary, setSelectedUserSummary] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [modalLoading, setModalLoading] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const [ovData, usersData] = await Promise.all([
        getAdminOverview(),
        getAdminUsers()
      ]);
      setOverview(ovData);
      setUsers(usersData);
      setError("");
    } catch (err: any) {
      setError("Forbidden or error fetching administration data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleStatus = async (user: any) => {
    if (confirm(`Are you sure you want to ${user.is_active ? "deactivate" : "activate"} ${user.email}?`)) {
      try {
        await toggleUserStatus(user.id, !user.is_active);
        // Refresh users list
        const updatedUsers = await getAdminUsers();
        setUsers(updatedUsers);
      } catch (err) {
        setError("Failed to update user status.");
      }
    }
  };

  const handleViewSummary = async (userId: number) => {
    try {
      setModalLoading(true);
      setIsModalOpen(true);
      const summary = await getAdminUserFinancialSummary(userId);
      setSelectedUserSummary(summary);
    } catch (err) {
      setError("Failed to load user financial summary.");
      setIsModalOpen(false);
    } finally {
      setModalLoading(false);
    }
  };

  if (loading) {
    return <div className="empty-state"><p>Accessing platform logs and users database...</p></div>;
  }

  return (
    <div>
      <div className="header-row">
        <div>
          <h1>Operations Dashboard</h1>
          <p className="subheader">Platform operations overview, system activity audit logs, and directory</p>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {/* Platform Statistics cards */}
      {overview && (
        <div className="summary-grid">
          <div className="summary-card neutral">
            <div className="summary-card-content">
              <span className="summary-card-label">Platform Directory</span>
              <strong className="summary-card-amount">{overview.total_users} Users</strong>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "4px" }}>
                {overview.active_users_7d} active (7d) · {overview.active_users_30d} active (30d)
              </span>
            </div>
            <div className="summary-card-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
          </div>

          <div className="summary-card positive">
            <div className="summary-card-content">
              <span className="summary-card-label">Platform Flow (Income)</span>
              <strong className="summary-card-amount">₹{Number(overview.total_income).toLocaleString("en-IN", { maximumFractionDigits: 0 })}</strong>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "4px" }}>
                Total system volume across {overview.total_transactions} txs
              </span>
            </div>
            <div className="summary-card-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="1" x2="12" y2="23"></line>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
            </div>
          </div>

          <div className="summary-card negative">
            <div className="summary-card-content">
              <span className="summary-card-label">Platform Flow (Expenses)</span>
              <strong className="summary-card-amount">₹{Number(overview.total_expenses).toLocaleString("en-IN", { maximumFractionDigits: 0 })}</strong>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "4px" }}>
                Total expenses logged · {overview.total_plans} savings plans
              </span>
            </div>
            <div className="summary-card-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="8" y1="12" x2="16" y2="12"></line>
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* Grid of Users Directory and System Audits */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "24px", alignItems: "start" }}>
        
        {/* User directory */}
        <article className="panel">
          <h2>User Accounts Directory</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Joined Date</th>
                  <th>Activity</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ fontWeight: "600" }}>{u.first_name || u.last_name ? `${u.first_name} ${u.last_name}` : "Standard User"}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{u.email}</div>
                    </td>
                    <td style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      {new Date(u.date_joined).toLocaleDateString()}
                    </td>
                    <td style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      {u.transaction_count} transactions
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                        <button className="secondary" onClick={() => handleViewSummary(u.id)} style={{ padding: "6px 10px", fontSize: "0.8rem" }}>
                          Financials
                        </button>
                        <button
                          className={u.is_active ? "danger" : "primary"}
                          onClick={() => handleToggleStatus(u)}
                          style={{ padding: "6px 10px", fontSize: "0.8rem", width: "80px" }}
                        >
                          {u.is_active ? "Disable" : "Enable"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        {/* Audit event logging */}
        <article className="panel">
          <h2>Platform Activity Log (Audit)</h2>
          {overview?.recent_audit_events?.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>No recent audit events.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {overview?.recent_audit_events?.map((ev: any) => (
                <div key={ev.id} style={{ display: "flex", flexDirection: "column", gap: "2px", borderBottom: "1px solid var(--border-card)", paddingBottom: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--accent-primary)", textTransform: "capitalize" }}>
                      {ev.event_type.replace(/_/g, " ")}
                    </span>
                    <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                      {new Date(ev.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    Actor: <span style={{ fontWeight: "500" }}>{ev.actor_email}</span>
                  </div>
                  {ev.target_email && (
                    <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      Target: <span style={{ fontWeight: "500" }}>{ev.target_email}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </article>

      </div>

      {/* User Financial Summary Detail Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "600px" }}>
            <h2>User Financial Profile</h2>
            {modalLoading ? (
              <div className="empty-state"><p>Retrieving user financials...</p></div>
            ) : selectedUserSummary ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "16px" }}>
                <div>
                  <label>Email & Name</label>
                  <p style={{ fontSize: "1rem", fontWeight: "600" }}>
                    {selectedUserSummary.first_name || selectedUserSummary.last_name
                      ? `${selectedUserSummary.first_name} ${selectedUserSummary.last_name}`
                      : "User Profile"}
                  </p>
                  <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>{selectedUserSummary.email}</p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  <div className="panel" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "4px" }}>
                    <label style={{ margin: "0" }}>Cumulative Income</label>
                    <strong style={{ fontSize: "1.25rem", color: "var(--color-success)" }}>
                      ₹{Number(selectedUserSummary.total_income).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </strong>
                  </div>
                  <div className="panel" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "4px" }}>
                    <label style={{ margin: "0" }}>Cumulative Expenses</label>
                    <strong style={{ fontSize: "1.25rem", color: "var(--color-error)" }}>
                      ₹{Number(selectedUserSummary.total_expenses).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </strong>
                  </div>
                </div>

                <div>
                  <label>Current Month Overview</label>
                  {selectedUserSummary.current_month_summary ? (
                    <div style={{ display: "flex", gap: "16px", background: "rgba(0,0,0,0.1)", padding: "12px", borderRadius: "8px", fontSize: "0.85rem" }}>
                      <div>Income: <strong style={{ color: "var(--color-success)" }}>₹{Number(selectedUserSummary.current_month_summary.income).toLocaleString()}</strong></div>
                      <div>Expenses: <strong style={{ color: "var(--color-error)" }}>₹{Number(selectedUserSummary.current_month_summary.expenses).toLocaleString()}</strong></div>
                      <div>Savings: <strong style={{ color: "var(--accent-primary)" }}>₹{Number(selectedUserSummary.current_month_summary.savings).toLocaleString()}</strong></div>
                    </div>
                  ) : (
                    <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>No current month transaction aggregates.</p>
                  )}
                </div>

                <div>
                  <label>Generated Savings Plans</label>
                  {selectedUserSummary.recent_plans?.length === 0 ? (
                    <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>No plans generated yet.</p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "160px", overflowY: "auto", paddingRight: "4px" }}>
                      {selectedUserSummary.recent_plans?.map((p: any) => (
                        <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-card)", borderRadius: "8px", padding: "8px 12px", fontSize: "0.85rem" }}>
                          <span>{p.month}</span>
                          <span style={{ fontWeight: "600" }}>₹{Number(p.available_savings).toLocaleString()} savings</span>
                          <span className={`plan-status ${p.status}`} style={{ fontSize: "0.65rem", padding: "2px 6px" }}>{p.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            <div className="modal-actions">
              <button className="primary" onClick={() => setIsModalOpen(false)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
