"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, GraduationCap, Loader2 } from "lucide-react";
import api, { ApiError } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { BuddioLogo } from "@/components/BuddioLogo";

const GRADE_CONFIGS = [
  {
    key: "sd",
    title: "Elementary School (SD)",
    badge: "Grades 1-6",
    desc: "Visual learning with everyday analogies.",
  },
  {
    key: "smp",
    title: "Middle School (SMP)",
    badge: "Grades 7-9",
    desc: "Structured concepts with engaging analogies.",
  },
  {
    key: "sma",
    title: "High School (SMA)",
    badge: "College / SNBT Prep",
    desc: "Analytical, formulas, and targeted practice.",
  },
  {
    key: "mahasiswa",
    title: "University",
    badge: "Academic & Research",
    desc: "Professional language and critical analysis.",
  },
  {
    key: "self_learner",
    title: "Self Learner / Professional",
    badge: "Skills & Career",
    desc: "Practical, industry-oriented, ready to apply.",
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, loading, refreshUser } = useAuth();
  const [selected, setSelected] = useState<string | null>(user?.grade_level ?? null);
  const [goal, setGoal] = useState(user?.learning_goal ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#4F8EF7] animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  const handleFinish = async () => {
    if (!selected) {
      setError("Pick the level that fits you best to continue.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (selected && selected !== user.grade_level) {
        await api.post<{ grade_level: string }>("/onboarding/grade-level", {
          grade_level: selected,
        });
      }
      if (goal.trim() && goal !== user.learning_goal) {
        await api.post<{ goal: string }>("/onboarding/learning-goal", {
          goal: goal.trim(),
        });
      }
      await refreshUser();
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] text-slate-900 flex flex-col relative overflow-hidden">
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-[#FCFAF4]/80 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center">
          <BuddioLogo />
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-8 sm:py-12 relative z-10 flex flex-col gap-8">
        <div className="text-center space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#3B76E6]">Personalize Buddio</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Which education level fits you best?
          </h1>
          <p className="text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
            Buddio will adjust the language, difficulty, and teaching style to match the level you
            choose.
          </p>
        </div>

        {error && (
          <div role="alert" className="text-sm bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-3 text-center">
            {error}
          </div>
        )}

        <div role="radiogroup" aria-label="Education level" className="flex flex-col gap-3">
          {GRADE_CONFIGS.map((g) => {
            const isActive = selected === g.key;
            return (
              <button
                key={g.key}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => {
                  setSelected(g.key);
                  setError(null);
                }}
                className={`w-full text-left p-4 rounded-2xl border-2 transition-colors flex items-center gap-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4F8EF7]/20 ${
                  isActive
                    ? "bg-[#4F8EF7]/5 border-[#4F8EF7]"
                    : "bg-[#FCFAF4] border-slate-100 hover:border-slate-300"
                }`}
              >
                <div
                  className={`h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                    isActive ? "bg-[#4F8EF7] border-[#4F8EF7] text-white" : "border-slate-300 bg-white"
                  }`}
                >
                  {isActive && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-slate-900">{g.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{g.desc}</div>
                </div>
                <div
                  className={`hidden sm:block text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${
                    isActive
                      ? "text-[#4F8EF7] bg-[#4F8EF7]/8"
                      : "text-slate-500 bg-slate-50"
                  }`}
                >
                  {g.badge}
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-[#FCFAF4] border border-slate-100 rounded-2xl p-5 flex flex-col gap-3 shadow-sm">
          <label htmlFor="learning-goal" className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-[#4F8EF7]" /> Your learning goal
            <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            id="learning-goal"
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g. Pass the SNBT, learn Python for data"
            className="w-full px-4 py-3 text-base sm:text-sm bg-white border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#4F8EF7] focus:bg-[#FCFAF4] rounded-xl outline-none transition-all"
          />
        </div>

        <button
          onClick={handleFinish}
          disabled={saving || !selected}
          className="w-full py-3.5 disabled:cursor-not-allowed bg-[#4F8EF7] hover:bg-[#3B76E6] disabled:opacity-60 text-white font-semibold text-sm rounded-xl shadow-sm transition-colors duration-150 flex items-center justify-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {saving ? "Saving…" : "Continue to dashboard"}
        </button>
        {!selected && (
          <p className="-mt-5 text-center text-xs text-slate-500">Choose an education level above to continue. You can change it later in Settings.</p>
        )}
      </main>
    </div>
  );
}
