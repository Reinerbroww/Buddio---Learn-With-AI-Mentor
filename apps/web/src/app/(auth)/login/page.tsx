"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, AlertCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/services/api";
import { AuthField } from "@/components/auth/AuthField";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      router.push(user.grade_level ? "/dashboard" : "/onboarding");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError("Incorrect email or password. Please check and try again.");
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Can't reach Buddio right now. Check your connection and try again.");
      }
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FCFAF4] border border-slate-100 rounded-3xl shadow-xl shadow-slate-200/60 p-6 sm:p-8 flex flex-col gap-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Welcome back</h1>
        <p className="text-sm text-slate-500">Sign in to continue your learning.</p>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 text-sm bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate={false}>
        <AuthField
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          required
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
        />
        <AuthField
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full mt-2 py-3 bg-[#4F8EF7] hover:bg-[#3B76E6] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl shadow-sm transition-colors duration-150 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4F8EF7]/30"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="text-center text-sm text-slate-500">
        New to Buddio?{" "}
        <Link href="/register" className="text-[#3B76E6] hover:underline font-semibold">
          Create an account
        </Link>
      </p>
    </div>
  );
}
