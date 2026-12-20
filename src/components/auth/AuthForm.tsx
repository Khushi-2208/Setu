"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeProvider";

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
      }, 300);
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
    <div className="fog-starfield relative flex min-h-screen flex-col bg-[#07111F] text-[#F7FAFC]">
      {/* Subtle drifting mist accents */}
      <div
        aria-hidden="true"
        className="setu-mist-sweep pointer-events-none fixed bottom-10 left-0 h-56 w-[140%] rounded-full bg-gradient-to-r from-transparent via-[#25AFA5]/[0.07] to-transparent blur-3xl"
      />
      <div
        aria-hidden="true"
        className="setu-orb-float-slow pointer-events-none fixed -right-24 top-16 h-72 w-72 rounded-full bg-[#DCEAF4]/[0.05] blur-3xl"
      />

      {/* Minimal matching header */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandLogo className="h-9 w-9" />
          <div className="leading-none">
            <div className="text-sm font-bold text-white sm:text-base">Setu</div>
            <div className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-[#DCEAF4]/60">
              Travel Companion
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-[#DCEAF4] transition hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Centered auth card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-16 pt-4">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#0E1C2F]/90 p-7 shadow-[0_24px_70px_rgba(0,0,0,0.35)] backdrop-blur-xl sm:p-8"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#25AFA5]/35 bg-[#25AFA5]/15 text-[#25AFA5]">
              {step === "confirm" ? <KeyRound className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                {step === "confirm"
                  ? "Verify your email"
                  : isSignup
                    ? "Create your account"
                    : "Sign in to your account"}
              </h1>
              <p className="mt-0.5 text-xs text-[#DCEAF4]/65">
                {step === "confirm"
                  ? "Enter the 6-digit AWS Cognito code sent to your inbox."
                  : "Sign in to open your saved journeys and live tools."}
              </p>
            </div>
          </div>

          {step === "form" ? (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {isSignup && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#DCEAF4]/80">
                    Full name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#DCEAF4]/45" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full rounded-xl border border-white/15 bg-[#07111F]/80 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-[#DCEAF4]/40 focus:border-[#25AFA5] focus:outline-none focus:ring-2 focus:ring-[#25AFA5]/20"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#DCEAF4]/80">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#DCEAF4]/45" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/15 bg-[#07111F]/80 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-[#DCEAF4]/40 focus:border-[#25AFA5] focus:outline-none focus:ring-2 focus:ring-[#25AFA5]/20"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#DCEAF4]/80">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#DCEAF4]/45" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      isSignup
                        ? "Min 8 chars (upper, lower, number, symbol)"
                        : "Enter your password"
                    }
                    minLength={isSignup ? 8 : 6}
                    className="w-full rounded-xl border border-white/15 bg-[#07111F]/80 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-[#DCEAF4]/40 focus:border-[#25AFA5] focus:outline-none focus:ring-2 focus:ring-[#25AFA5]/20"
                    required
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
                  {error}
                </div>
              )}

              {success && (
                <div className="flex items-center gap-2 rounded-xl border border-[#25AFA5]/35 bg-[#25AFA5]/10 px-3.5 py-2.5 text-xs font-medium text-[#25AFA5]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25AFA5] py-3 text-sm font-bold text-[#07111F] shadow-lg shadow-[#25AFA5]/20 transition hover:-translate-y-0.5 hover:bg-[#2dc7bc] disabled:opacity-60"
              >
                <span>
                  {loading
                    ? "Connecting to AWS Cognito..."
                    : isSignup
                      ? "Create account"
                      : "Sign in to Dashboard"}
                </span>
                {!loading && (
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirm} className="mt-6 space-y-4">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-[#DCEAF4]">
                <Mail className="h-4 w-4 shrink-0 text-[#25AFA5]" />
                <span>
                  Code sent to <strong className="text-white">{email}</strong>
                </span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#DCEAF4]/80">
                  Verification code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-xl border border-white/15 bg-[#07111F]/80 px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.35em] text-white focus:border-[#25AFA5] focus:outline-none focus:ring-2 focus:ring-[#25AFA5]/20"
                  required
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-xl border border-[#25AFA5]/35 bg-[#25AFA5]/10 px-3.5 py-2.5 text-xs font-medium text-[#25AFA5]">
                  {success}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#25AFA5] py-3 text-sm font-bold text-[#07111F] transition hover:bg-[#2dc7bc] disabled:opacity-60"
              >
                {loading ? "Verifying..." : "Verify & open dashboard"}
              </button>

              <button
                type="button"
                onClick={handleResendCode}
                disabled={resending}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] py-2.5 text-xs font-semibold text-[#DCEAF4] hover:bg-white/10"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
                {resending ? "Sending..." : "Resend verification code"}
              </button>
            </form>
          )}

          <div className="mt-5 flex items-center gap-2 rounded-2xl border border-[#25AFA5]/20 bg-[#25AFA5]/[0.07] px-3.5 py-2.5 text-xs text-[#DCEAF4]/85">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#25AFA5]" />
            <span>
              Protected by <strong className="text-white">AWS Cognito</strong> &amp; signed HTTP-only session cookies.
            </span>
          </div>

          <p className="mt-5 text-center text-xs text-[#DCEAF4]/70">
            {isSignup ? (
              <>
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-[#25AFA5] hover:underline">
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New to Setu?{" "}
                <Link href="/signup" className="font-semibold text-[#25AFA5] hover:underline">
                  Create an account
                </Link>
              </>
            )}
          </p>
        </motion.div>
      </main>
    </div>
  );
}
