import { useEffect, useState } from "react";
import { getSavingsPlans, generateSavingsPlan, updateRecommendation, getDashboard } from "../api/finance";
import type { SavingsPlan, Recommendation, DashboardSummary } from "../types";

export function SavingsPlanPage() {
  const [plans, setPlans] = useState<SavingsPlan[]>([]);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [currentPlan, setCurrentPlan] = useState<SavingsPlan | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const [plansData, dashboardData] = await Promise.all([
        getSavingsPlans(),
        getDashboard(month)
      ]);
      setPlans(plansData);
      setSummary(dashboardData);
      
      const planForMonth = plansData.find(
        (p) => p.month.slice(0, 7) === month
      );
      setCurrentPlan(planForMonth || null);
      setError("");
    } catch (err) {
      setError("Failed to fetch monthly plan details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [month]);

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      setError("");
      const generated = await generateSavingsPlan(month);
      setCurrentPlan(generated);
      
      // Refresh list
      const plansData = await getSavingsPlans();
      setPlans(plansData);
    } catch (err) {
      setError("Could not generate savings plan. Ensure you have set a target in your profile.");
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleRecommendation = async (rec: Recommendation) => {
    try {
      const updated = await updateRecommendation(rec.id, !rec.is_completed);
      if (currentPlan) {
        setCurrentPlan({
          ...currentPlan,
          recommendations: currentPlan.recommendations.map((r) =>
            r.id === rec.id ? { ...r, is_completed: updated.is_completed } : r
          ),
        });
      }
    } catch (err) {
      setError("Failed to update recommendation status.");
    }
  };

  // Progress computation
  const target = Number(currentPlan?.target_amount || summary?.savings_rate || 0);
  const savings = Number(currentPlan?.available_savings || summary?.savings || 0);
  const pct = target > 0 ? Math.min(100, Math.max(0, (savings / target) * 100)) : 0;

  return (
    <div>
      <div className="header-row">
        <div>
          <h1>Monthly Savings Planner</h1>
          <p className="subheader">Actionable insights and goals computed dynamically from your transactions</p>
        </div>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} style={{ width: "160px" }} />
          <button className="primary" onClick={handleGenerate} disabled={generating}>
            {generating ? "Recalculating..." : currentPlan ? "Recalculate Plan" : "Generate Plan"}
          </button>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="empty-state"><p>Accessing planner databases...</p></div>
      ) : !currentPlan ? (
        <div className="panel" style={{ textAlign: "center", padding: "48px 24px" }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: "var(--text-muted)", marginBottom: "16px" }}>
            <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
            <path d="M12 16v-4" />
            <path d="M12 8h.01" />
          </svg>
          <h2>No Plan Active for {month}</h2>
          <p style={{ color: "var(--text-secondary)", marginBottom: "24px", maxWidth: "480px", margin: "0 auto 24px" }}>
            To calculate your monthly recommendations and check if you are on track to achieve your savings objective, click the button below.
          </p>
          <button className="primary" onClick={handleGenerate} disabled={generating} style={{ padding: "12px 24px" }}>
            {generating ? "Generating Plan..." : "Generate Month Plan"}
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "24px", alignItems: "start" }}>
          
          {/* Plan Summary Card */}
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <article className="panel">
              <div className="plan-header">
                <h2>{month} Budget</h2>
                <span className={`plan-status ${currentPlan.status}`}>{currentPlan.status}</span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <label>Available Savings Balance</label>
                  <strong style={{ fontSize: "1.75rem", color: savings >= 0 ? "var(--color-success)" : "var(--color-error)" }}>
                    ₹{savings.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </strong>
                </div>

                <div>
                  <label>Objective Target</label>
                  <strong style={{ fontSize: "1.25rem" }}>
                    ₹{target.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </strong>
                </div>

                <div className="progress-container">
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    <span>Target progress</span>
                    <span>{pct.toFixed(0)}%</span>
                  </div>
                  <div className="progress-bar-bg">
                    <div className="progress-bar-fill" style={{ width: `${pct}%` }}></div>
                  </div>
                </div>

                <div style={{ borderTop: "1px solid var(--border-card)", paddingTop: "16px", marginTop: "8px" }}>
                  <label>Recommended Allocation</label>
                  <p style={{ fontSize: "1.1rem", fontWeight: "600", color: "var(--accent-primary)" }}>
                    ₹{Number(currentPlan.recommended_amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </p>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "4px" }}>
                    Transfer amount suggested to achieve targets while maintaining safe working cash buffers.
                  </p>
                </div>
              </div>
            </article>
          </div>

          {/* Recommendations List */}
          <article className="panel">
            <h2>Recommended Steps</h2>
            {currentPlan.recommendations.length === 0 ? (
              <div className="empty-state">
                <p>No special recommendations for this month. Good job!</p>
              </div>
            ) : (
              <div className="recommendation-list">
                {currentPlan.recommendations.map((rec) => (
                  <div key={rec.id} className={`recommendation-card ${rec.is_completed ? "completed" : ""}`}>
                    <div
                      className={`recommendation-checkbox ${rec.is_completed ? "checked" : ""}`}
                      onClick={() => handleToggleRecommendation(rec)}
                    >
                      {rec.is_completed && (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      )}
                    </div>
                    <div className="recommendation-details">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span className="recommendation-title">{rec.title}</span>
                        <span className={`recommendation-badge ${rec.priority === 1 ? "high" : rec.priority === 2 ? "medium" : "low"}`}>
                          {rec.priority === 1 ? "High Priority" : rec.priority === 2 ? "Medium" : "Low"}
                        </span>
                      </div>
                      <p className="recommendation-desc">{rec.description}</p>
                      {Number(rec.suggested_amount) > 0 && (
                        <span style={{ fontSize: "0.8rem", fontWeight: "600", color: "var(--accent-primary)", marginTop: "4px" }}>
                          Suggested Transfer: ₹{Number(rec.suggested_amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>

        </div>
      )}
    </div>
  );
}
