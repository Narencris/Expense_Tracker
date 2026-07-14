import { useEffect, useState } from "react";
import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getCategories,
} from "../api/finance";
import type { Transaction, Category } from "../types";

export function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  // Filter states
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [type, setType] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");

  // Modal / Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [formType, setFormType] = useState<"income" | "expense">("expense");
  const [formDesc, setFormDesc] = useState("");
  const [formAmount, setFormAmount] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formDate, setFormDate] = useState(new Date().toISOString().slice(0, 10));
  const [formNotes, setFormNotes] = useState("");
  const [formRecurring, setFormRecurring] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const [transData, catsData] = await Promise.all([
        getTransactions(
          month,
          type || undefined,
          categoryFilter ? Number(categoryFilter) : undefined,
          search || undefined
        ),
        getCategories(),
      ]);
      setTransactions(transData);
      setCategories(catsData);
      setError("");
    } catch (err) {
      setError("Failed to fetch transactions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [month, type, categoryFilter, search]);

  const openAddModal = () => {
    setEditingTransaction(null);
    setFormType("expense");
    setFormDesc("");
    setFormAmount("");
    setFormCategory("");
    setFormDate(new Date().toISOString().slice(0, 10));
    setFormNotes("");
    setFormRecurring(false);
    setIsModalOpen(true);
  };

  const openEditModal = (t: Transaction) => {
    setEditingTransaction(t);
    setFormType(t.type);
    setFormDesc(t.description);
    setFormAmount(t.amount);
    setFormCategory(String(t.category));
    setFormDate(t.transaction_date);
    setFormNotes(t.notes || "");
    setFormRecurring(t.is_recurring || false);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCategory) {
      setError("Please select a category.");
      return;
    }
    try {
      const payload = {
        type: formType,
        category: Number(formCategory),
        amount: formAmount,
        transaction_date: formDate,
        description: formDesc,
        notes: formNotes,
        is_recurring: formRecurring,
      };

      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, payload);
      } else {
        await createTransaction(payload);
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.category || "Failed to save transaction. Validate your fields.");
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this transaction?")) {
      try {
        await deleteTransaction(id);
        loadData();
      } catch (err) {
        setError("Failed to delete transaction.");
      }
    }
  };

  const filteredCategories = categories.filter((c) => c.kind === formType);

  return (
    <div>
      <div className="header-row">
        <div>
          <h1>Transactions Log</h1>
          <p className="subheader">Review, manage, and filter your historical transactions</p>
        </div>
        <button className="primary" onClick={openAddModal} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Add Record
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {/* Filter Toolbar */}
      <div className="panel" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px", marginBottom: "24px", padding: "16px 20px" }}>
        <div>
          <label>Selected Month</label>
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
        <div>
          <label>Type</label>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>
        <div>
          <label>Category</label>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.kind})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Search Details</label>
          <input type="text" placeholder="Search notes..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {/* Transactions Table */}
      <article className="panel">
        {loading ? (
          <div className="empty-state"><p>Querying database records...</p></div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="8" y1="12" x2="16" y2="12"></line>
            </svg>
            <p>No transactions match your criteria.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{t.transaction_date}</td>
                    <td>
                      <div style={{ fontWeight: "600" }}>{t.description}</div>
                      {t.notes && <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "2px" }}>{t.notes}</div>}
                    </td>
                    <td>
                      <span className="category-badge" style={{ backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid var(--border-card)" }}>
                        <span className="category-dot" style={{ backgroundColor: categories.find((c) => c.id === t.category)?.color || "var(--accent-primary)" }}></span>
                        {t.category_name}
                      </span>
                    </td>
                    <td style={{ textTransform: "capitalize", fontWeight: "600" }} className={t.type}>
                      {t.type}
                    </td>
                    <td className={`transaction-amount ${t.type}`} style={{ fontWeight: "700" }}>
                      {t.type === "expense" ? "-" : "+"}₹{Number(t.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                        <button className="secondary" onClick={() => openEditModal(t)} style={{ padding: "6px 10px", fontSize: "0.8rem" }}>
                          Edit
                        </button>
                        <button className="danger" onClick={() => handleDelete(t.id)} style={{ padding: "6px 10px", fontSize: "0.8rem" }}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>{editingTransaction ? "Edit Transaction" : "Quick Add Record"}</h2>
            <form onSubmit={handleSave}>
              <div className="type-toggle">
                <button type="button" className={formType === "expense" ? "active expense" : ""} onClick={() => { setFormType("expense"); setFormCategory(""); }}>
                  Expense
                </button>
                <button type="button" className={formType === "income" ? "active income" : ""} onClick={() => { setFormType("income"); setFormCategory(""); }}>
                  Income
                </button>
              </div>

              <div className="form-group">
                <label>Description</label>
                <input type="text" required placeholder="What was it for?" value={formDesc} onChange={(e) => setFormDesc(e.target.value)} />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Amount</label>
                  <input type="number" required min="0.01" step="0.01" placeholder="0.00" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Date</label>
                  <input type="date" required value={formDate} onChange={(e) => setFormDate(e.target.value)} />
                </div>
              </div>

              <div className="form-group">
                <label>Choose {formType === "income" ? "income" : "expense"} category</label>
                <select required value={formCategory} onChange={(e) => setFormCategory(e.target.value)} style={{ appearance: "none" }}>
                  <option value="">Select Category</option>
                  {filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Notes (Optional)</label>
                <textarea rows={3} placeholder="Extra notes..." value={formNotes} onChange={(e) => setFormNotes(e.target.value)} />
              </div>

              <div className="form-group" style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "12px" }}>
                <input id="recurring" type="checkbox" checked={formRecurring} onChange={(e) => setFormRecurring(e.target.checked)} style={{ width: "20px", height: "20px" }} />
                <label htmlFor="recurring" style={{ marginBottom: "0", cursor: "pointer" }}>Is this a recurring transaction?</label>
              </div>

              <div className="modal-actions">
                <button type="button" className="secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary">
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
