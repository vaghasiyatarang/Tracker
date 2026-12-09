export type UserRole = "admin" | "employee";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  companyId: string;
}

export interface Company {
  id: string;
  name: string;
  email: string;
  timezone: string;
}

// The logged-in user. The access token is never part of this:
// it lives in an httpOnly cookie that JavaScript cannot read.
export interface Session {
  user: User;
  company: Company;
  [key: string]: any; // extra fields from the backend (e.g. "accessToken")
}

export interface SessionResponse {
  session: Session | null;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface RegisterCompanyBody {
  companyName: string;
  companyEmail: string;
  timezone?: string; // e.g. Intl.DateTimeFormat().resolvedOptions().timeZone
  adminName: string;
  adminEmail: string;
  password: string;
}

export interface SignupBody {
  name: string;
  email: string;
  password: string;
}

export interface SignupResponse {
  message: string;
  user: User;
}

// GET /users/profile
export interface Profile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  company: Company;
}
