import { api } from "./client";

export const getAdminOverview = () =>
  api.get<any>("/admin/overview/").then((r) => r.data);

export const getAdminUsers = () =>
  api.get<{ results: any[] }>("/auth/admin/users/").then((r) => r.data.results);

export const getAdminUserFinancialSummary = (id: number) =>
  api.get<any>(`/auth/admin/users/${id}/financial-summary/`).then((r) => r.data);

export const toggleUserStatus = (id: number, isActive: boolean) =>
  api.patch<any>(`/auth/admin/users/${id}/status/`, { is_active: isActive }).then((r) => r.data);
