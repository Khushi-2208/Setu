"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, CloudFog, KeyRound, Mail, RefreshCw, ShieldCheck } from "lucide-react";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"form" | "confirm">("form");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isSignup = mode === "signup";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(isSignup ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isSignup
            ? { name: name.trim(), email: email.trim(), password }
            : { email: email.trim(), password }
        ),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        requiresConfirmation?: boolean;
      };

      if (!res.ok) {
        const msg = data.error || "Authentication failed";
        if (/not confirmed/i.test(msg)) {
          setStep("confirm");
          setSuccess("Your email needs verification. Enter the 6-digit code sent by AWS Cognito.");
          return;
        }
        throw new Error(msg);
      }

      if (data.requiresConfirmation) {
        setStep("confirm");
        setSuccess(data.message || "Account created! Check your email for the verification code.");
        return;
      }

      setSuccess(data.message || (isSignup ? "Account created!" : "Signed in!"));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("setu-auth-changed"));
      }
      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 350);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/auth/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          code: code.trim(),
          password: password || undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        autoLoggedIn?: boolean;
      };
      if (!res.ok) {
        throw new Error(data.error || "Verification failed");
      }

      setSuccess(data.message || "Email verified!");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("setu-auth-changed"));
      }
      setTimeout(() => {
        router.push(data.autoLoggedIn ? "/dashboard" : "/login");
        router.refresh();
      }, 450);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid verification code");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendCode() {
    setResending(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/auth/confirm", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) throw new Error(data.error || "Could not resend code");
      setSuccess(data.message || "Verification code resent!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend code");
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="relative mx-auto max-w-md py-8">
      <div
        aria-hidden="true"
        className="setu-orb-float pointer-events-none -left-16 top-4 absolute h-44 w-44 rounded-full bg-sky-300/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="setu-orb-float-slow pointer-events-none -right-12 bottom-6 absolute h-48 w-48 rounded-full bg-indigo-300/25 blur-3xl"
      />

      <div className="setu-fade-up relative overflow-hidden rounded-[2rem] border border-sky-200/70 bg-white/90 p-8 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-indigo-500 to-cyan-400" />

        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/25">
            {step === "confirm" ? <KeyRound className="h-6 w-6" /> : <CloudFog className="h-6 w-6" />}
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {step === "confirm"
                ? "Verify your email"
                : isSignup
                  ? "Create your Setu account"
                  : "Welcome back to Setu"}
            </h1>
            <p className="text-xs text-slate-500">
              {step === "confirm"
                ? "Enter the 6-digit AWS Cognito code sent to your inbox."
                : "Secured with AWS Cognito · Opens your live Fog Copilot dashboard."}
            </p>
          </div>
        </div>

        {step === "form" ? (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {isSignup && (
              <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
                Full name
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
                  required
                />
              </label>
            )}
            <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
                required
              />
            </label>
            <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSignup ? "Min 8 chars (upper, lower, number, symbol)" : "Enter your password"}
                minLength={isSignup ? 8 : 6}
                className="w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
                required
              />
            </label>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-600/20 transition-all hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-60"
            >
              <span>{loading ? "Connecting to AWS Cognito..." : isSignup ? "Create account" : "Sign in to dashboard"}</span>
              {!loading && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirm} className="mt-6 space-y-4">
            <div className="flex items-center gap-2 rounded-xl bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900">
              <Mail className="h-4 w-4 shrink-0 text-sky-600" />
              <span>Code sent to <strong>{email}</strong></span>
            </div>
            <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
              Verification code
              <input
                type="text"
                inputMode="numeric"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.35em] text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100"
                required
              />
            </label>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}
            {success && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify & open dashboard"}
            </button>

            <button
              type="button"
              onClick={handleResendCode}
              disabled={resending}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
              {resending ? "Sending..." : "Resend verification code"}
            </button>
          </form>
        )}

        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Authenticated via <strong>AWS Cognito</strong> (`USER_PASSWORD_AUTH` + HTTP-only signed session cookie).</span>
        </div>

        <p className="mt-5 text-center text-xs text-slate-600">
          {isSignup ? (
            <>
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-sky-700 hover:underline">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New to Setu?{" "}
              <Link href="/signup" className="font-semibold text-sky-700 hover:underline">
                Create an account
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
