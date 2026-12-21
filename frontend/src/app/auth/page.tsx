"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";

import { RaiseLogo } from "@/components/raise-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import { confirmPasswordReset, requestPasswordReset } from "@/services/auth";

type AuthMode = "login" | "signup" | "reset";

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn, signUp, isAuthenticated } = useAuth();

  const initialTab = searchParams.get("tab") === "signup" ? "signup" : "login";
  const rawRedirect = searchParams.get("redirect") || "/dashboard";
  const redirectTarget =
    rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "/dashboard";

  const [mode, setMode] = useState<AuthMode>(initialTab);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Login fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Sign up fields
  const [signupName, setSignupName] = useState("");
  const [signupRole, setSignupRole] = useState("Student");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPw, setSignupPw] = useState("");
  const [showSignupPw, setShowSignupPw] = useState(false);

  // Reset fields
  const [resetEmail, setResetEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [resetNewPw, setResetNewPw] = useState("");
  const [resetStage, setResetStage] = useState<"request" | "confirm">("request");

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(redirectTarget);
    }
  }, [isAuthenticated, redirectTarget, router]);

  const strengthLevel =
    signupPw.length >= 12 && /[0-9]/.test(signupPw)
      ? 3
      : signupPw.length >= 8
      ? 2
      : signupPw.length > 0
      ? 1
      : 0;

  const strengthLabel =
    strengthLevel === 3
      ? "Strong password"
      : strengthLevel === 2
      ? "Good"
      : strengthLevel === 1
      ? "Too short"
      : "Use 8+ chars";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      await signIn({ email: loginEmail, password: loginPassword });
      router.push(redirectTarget);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to sign in. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (signupPw.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }
    setSubmitting(true);
    try {
      await signUp({
        name: signupName,
        email: signupEmail,
        password: signupPw,
        role: signupRole,
      });
      router.push(redirectTarget);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to create account. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(resetEmail);
      setSuccessMsg(res.message);
      if (res.reset_token) {
        setResetToken(res.reset_token);
        setResetStage("confirm");
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not request password recovery."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await confirmPasswordReset(resetToken, resetNewPw);
      setSuccessMsg(res.message);
      setResetStage("request");
      setMode("login");
      setLoginEmail(resetEmail);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not reset password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface p-4 text-on-surface sm:p-8">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-[-6rem] top-[-4rem] h-72 w-72 rounded-full bg-royal-blue/15 blur-3xl" />
        <div className="absolute right-[-4rem] bottom-[-4rem] h-72 w-72 rounded-full bg-soft-violet/15 blur-3xl" />
      </div>
      <main className="w-full max-w-md rounded-xl border border-outline-variant/80 bg-surface-container-lowest/90 p-gutter-lg shadow-lg backdrop-blur-sm sm:p-gutter-xl">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <RaiseLogo />
            <div className="flex flex-col">
              <span className="font-headline text-title-md text-on-surface">RAISE</span>
              <span className="text-label-sm text-on-surface-variant">Evidence-First Discovery.</span>
            </div>
          </Link>
          <ThemeToggle />
        </div>

        <div className="flex flex-col gap-gutter-md">

          {/* Mode Switcher Tabs: Sign In / Sign Up / Reset */}
          <div
            className="grid grid-cols-3 gap-1 rounded bg-surface-container-low p-1"
            role="tablist"
            aria-label="Authentication mode"
          >
            {(
              [
                { id: "login", label: "Sign in" },
                { id: "signup", label: "Sign up" },
                { id: "reset", label: "Reset" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mode === tab.id}
                onClick={() => {
                  setMode(tab.id);
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={cn(
                  "rounded px-2 py-1.5 font-label text-label-md text-on-surface transition-colors",
                  mode === tab.id
                    ? "bg-surface-container-lowest shadow-sm"
                    : "hover:bg-surface-container-lowest/60"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded bg-error-container p-3 text-body-sm text-on-error-container"
            >
              <AlertCircle
                className="h-[18px] w-[18px] shrink-0"
                aria-hidden="true"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2 rounded bg-emerald-container p-3 text-body-sm text-on-emerald-container">
              <CheckCircle2
                className="h-[18px] w-[18px] shrink-0"
                aria-hidden="true"
              />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Login Form */}
          {mode === "login" && (
            <form
              className="flex flex-col gap-gutter-md"
              onSubmit={(e) => void handleLogin(e)}
            >
              <div>
                <h1 className="font-headline text-headline-md text-on-surface">
                  Sign in
                </h1>
                <p className="mt-1 text-body-sm text-on-surface-variant">
                  Enter your email and password to continue.
                </p>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  Email
                </span>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded border border-outline bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
                />
              </label>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="font-label text-label-md text-on-surface"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("reset");
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="font-label text-label-sm text-secondary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <input
                    id="login-password"
                    type={showLoginPw ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded border border-outline bg-surface-container-lowest py-2 pl-3 pr-10 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPw((prev) => !prev)}
                    aria-label={showLoginPw ? "Hide password" : "Show password"}
                    className="absolute right-2.5 text-on-surface-variant hover:text-on-surface"
                  >
                    {showLoginPw ? (
                      <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                    ) : (
                      <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded bg-primary py-2.5 font-label text-label-lg text-on-primary shadow-sm transition-colors duration-state-change hover:bg-secondary disabled:opacity-60"
              >
                {submitting ? "Signing in..." : "Sign in"}
              </button>
            </form>
          )}

          {/* Sign Up Form */}
          {mode === "signup" && (
            <form
              className="flex flex-col gap-gutter-md"
              onSubmit={(e) => void handleSignup(e)}
            >
              <div>
                <h1 className="font-headline text-headline-md text-on-surface">
                  Create an account
                </h1>
                <p className="mt-1 text-body-sm text-on-surface-variant">
                  Enter your details to continue.
                </p>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  Full Name
                </span>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded border border-outline bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  Role
                </span>
                <select
                  value={signupRole}
                  onChange={(e) => setSignupRole(e.target.value)}
                  className="w-full rounded border border-outline bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
                >
                  <option>Student</option>
                  <option>Teacher</option>
                  <option>Researcher</option>
                  <option>Other</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  Email
                </span>
                <input
                  type="email"
                  required
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full rounded border border-outline bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
                />
              </label>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="signup-password"
                  className="font-label text-label-md text-on-surface"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <input
                    id="signup-password"
                    type={showSignupPw ? "text" : "password"}
                    required
                    minLength={8}
                    value={signupPw}
                    onChange={(e) => setSignupPw(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded border border-outline bg-surface-container-lowest py-2 pl-3 pr-10 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPw((prev) => !prev)}
                    aria-label={showSignupPw ? "Hide password" : "Show password"}
                    className="absolute right-2.5 text-on-surface-variant hover:text-on-surface"
                  >
                    {showSignupPw ? (
                      <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                    ) : (
                      <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex max-w-[140px] flex-1 gap-1">
                    {[1, 2, 3].map((step) => (
                      <span
                        key={step}
                        className={cn(
                          "h-1 flex-1 rounded-full",
                          strengthLevel >= step
                            ? strengthLevel === 3
                              ? "bg-vibrant-emerald"
                              : strengthLevel === 2
                              ? "bg-vibrant-amber"
                              : "bg-vibrant-rose"
                            : "bg-surface-container"
                        )}
                      />
                    ))}
                  </div>
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {strengthLabel}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded bg-primary py-2.5 font-label text-label-lg text-on-primary shadow-sm transition-colors duration-state-change hover:bg-secondary disabled:opacity-60"
              >
                {submitting ? "Creating account..." : "Create account"}
              </button>
            </form>
          )}

          {/* Forgot / Reset Password Form */}
          {mode === "reset" && (
            <form
              className="flex flex-col gap-gutter-md"
              onSubmit={(e) =>
                resetStage === "request"
                  ? void handleResetRequest(e)
                  : void handleResetConfirm(e)
              }
            >
              <div>
                <h1 className="font-headline text-headline-md text-on-surface">
                  Reset your password
                </h1>
                <p className="mt-1 text-body-sm text-on-surface-variant">
                  {resetStage === "request"
                    ? "Enter your email to reset your password."
                    : "Enter your new password to complete recovery."}
                </p>
              </div>

              {resetStage === "request" ? (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface">
                    Email
                  </span>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded border border-outline bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
                  />
                </label>
              ) : (
                <>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface">
                      Reset code
                    </span>
                    <input
                      type="text"
                      required
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      className="w-full rounded border border-outline bg-surface-container-lowest px-3 py-2 font-mono text-mono-sm text-on-surface focus:border-royal-blue focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface">
                      New Password
                    </span>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={resetNewPw}
                      onChange={(e) => setResetNewPw(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full rounded border border-outline bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface focus:border-royal-blue focus:outline-none"
                    />
                  </label>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded bg-primary py-2.5 font-label text-label-lg text-on-primary shadow-sm transition-colors duration-state-change hover:bg-secondary disabled:opacity-60"
              >
                {submitting
                  ? "Submitting..."
                  : resetStage === "request"
                  ? "Send reset link"
                  : "Update Password"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setResetStage("request");
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className="text-center font-label text-label-md text-secondary hover:underline"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default function AuthenticationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface text-body-md text-on-surface-variant">
          Loading authentication...
        </div>
      }
    >
      <AuthPageContent />
    </Suspense>
  );
}
