import { api } from "./client";
import type { User } from "../types";

export const login = (data: any) =>
  api.post<{ access: string; refresh: string }>("/auth/login/", data).then((r) => {
    localStorage.setItem("accessToken", r.data.access);
    localStorage.setItem("refreshToken", r.data.refresh);
    return r.data;
  });

export const register = (data: any) =>
  api.post<User>("/auth/register/", data).then((r) => r.data);

export const getMe = () =>
  api.get<User>("/auth/me/").then((r) => r.data);

export const updateMe = (data: Partial<User>) =>
  api.patch<User>("/auth/me/", data).then((r) => r.data);

export const logout = () => {
  const refresh = localStorage.getItem("refreshToken");
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  return api.post("/auth/logout/", refresh ? { refresh } : {}).catch(() => undefined);
};

export const changePassword = (data: { current_password: string; new_password: string }) =>
  api.post("/auth/change-password/", data).then((r) => r.data);
