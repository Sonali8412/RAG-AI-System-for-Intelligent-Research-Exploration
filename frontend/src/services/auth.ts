import { apiFetch } from "@/services/api-client";
import {
  isSupabaseAuthEnabled,
  supabaseHeaders,
  supabaseUrl,
} from "@/lib/supabase";
import type {
  AuthTokenResponse,
  AuthUser,
  ForgotPasswordResponse,
  LoginPayload,
  RegisterPayload,
} from "@/types/auth";

interface SupabaseSession {
  access_token?: string;
  session?: { access_token?: string } | null;
  user?: { id?: string; email?: string } | null;
}

async function supabaseFetch<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string
): Promise<T> {
  const response = await fetch(`${supabaseUrl}${path}`, {
    ...options,
    headers: {
      ...supabaseHeaders(accessToken),
      ...(options.headers ?? {}),
    },
  });
  const body = await response.text();
  let payload: Record<string, unknown> | null = null;
  if (body) {
    try {
      payload = JSON.parse(body) as Record<string, unknown>;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    let message = `Supabase request failed (${response.status} ${response.statusText})`;
    if (payload) {
      for (const key of ["message", "msg", "error_description"]) {
        const value = payload[key];
        if (typeof value === "string") {
          message = value;
          break;
        }
      }
    }
    throw new Error(message);
  }

  return (payload ?? {}) as T;
}

async function withBackendSession(accessToken: string): Promise<AuthTokenResponse> {
  const user = await getCurrentSessionUser(accessToken);
  return { access_token: accessToken, token_type: "bearer", user };
}

export async function registerAccount(
  payload: RegisterPayload
): Promise<AuthTokenResponse> {
  if (!isSupabaseAuthEnabled) {
    return apiFetch<AuthTokenResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  const result = await supabaseFetch<SupabaseSession>("/auth/v1/signup", {
    method: "POST",
    body: JSON.stringify({
      email: payload.email,
      password: payload.password,
      data: { name: payload.name, role: payload.role },
    }),
  });
  let accessToken = result.access_token ?? result.session?.access_token ?? undefined;
  if (!accessToken) {
    const session = await supabaseFetch<SupabaseSession>(
      "/auth/v1/token?grant_type=password",
      {
        method: "POST",
        body: JSON.stringify({ email: payload.email, password: payload.password }),
      }
    );
    accessToken = session.access_token ?? session.session?.access_token ?? undefined;
  }
  if (!accessToken) {
    throw new Error("Account created. Check your email to confirm before signing in.");
  }
  return withBackendSession(accessToken);
}

export async function loginAccount(
  payload: LoginPayload
): Promise<AuthTokenResponse> {
  if (!isSupabaseAuthEnabled) {
    return apiFetch<AuthTokenResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  const session = await supabaseFetch<SupabaseSession>(
    "/auth/v1/token?grant_type=password",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  const accessToken = session.access_token ?? session.session?.access_token;
  if (!accessToken) throw new Error("Supabase did not return an access token.");
  return withBackendSession(accessToken);
}

export async function logoutAccount(token: string): Promise<{ message: string }> {
  if (isSupabaseAuthEnabled) {
    await supabaseFetch("/auth/v1/logout", { method: "POST" }, token);
  }
  return apiFetch<{ message: string }>("/api/auth/logout", {
    method: "POST",
    token,
  });
}

export function getCurrentSessionUser(token: string): Promise<AuthUser> {
  return apiFetch<AuthUser>("/api/auth/me", {
    method: "GET",
    token,
    cache: "no-store",
  });
}

export async function requestPasswordReset(
  email: string
): Promise<ForgotPasswordResponse> {
  if (isSupabaseAuthEnabled) {
    await supabaseFetch("/auth/v1/recover", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    return {
      message: "If an account matches that email, a recovery link has been sent.",
      reset_token: null,
    };
  }
  return apiFetch<ForgotPasswordResponse>("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function confirmPasswordReset(
  token: string,
  newPassword: string
): Promise<{ message: string }> {
  if (isSupabaseAuthEnabled) {
    await supabaseFetch<{ id?: string }>(
      "/auth/v1/user",
      {
        method: "PUT",
        body: JSON.stringify({ password: newPassword }),
      },
      token
    );
    return { message: "Password updated successfully." };
  }
  return apiFetch<{ message: string }>("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, new_password: newPassword }),
  });
}
