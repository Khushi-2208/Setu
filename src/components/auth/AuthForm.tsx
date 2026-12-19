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
      <div className="rounded-lg border border-slate-300/80 bg-white p-7">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-navy text-white">
            <CloudFog className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-lg font-bold text-navy">
              {isSignup ? "Create your Setu account" : "Sign in to Setu"}
            </h1>
            <p className="text-xs text-slate-600">
              Save journeys, get fog alerts, and share live links with family.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {isSignup && (
            <label className="block space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
              Full name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="h-11 w-full rounded-md border border-slate-300 px-3.5 text-sm font-normal text-navy focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                required
              />
            </label>
          )}
          <label className="block space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-md border border-slate-300 px-3.5 text-sm font-normal text-navy focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
              required
            />
          </label>
          <label className="block space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignup ? "Minimum 8 characters" : "Enter your password"}
              minLength={isSignup ? 8 : 6}
              className="h-11 w-full rounded-md border border-slate-300 px-3.5 text-sm font-normal text-navy focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
              required
            />
          </label>

          {error && (
            <div className="rounded-md border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-md border border-teal/30 bg-teal-light px-3.5 py-2.5 text-xs text-teal-dark">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-md bg-navy text-sm font-semibold text-white transition-colors hover:bg-navy-light disabled:opacity-60"
          >
            {loading ? "Please wait..." : isSignup ? "Sign up" : "Sign in"}
          </button>
        </form>

        <div className="mt-5 flex items-center gap-2 rounded-md border border-slate-200 bg-paper/70 px-3.5 py-2.5 text-xs text-slate-600">
          <ShieldCheck className="h-4 w-4 shrink-0 text-teal" />
          <span>
            Powered by <strong>AWS Cognito</strong> when configured; automatically falls back to local demo session if Cognito env vars are unset.
          </span>
        </div>

        <p className="mt-5 text-center text-xs text-slate-600">
          {isSignup ? (
            <>
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-teal hover:underline">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New to Setu?{" "}
              <Link href="/signup" className="font-semibold text-teal hover:underline">
                Create an account
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
