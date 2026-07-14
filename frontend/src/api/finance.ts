import { api } from "./client";
import type { DashboardSummary, Transaction, Category, SavingsPlan, Recommendation } from "../types";

// Dashboard
export const getDashboard = (month: string) =>
  api.get<DashboardSummary>(`/dashboard/?month=${month}`).then((r) => r.data);

export const getMonthlyReport = (fromMonth: string, toMonth: string) =>
  api.get<DashboardSummary[]>(`/reports/monthly/?from=${fromMonth}&to=${toMonth}`).then((r) => r.data);

// Transactions
export const getTransactions = (month?: string, type?: string, category?: number, search?: string) => {
  const query = new URLSearchParams();
  if (month) query.append("month", month);
  if (type) query.append("type", type);
  if (category) query.append("category", String(category));
  if (search) query.append("search", search);
  return api.get<{ results: Transaction[] }>(`/transactions/?${query.toString()}`).then((r) => r.data.results);
};

export const createTransaction = (data: Omit<Transaction, "id" | "created_at" | "updated_at">) =>
  api.post<Transaction>("/transactions/", data).then((r) => r.data);

export const updateTransaction = (id: number, data: Partial<Transaction>) =>
  api.patch<Transaction>(`/transactions/${id}/`, data).then((r) => r.data);

export const deleteTransaction = (id: number) =>
  api.delete(`/transactions/${id}/`).then((r) => r.data);

// Categories
export const getCategories = () =>
  api.get<Category[]>("/categories/").then((r) => r.data);

export const createCategory = (data: Omit<Category, "id" | "is_default" | "is_archived">) =>
  api.post<Category>("/categories/", data).then((r) => r.data);

export const updateCategory = (id: number, data: Partial<Category>) =>
  api.patch<Category>(`/categories/${id}/`, data).then((r) => r.data);

export const deleteCategory = (id: number) =>
  api.delete(`/categories/${id}/`).then((r) => r.data);

// Savings Plans
export const getSavingsPlans = () =>
  api.get<SavingsPlan[]>("/savings-plans/").then((r) => r.data);

export const generateSavingsPlan = (month: string) =>
  api.post<SavingsPlan>("/savings-plans/generate/", { month }).then((r) => r.data);

export const updateRecommendation = (id: number, is_completed: boolean) =>
  api.patch<Recommendation>(`/recommendations/${id}/`, { is_completed }).then((r) => r.data);
