import { backend, request } from "@/lib/api/client";
import type {
  LoginBody,
  RegisterCompanyBody,
  Session,
  SessionResponse,
  SignupBody,
  SignupResponse,
} from "@/types/auth";

export const authService = {
  // Company + admin registration in one request. Logs the admin in.
  registerCompany: (body: RegisterCompanyBody) =>
    request<Session>("/api/auth/register-company", {
      method: "POST",
      body,
      skipUnauthorizedHandler: true,
    }),

  // Employee signup (the email must have been added by a company admin)
  signup: (body: SignupBody) =>
    backend<SignupResponse>("/auth/signup", {
      method: "POST",
      body,
      skipUnauthorizedHandler: true,
    }),

  login: (body: LoginBody) =>
    request<Session>("/api/auth/login", {
      method: "POST",
      body,
      skipUnauthorizedHandler: true,
    }),

  logout: () => request<{ message: string }>("/api/auth/logout", { method: "POST" }),

  // { session: null } when nobody is logged in
  getSession: () => request<SessionResponse>("/api/auth/session"),
};
