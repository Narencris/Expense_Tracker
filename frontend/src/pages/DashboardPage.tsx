import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDashboard, getTransactions, getCategories, getMonthlyReport, getSavingsPlans } from "../api/finance";
import { SummaryCard } from "../components/SummaryCard";
import { TransactionForm } from "../components/TransactionForm";
import type { DashboardSummary, Transaction, Category, SavingsPlan } from "../types";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as ChartTooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
} from "recharts";

const currentMonth = new Date().toISOString().slice(0, 7);

export function DashboardPage() {
  const [month, setMonth] = useState(currentMonth);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [trends, setTrends] = useState<any[]>([]);
  const [activePlan, setActivePlan] = useState<SavingsPlan | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      // Calculate recent 6 months for chart trends
      const today = new Date();
      const past = new Date(today.getFullYear(), today.getMonth() - 5, 1);
      const fromMonth = past.toISOString().slice(0, 7);
      const toMonth = today.toISOString().slice(0, 7);

      const [dashboard, rows, cats, trendData, plans] = await Promise.all([
        getDashboard(month),
        getTransactions(month),
        getCategories(),
        getMonthlyReport(fromMonth, toMonth),
        getSavingsPlans(),
      ]);

      setSummary(dashboard);
      setTransactions(rows.slice(0, 5)); // show latest 5
      setCategories(cats);
      setTrends(trendData);

      const currentPlan = plans.find((p) => p.month.slice(0, 7) === month);
      setActivePlan(currentPlan || null);
    } catch (err) {
      setError("Sign in to load your financial overview.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [month]);

  // Format Recharts data
  const pieData = summary?.categories.map((c) => ({
    name: c.category__name,
    value: Number(c.amount),
    color: c.category__color || "var(--accent-primary)",
  })) || [];

  const trendChartData = trends.map((t) => ({
    month: t.month,
    income: Number(t.income),
    expenses: Number(t.expenses),
    savings: Number(t.savings),
  }));

  return (
    <div>
      <div className="header-row">
        <div>
          <h1>Financial Overview</h1>
          <p className="subheader">Real-time statistics, monthly analytics, and goal progress trackers</p>
        </div>
        <input
          aria-label="Selected month"
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          style={{ width: "160px" }}
        />
      </div>

      {error && <div className="error-banner">{error}</div>}

      {/* Aggregate Cards */}
      <section className="summary-grid">
        <SummaryCard label="Income" amount={summary?.income ?? "0"} tone="positive" />
        <SummaryCard label="Expenses" amount={summary?.expenses ?? "0"} tone="negative" />
        <SummaryCard label="Net Savings" amount={summary?.savings ?? "0"} tone="neutral" />
      </section>

      {loading ? (
        <div className="empty-state"><p>Loading overview analytics...</p></div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          
          {/* Main Analytics Row */}
          <div className="dashboard-grid">
            {/* Quick Add and Plan Teaser */}
            <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              
              {/* Savings Plan Teaser */}
              <article className="panel" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <h2>Savings Plan Teaser</h2>
                {activePlan ? (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                      <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Plan status</span>
                      <span className={`plan-status ${activePlan.status}`} style={{ fontSize: "0.7rem", padding: "2px 6px" }}>{activePlan.status}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                      <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Recommended allocation</span>
                      <strong style={{ color: "var(--accent-primary)" }}>₹{Number(activePlan.recommended_amount).toLocaleString()}</strong>
                    </div>
                    <div className="progress-container" style={{ marginTop: "12px" }}>
                      <div className="progress-bar-bg">
                        <div
                          className="progress-bar-fill"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(
                                0,
                                (Number(activePlan.available_savings) /
                                  Number(activePlan.target_amount || 1)) *
                                  100
                              )
                            )}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                    <Link to="/savings-plan" className="nav-item" style={{ marginTop: "16px", justifyContent: "center", border: "1px solid var(--border-card)", textDecoration: "none" }}>
                      Open Planner
                    </Link>
                  </div>
                ) : (
                  <div>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: "16px" }}>
                      You haven't generated a plan for this month yet. Securing your savings goals requires calculated guidelines.
                    </p>
                    <Link to="/savings-plan" className="nav-item" style={{ justifyContent: "center", border: "1px solid var(--border-card)", textDecoration: "none" }}>
                      Generate Plan
                    </Link>
                  </div>
                )}
              </article>

              <TransactionForm categories={categories} onCreated={loadData} />
            </div>

            {/* Spending Pie Chart */}
            <article className="panel" style={{ display: "flex", flexDirection: "column" }}>
              <h2>Expense Allocation</h2>
              {pieData.length === 0 ? (
                <div className="empty-state" style={{ flexGrow: 1 }}>
                  <p>No expense data mapped for this month.</p>
                </div>
              ) : (
                <div style={{ flexGrow: 1, height: "300px", minHeight: "300px" }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <ChartTooltip
                        contentStyle={{
                          backgroundColor: "var(--bg-sidebar)",
                          borderColor: "var(--border-card)",
                          borderRadius: "8px",
                          color: "var(--text-primary)",
                        }}
                        formatter={(val) => `₹${Number(val).toLocaleString()}`}
                      />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>
          </div>

          {/* Bottom Analytics Row: Trends & Recent Transactions */}
          <div className="dashboard-grid" style={{ gridTemplateColumns: "1.4fr 1fr" }}>
            
            {/* Trend Bar Chart */}
            <article className="panel" style={{ display: "flex", flexDirection: "column" }}>
              <h2>Monthly Trends (Past 6 Months)</h2>
              {trendChartData.length === 0 ? (
                <div className="empty-state" style={{ flexGrow: 1 }}><p>Insufficient trend data.</p></div>
              ) : (
                <div style={{ flexGrow: 1, height: "300px", minHeight: "300px", marginTop: "12px" }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trendChartData}>
                      <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                      <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                      <ChartTooltip
                        contentStyle={{
                          backgroundColor: "var(--bg-sidebar)",
                          borderColor: "var(--border-card)",
                          borderRadius: "8px",
                          color: "var(--text-primary)",
                        }}
                        formatter={(val) => `₹${Number(val).toLocaleString()}`}
                      />
                      <Legend />
                      <Bar dataKey="income" fill="var(--color-success)" radius={[4, 4, 0, 0]} name="Income" />
                      <Bar dataKey="expenses" fill="var(--color-error)" radius={[4, 4, 0, 0]} name="Expenses" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>

            {/* Recent Transactions List */}
            <article className="panel">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h2>Recent Transactions</h2>
                <Link to="/transactions" style={{ fontSize: "0.8rem", color: "var(--accent-primary)", textDecoration: "none", fontWeight: "600" }}>
                  See All
                </Link>
              </div>

              {transactions.length === 0 ? (
                <div className="empty-state">
                  <p>No recent activity logs.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {transactions.map((item) => (
                    <div key={item.id} className="transaction-list-item">
                      <div className="transaction-meta">
                        <span className="transaction-desc">{item.description}</span>
                        <span className="transaction-sub">
                          {item.category_name || item.type} · {item.transaction_date}
                        </span>
                      </div>
                      <span className={`transaction-amount ${item.type}`} style={{ fontWeight: "700" }}>
                        {item.type === "expense" ? "-" : "+"}₹{Number(item.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>

          </div>

        </div>
      )}
    </div>
  );
}
