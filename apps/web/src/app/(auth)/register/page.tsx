"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, AlertCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/services/api";
import { AuthField } from "@/components/auth/AuthField";

const MIN_PASSWORD = 6;

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState({ password: false, confirm: false });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordError =
    touched.password && password.length > 0 && password.length < MIN_PASSWORD
      ? `Use at least ${MIN_PASSWORD} characters.`
      : null;
  const confirmError = touched.confirm && confirm.length > 0 && confirm !== password ? "Passwords don't match." : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setTouched({ password: true, confirm: true });

    if (password.length < MIN_PASSWORD || password !== confirm) return;

    setSubmitting(true);
    try {
      const user = await register({
        email: email.trim(),
        password,
        full_name: fullName.trim() || undefined,
      });
      router.push(user.grade_level ? "/dashboard" : "/onboarding");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Can't reach Buddio right now. Check your connection and try again."
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FCFAF4] border border-slate-100 rounded-3xl shadow-xl shadow-slate-200/60 p-6 sm:p-8 flex flex-col gap-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Create your account</h1>
        <p className="text-sm text-slate-500">It takes less than a minute. No credit card needed.</p>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 text-sm bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <AuthField
          label="Full name"
          optional
          name="name"
          autoComplete="name"
          autoFocus
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="What should Buddio call you?"
        />
        <AuthField
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
        />
        <AuthField
          label="Password"
          type="password"
          name="new-password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={() => setTouched((s) => ({ ...s, password: true }))}
          hint={`At least ${MIN_PASSWORD} characters.`}
          error={passwordError}
        />
        <AuthField
          label="Confirm password"
          type="password"
          name="confirm-password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            if (e.target.value.length >= password.length) setTouched((s) => ({ ...s, confirm: true }));
          }}
          onBlur={() => setTouched((s) => ({ ...s, confirm: true }))}
          error={confirmError}
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full mt-2 py-3 bg-[#4F8EF7] hover:bg-[#3B76E6] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl shadow-sm transition-colors duration-150 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4F8EF7]/30"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="text-[#3B76E6] hover:underline font-semibold">
          Sign in
        </Link>
      </p>
    </div>
  );
}
