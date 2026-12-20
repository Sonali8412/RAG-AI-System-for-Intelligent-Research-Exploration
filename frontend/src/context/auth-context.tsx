"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  getCurrentSessionUser,
  loginAccount,
  logoutAccount,
  registerAccount,
} from "@/services/auth";
import type { AuthUser, LoginPayload, RegisterPayload } from "@/types/auth";

const TOKEN_STORAGE_KEY = "raise-auth-token";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (payload: LoginPayload) => Promise<AuthUser>;
  signUp: (payload: RegisterPayload) => Promise<AuthUser>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      let storedToken: string | null = null;
      try {
        storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      } catch {
        storedToken = null;
      }

      if (!storedToken) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        const verifiedUser = await getCurrentSessionUser(storedToken);
        if (active) {
          setToken(storedToken);
          setUser(verifiedUser);
        }
      } catch {
        try {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
        } catch {
          // Ignore storage errors
        }
        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const persistSession = useCallback((nextToken: string, nextUser: AuthUser) => {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    } catch {
      // Ignore storage errors
    }
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const signIn = useCallback(
    async (payload: LoginPayload): Promise<AuthUser> => {
      const result = await loginAccount(payload);
      persistSession(result.access_token, result.user);
      return result.user;
    },
    [persistSession]
  );

  const signUp = useCallback(
    async (payload: RegisterPayload): Promise<AuthUser> => {
      const result = await registerAccount(payload);
      persistSession(result.access_token, result.user);
      return result.user;
    },
    [persistSession]
  );

  const signOut = useCallback(async () => {
    const activeToken = token;
    try {
      if (activeToken) {
        await logoutAccount(activeToken);
      }
    } catch {
      // Clear local session even if backend is unreachable
    } finally {
      try {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      setToken(null);
      setUser(null);
    }
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(user && token),
      signIn,
      signUp,
      signOut,
    }),
    [isLoading, signIn, signOut, signUp, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
