import { useEffect, useState } from "react";
import { changePassword, getMe, updateMe } from "../api/auth";
import type { User } from "../types";

export function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [savingsTarget, setSavingsTarget] = useState("0");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  useEffect(() => {
    getMe()
      .then((data) => {
        setUser(data);
        setFirstName(data.first_name);
        setLastName(data.last_name);
        if (data.profile) {
          setCurrency(data.profile.currency);
          setTimezone(data.profile.timezone);
          setSavingsTarget(data.profile.monthly_savings_target);
        }
        setLoading(false);
      })
      .catch(() => {
        setMessage({ text: "Failed to load user profile.", type: "error" });
        setLoading(false);
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: "", type: "" });
    setSaving(true);
    try {
      const updated = await updateMe({
        first_name: firstName,
        last_name: lastName,
        profile: {
          currency,
          timezone,
          monthly_savings_target: savingsTarget,
          onboarding_complete: true,
        },
      });
      setUser(updated);
      setMessage({ text: "Profile updated successfully!", type: "success" });
    } catch (err) {
      setMessage({ text: "Failed to save profile changes. Please try again.", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: "", type: "" });
    try {
      await changePassword({ current_password: currentPassword, new_password: newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setMessage({ text: "Password updated successfully.", type: "success" });
    } catch (err: any) {
      setMessage({ text: err.response?.data?.current_password?.[0] || "Unable to change password.", type: "error" });
    }
  };

  if (loading) {
    return <div className="empty-state"><p>Loading profile details...</p></div>;
  }

  return (
    <div>
      <div className="header-row">
        <div>
          <h1>Profile Settings</h1>
          <p className="subheader">Manage your accounts preferences and savings objectives</p>
        </div>
      </div>

      {message.text && (
        <div
          className="error-banner"
          style={{
            background: message.type === "success" ? "var(--color-success-bg)" : "var(--color-error-bg)",
            borderColor: message.type === "success" ? "rgba(16, 185, 129, 0.2)" : "rgba(239, 68, 68, 0.2)",
            color: message.type === "success" ? "var(--color-success)" : "var(--color-error)",
          }}
        >
          {message.text}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "24px", alignItems: "start" }}>
        <article className="panel">
          <h2>Personal & Financial Details</h2>
          <form onSubmit={handleSave}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">First name</label>
                <input
                  id="firstName"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="lastName">Last name</label>
                <input
                  id="lastName"
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="currency">Base Currency</label>
                <select id="currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="timezone">Preferred Timezone</label>
                <input
                  id="timezone"
                  type="text"
                  required
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="savingsTarget">Monthly Savings Target ({currency})</label>
              <input
                id="savingsTarget"
                type="number"
                min="0"
                step="0.01"
                required
                value={savingsTarget}
                onChange={(e) => setSavingsTarget(e.target.value)}
              />
            </div>

            <button type="submit" className="primary" style={{ padding: "12px 24px", marginTop: "12px" }} disabled={saving}>
              {saving ? "Saving changes..." : "Save Preferences"}
            </button>
          </form>
        </article>

        <article className="panel" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h2>Account Details</h2>
          <div>
            <label>Email address</label>
            <p style={{ fontSize: "1rem", fontWeight: "500" }}>{user?.email}</p>
          </div>
          <div>
            <label>Role</label>
            <p style={{ fontSize: "0.9rem", fontWeight: "600", color: user?.is_staff ? "var(--accent-primary)" : "var(--text-secondary)" }}>
              {user?.is_staff ? "Staff / Administrator" : "Standard User"}
            </p>
          </div>
          <div>
            <label>Onboarding status</label>
            <p style={{ fontSize: "0.9rem" }}>
              {user?.profile?.onboarding_complete ? "Complete" : "Incomplete (please complete settings)"}
            </p>
          </div>

          <form onSubmit={handlePasswordChange} style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "8px" }}>
            <h3 style={{ fontSize: "1rem" }}>Change Password</h3>
            <input
              type="password"
              placeholder="Current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <input
              type="password"
              placeholder="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <button type="submit" className="secondary" style={{ padding: "10px 14px", width: "fit-content" }}>
              Update Password
            </button>
          </form>
        </article>
      </div>
    </div>
  );
}
