"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CloudFog, ShieldCheck } from "lucide-react";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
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
          isSignup ? { name: name.trim(), email: email.trim(), password } : { email: email.trim(), password }
        ),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        requiresConfirmation?: boolean;
      };
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      setSuccess(data.message || (isSignup ? "Account created!" : "Welcome back!"));
      if (!data.requiresConfirmation) {
        setTimeout(() => {
          router.push("/");
          router.refresh();
        }, 400);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-3xl border border-sky-100 bg-white/95 p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-100 to-indigo-100 text-sky-700 ring-1 ring-sky-200">
            <CloudFog className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {isSignup ? "Create your Setu account" : "Sign in to Setu"}
            </h1>
            <p className="text-xs text-slate-500">
              Save journeys, get fog alerts, and share live links with family.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {isSignup && (
            <label className="block space-y-1 text-xs font-semibold text-slate-700">
              Full name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                required
              />
            </label>
          )}
          <label className="block space-y-1 text-xs font-semibold text-slate-700">
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              required
            />
          </label>
          <label className="block space-y-1 text-xs font-semibold text-slate-700">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignup ? "Minimum 8 characters" : "Enter your password"}
              minLength={isSignup ? 8 : 6}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              required
            />
          </label>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-sky-700 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60"
          >
            {loading ? "Please wait..." : isSignup ? "Sign up" : "Sign in"}
          </button>
        </form>

        <div className="mt-5 flex items-center gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Powered by <strong>AWS Cognito</strong> when configured; automatically falls back to local demo session if Cognito env vars are unset.
          </span>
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
