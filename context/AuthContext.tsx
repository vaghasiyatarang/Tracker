"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

import { setUnauthorizedHandler } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/api/errors";
import { ROUTES } from "@/lib/routes";
import { authService } from "@/services/auth";
import type {
  Company,
  LoginBody,
  RegisterCompanyBody,
  Session,
  User,
} from "@/types/auth";

// loading = checking who is logged in
// error   = could not check (server down). NOT the same as logged out.
type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

interface AuthContextValue {
  user: User | null;
  company: Company | null;
  status: AuthStatus;
  errorMessage: string | null;
  login: (body: LoginBody) => Promise<Session>;
  registerCompany: (body: RegisterCompanyBody) => Promise<Session>;
  logout: () => Promise<void>;
  refreshSession: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  const [session, setSession] = useState<Session | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  // Ask the server who is logged in (on first load, and on refreshSession)
  useEffect(() => {
    let cancelled = false;

    authService
      .getSession()
      .then((result) => {
        if (cancelled) return;
        setSession(result.session);
        setErrorMessage(null);
        setLoaded(true);
      })
      .catch((error) => {
        if (cancelled) return;
        setErrorMessage(getErrorMessage(error));
        setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadCount]);

  // Any 401 from the API (expired token, deactivated account) ends up here
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession(null);
      setErrorMessage(null);
      setLoaded(true);
      router.replace(`${ROUTES.login}?expired=1`);
    });

    return () => setUnauthorizedHandler(null);
  }, [router]);

  const login = useCallback(async (body: LoginBody) => {
    const result = await authService.login(body);

    setSession(result);
    setErrorMessage(null);
    setLoaded(true);

    return result;
  }, []);

  const registerCompany = useCallback(async (body: RegisterCompanyBody) => {
    const result = await authService.registerCompany(body);

    console.log("Registration result:", result);
    
    setSession(result);
    setErrorMessage(null);
    setLoaded(true);

    return result;
  }, []);

  const logout = useCallback(async () => {
    // If this fails, the error goes to the caller and the user stays logged in
    await authService.logout();

    setSession(null);
    router.replace(ROUTES.login);
  }, [router]);

  const refreshSession = useCallback(() => {
    setLoaded(false);
    setReloadCount((count) => count + 1);
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    let status: AuthStatus = "unauthenticated";

    if (!loaded) status = "loading";
    else if (session) status = "authenticated";
    else if (errorMessage) status = "error";

    return {
      user: session?.user ?? null,
      company: session?.company ?? null,
      status,
      errorMessage,
      login,
      registerCompany,
      logout,
      refreshSession,
    };
  }, [session, loaded, errorMessage, login, registerCompany, logout, refreshSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }

  return context;
}
