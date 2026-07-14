import { FormEvent, useState } from "react";
import { createTransaction } from "../api/finance";
import type { Category, Transaction } from "../types";

export function TransactionForm({ categories, onCreated }: { categories: Category[]; onCreated: () => void }) {
  const [type, setType] = useState<Transaction["type"]>("expense");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const categoryId = form.get("category");
    if (!categoryId) {
      setError("Please select a category.");
      setLoading(false);
      return;
    }

    try {
      await createTransaction({
        type,
        category: Number(categoryId),
        amount: String(form.get("amount")),
        transaction_date: String(form.get("date")),
        description: String(form.get("description")),
        notes: String(form.get("notes") || ""),
        is_recurring: false
      });
      event.currentTarget.reset();
      onCreated();
    } catch (err: any) {
      setError(err.response?.data?.category || "Could not save transaction. Verify details.");
    } finally {
      setLoading(false);
    }
  }

  const filteredCategories = categories.filter((c) => c.kind === type);

  return (
    <form className="transaction-form" onSubmit={submit}>
      <h2>Quick add</h2>
      <div className="type-toggle">
        <button
          type="button"
          className={type === "expense" ? "active expense" : ""}
          onClick={() => setType("expense")}
        >
          Expense
        </button>
        <button
          type="button"
          className={type === "income" ? "active income" : ""}
          onClick={() => setType("income")}
        >
          Income
        </button>
      </div>

      <div className="form-group">
        <input name="description" required placeholder="What was it for?" />
      </div>

      <div className="form-row">
        <div className="form-group">
          <input name="amount" required type="number" min="0.01" step="0.01" placeholder="Amount" />
        </div>
        <div className="form-group">
          <input name="date" required type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="category" style={{ marginBottom: "8px" }}>
          Choose {type === "income" ? "income" : "expense"} category
        </label>
        <select name="category" id="category" required style={{ appearance: "none" }}>
          <option value="">Select Category</option>
          {filteredCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <input name="notes" placeholder="Notes (optional)" />
      </div>

      {error && <p className="error" style={{ fontSize: "0.85rem", color: "var(--color-error)" }}>{error}</p>}
      <button className="primary" type="submit" disabled={loading} style={{ padding: "12px", width: "100%" }}>
        {loading ? "Saving..." : `Save ${type}`}
      </button>
    </form>
  );
}
