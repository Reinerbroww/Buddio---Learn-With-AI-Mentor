"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Sparkles,
  Loader2,
  Map,
  RefreshCw,
  BookOpen,
  Clock,
  Target,
  ChevronDown,
  ChevronRight,
  Check,
  ArrowLeft,
  AlertCircle,
  X,
  PartyPopper,
  Plus,
} from "lucide-react";
import api, { ApiError } from "@/services/api";
import { useLanguage } from "@/context/LanguageContext";
import { ConfirmDialog } from "@/components/ui/Dialog";
import type { Topic, Roadmap, RoadmapStep } from "@/lib/types";

function difficultyStyle(difficulty: string | null | undefined, t: (k: string) => string) {
  if (!difficulty) return null;
  const lower = difficulty.toLowerCase();
  if (lower.includes("mudah") || lower.includes("easy")) {
    return { label: t("roadmap.easy"), className: "bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20" };
  }
  if (lower.includes("sedang") || lower.includes("medium") || lower.includes("menengah")) {
    return { label: t("roadmap.medium"), className: "bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20" };
  }
  if (lower.includes("sulit") || lower.includes("hard") || lower.includes("sukar")) {
    return { label: t("roadmap.hard"), className: "bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/20" };
  }
  return { label: difficulty, className: "bg-slate-50 dark:bg-[#0f172a] text-slate-600 dark:text-slate-400 border-slate-100 dark:border-[#334155]" };
}

const card = "bg-[#FCFAF4] dark:bg-[#172033] border border-slate-100 dark:border-[#334155] rounded-2xl";

function RoadmapPageContent() {
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const topicParam = searchParams.get("topic");
  const autoGenerate = searchParams.get("generate") === "1";
  const selectedTopicId = topicParam && !Number.isNaN(Number(topicParam)) ? Number(topicParam) : null;

  const [topics, setTopics] = useState<Topic[]>([]);
  const [topicsLoading, setTopicsLoading] = useState(true);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [roadmapMissing, setRoadmapMissing] = useState(false);
  const [loadedTopicId, setLoadedTopicId] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [pendingSteps, setPendingSteps] = useState<Set<number>>(new Set());
  const [confirmRegen, setConfirmRegen] = useState(false);
  const timerRef = useRef<number | null>(null);
  const autoTriggeredRef = useRef<number | null>(null);

  const loadTopics = useCallback(() => {
    api
      .get<Topic[]>("/topics")
      .then((data) => setTopics(data))
      .catch((err) => setError(err instanceof ApiError ? err.message : t("roadmap.loadTopicsFail")))
      .finally(() => setTopicsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadRoadmap = useCallback((topicId: number) => {
    api
      .get<Roadmap>(`/roadmaps/topic/${topicId}`)
      .then((data) => {
        setRoadmap(data);
        setRoadmapMissing(false);
        setLoadedTopicId(topicId);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          setRoadmap(null);
          setRoadmapMissing(true);
          setLoadedTopicId(topicId);
        } else if (err instanceof ApiError && err.status === 429) {
          setQuotaExceeded(true);
          setError(err.message);
          setRoadmapMissing(true);
          setLoadedTopicId(topicId);
        } else {
          setError(err instanceof ApiError ? err.message : t("roadmap.loadRoadmapFail"));
          setLoadedTopicId(topicId);
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadTopics();
  }, [loadTopics]);

  useEffect(() => {
    if (selectedTopicId != null) loadRoadmap(selectedTopicId);
  }, [selectedTopicId, loadRoadmap]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const selectTopic = useCallback(
    (topicId: number | null) => {
      setError(null);
      setExpanded(new Set());
      router.replace(topicId == null ? "/dashboard/roadmap" : `/dashboard/roadmap?topic=${topicId}`);
    },
    [router]
  );

  const startGenerate = useCallback(
    async (regenerate: boolean) => {
      if (selectedTopicId == null) return;
      setConfirmRegen(false);
      setError(null);
      setQuotaExceeded(false);
      setGenerating(true);
      setProgress(8);
      timerRef.current = window.setInterval(() => {
        setProgress((p) => Math.min(p + Math.floor(Math.random() * 12) + 3, 92));
      }, 400);
      try {
        const data = await api.post<Roadmap>("/roadmaps/generate", {
          topic_id: selectedTopicId,
          ...(regenerate ? { regenerate: true } : {}),
        });
        setProgress(100);
        setRoadmap(data);
        setRoadmapMissing(false);
        setExpanded(new Set());
        setTopics((prev) => prev.map((tp) => (tp.id === selectedTopicId ? { ...tp, has_roadmap: true } : tp)));
      } catch (err) {
        if (err instanceof ApiError && err.status === 429) {
          setQuotaExceeded(true);
          setError(err.message);
        } else {
          setError(err instanceof ApiError ? err.message : t("roadmap.createFail"));
        }
      } finally {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        window.setTimeout(() => {
          setGenerating(false);
          setProgress(0);
        }, 500);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedTopicId]
  );

  // Arriving from "Create topic": build the roadmap right away instead of making the user click again.
  const roadmapLoadedForTopic = selectedTopicId != null && loadedTopicId === selectedTopicId;
  useEffect(() => {
    if (!autoGenerate || selectedTopicId == null || !roadmapLoadedForTopic) return;
    if (autoTriggeredRef.current === selectedTopicId) return;
    autoTriggeredRef.current = selectedTopicId;
    router.replace(`/dashboard/roadmap?topic=${selectedTopicId}`);
    if (roadmapMissing && !quotaExceeded) {
      // Defer so state updates happen outside the effect body.
      window.setTimeout(() => startGenerate(false), 0);
    }
  }, [autoGenerate, selectedTopicId, roadmapLoadedForTopic, roadmapMissing, quotaExceeded, router, startGenerate]);

  // Optimistic toggle: update immediately, roll back if the server disagrees.
  const toggleStep = useCallback(
    async (step: RoadmapStep) => {
      if (pendingSteps.has(step.id)) return;
      const nextCompleted = !step.completed;
      setError(null);
      setPendingSteps((prev) => new Set(prev).add(step.id));
      setRoadmap((prev) =>
        prev ? { ...prev, steps: prev.steps.map((s) => (s.id === step.id ? { ...s, completed: nextCompleted } : s)) } : prev
      );
      try {
        const res = await api.patch<{ step_id: number; completed: boolean; completion_percentage: number }>(
          `/roadmaps/steps/${step.id}`,
          { completed: nextCompleted }
        );
        setRoadmap((prev) =>
          prev
            ? {
                ...prev,
                completion_percentage: res.completion_percentage,
                steps: prev.steps.map((s) => (s.id === step.id ? { ...s, completed: res.completed } : s)),
              }
            : prev
        );
      } catch (err) {
        setRoadmap((prev) =>
          prev ? { ...prev, steps: prev.steps.map((s) => (s.id === step.id ? { ...s, completed: step.completed } : s)) } : prev
        );
        setError(err instanceof ApiError ? err.message : t("roadmap.updateFail"));
      } finally {
        setPendingSteps((prev) => {
          const next = new Set(prev);
          next.delete(step.id);
          return next;
        });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pendingSteps]
  );

  const toggleExpand = (stepId: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(stepId)) next.delete(stepId);
      else next.add(stepId);
      return next;
    });
  };

  const topic = selectedTopicId != null ? topics.find((tp) => tp.id === selectedTopicId) : undefined;
  const showRoadmapLoading = selectedTopicId != null && !roadmapLoadedForTopic;
  const showRoadmapMissing = roadmapLoadedForTopic && roadmapMissing;

  const sortedSteps = roadmap ? [...roadmap.steps].sort((a, b) => a.order_number - b.order_number) : [];
  const nextStep = sortedSteps.find((s) => !s.completed);
  const doneCount = sortedSteps.filter((s) => s.completed).length;
  const difficulty = roadmap ? difficultyStyle(roadmap.difficulty, t) : null;

  const askMentor = (step: RoadmapStep) => {
    const queryPrompt = t("roadmap.askPrompt", { step: step.title, topic: topic?.title ?? "" });
    router.push(`/dashboard/mentor?topic=${selectedTopicId}&prompt=${encodeURIComponent(queryPrompt)}`);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-8 space-y-6">
      {/* Topic switcher — always visible once a topic is chosen */}
      {selectedTopicId != null && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => selectTopic(null)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> {t("roadmap.allTopics")}
          </button>
          {topics.length > 1 && (
            <div className="relative">
              <label htmlFor="topic-switch" className="sr-only">
                {t("roadmap.switchTopic")}
              </label>
              <select
                id="topic-switch"
                value={selectedTopicId}
                onChange={(e) => selectTopic(Number(e.target.value))}
                disabled={generating}
                className="appearance-none max-w-[60vw] sm:max-w-xs truncate pl-3 pr-9 py-2 text-sm font-medium bg-white dark:bg-[#172033] border border-slate-200 dark:border-[#334155] rounded-xl outline-none focus:border-[#4F8EF7] focus:ring-4 focus:ring-[#4F8EF7]/15 text-slate-800 dark:text-slate-200"
              >
                {topics.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 text-sm bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl px-4 py-3"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError(null)} aria-label={t("roadmap.dismiss")} className="shrink-0 -m-1 p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-500/20">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {selectedTopicId == null ? (
        /* ── Topic list ───────────────────────────── */
        <div className={`${card} p-5 sm:p-8`}>
          <div className="flex items-center gap-2 mb-1.5">
            <Map className="w-5 h-5 text-[#4F8EF7]" />
            <h2 className="font-bold text-slate-900 dark:text-slate-100 text-base">{t("roadmap.pickTopic")}</h2>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">{t("roadmap.pickTopicDesc")}</p>
          {topicsLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-6 h-6 text-[#4F8EF7] animate-spin" />
            </div>
          ) : topics.length === 0 ? (
            <div className="text-center py-6 space-y-4">
              <p className="text-sm text-slate-500 dark:text-slate-400">{t("roadmap.noTopics")}</p>
              <Link
                href="/dashboard/topik"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#4F8EF7] hover:bg-[#3B76E6] text-white text-sm font-semibold rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4" /> {t("dashboard.topic")}
              </Link>
            </div>
          ) : (
            <ul className="space-y-2">
              {topics.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => selectTopic(item.id)}
                    className="w-full flex items-center gap-3 px-4 py-3.5 bg-white/60 dark:bg-[#0f172a] hover:bg-slate-50 dark:hover:bg-[#1e293b] border border-slate-100 dark:border-[#334155] hover:border-slate-300 dark:hover:border-slate-500 rounded-xl transition-colors text-left group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{item.title}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 max-w-40 bg-slate-100 dark:bg-[#334155] rounded-full overflow-hidden">
                          <div className="h-full bg-[#4F8EF7] rounded-full" style={{ width: `${item.progress_percentage}%` }} />
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {item.has_roadmap ? `${item.progress_percentage}%` : t("roadmap.noRoadmapBadge")}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-600 shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : showRoadmapLoading || (autoGenerate && showRoadmapMissing && !quotaExceeded && !error) ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 text-[#4F8EF7] animate-spin" />
        </div>
      ) : showRoadmapMissing ? (
        /* ── No roadmap yet ───────────────────────── */
        <div className={`${card} p-8 sm:p-12 flex flex-col items-center text-center gap-6`}>
          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-[#4F8EF7]/10">
            <Map className="w-8 h-8 text-[#4F8EF7]" />
          </div>
          <div className="space-y-2 max-w-md">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t("roadmap.noRoadmapTitle")}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {t("roadmap.noRoadmapDesc", { topic: topic?.title ?? "" })}
            </p>
          </div>
          <button
            onClick={() => startGenerate(false)}
            disabled={generating || quotaExceeded}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#4F8EF7] hover:bg-[#3B76E6] text-white font-semibold text-sm rounded-xl shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-4 h-4" />
            {t("roadmap.createRoadmap")}
          </button>
          {quotaExceeded && <p className="text-sm text-rose-600 dark:text-rose-400">{t("roadmap.quotaRoadmapExhausted")}</p>}
        </div>
      ) : roadmap ? (
        <>
          {/* ── Roadmap summary ─────────────────────── */}
          <section className={`${card} p-5 sm:p-8 space-y-5`}>
            <div className="flex flex-wrap items-center gap-2">
              {roadmap.mode === "mock" && (
                <span className="inline-flex items-center px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20 rounded-full">
                  {t("roadmap.demoMode")}
                </span>
              )}
              {difficulty && (
                <span className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${difficulty.className}`}>
                  {difficulty.label}
                </span>
              )}
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">{roadmap.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-500 dark:text-slate-400">
                {roadmap.estimated_hours != null && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#4F8EF7]" />
                    {t("roadmap.estimated", { hours: roadmap.estimated_hours })}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-[#4F8EF7]" />
                  {doneCount}/{sortedSteps.length} · {t("roadmap.steps", { count: sortedSteps.length })}
                </span>
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center text-sm font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                <span>{t("roadmap.roadmapProgress")}</span>
                <span className="text-slate-900 dark:text-slate-100 font-bold">{roadmap.completion_percentage}%</span>
              </div>
              <div
                className="h-2.5 w-full bg-slate-100 dark:bg-[#334155] rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={roadmap.completion_percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={t("roadmap.roadmapProgress")}
              >
                <div className="h-full bg-[#4F8EF7] rounded-full transition-all duration-500" style={{ width: `${roadmap.completion_percentage}%` }} />
              </div>
            </div>

            {/* Primary next action */}
            {nextStep ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl bg-[#4F8EF7]/5 dark:bg-[#4F8EF7]/10 border border-[#4F8EF7]/20 p-4">
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#3B76E6] dark:text-[#93c5fd]">{t("roadmap.upNext")}</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {t("roadmap.step", { n: nextStep.order_number })} · {nextStep.title}
                  </p>
                </div>
                {nextStep.lesson_id ? (
                  <Link
                    href={`/dashboard/materi/${nextStep.lesson_id}`}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#4F8EF7] hover:bg-[#3B76E6] text-white text-sm font-semibold rounded-xl transition-colors shrink-0"
                  >
                    <BookOpen className="w-4 h-4" />
                    {doneCount > 0 ? t("roadmap.continueStep") : t("roadmap.start")}
                  </Link>
                ) : null}
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 p-4 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                <PartyPopper className="w-5 h-5 shrink-0" /> {t("roadmap.allDone")}
              </div>
            )}
          </section>

          {/* ── Steps ───────────────────────────────── */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{t("roadmap.learningSteps")}</h3>
            <ol className="space-y-3">
              {sortedSteps.map((step) => {
                const isExpanded = expanded.has(step.id);
                const isNext = nextStep?.id === step.id;
                const pending = pendingSteps.has(step.id);
                return (
                  <li
                    key={step.id}
                    className={`${card} overflow-hidden ${isNext ? "ring-2 ring-[#4F8EF7]/40 border-transparent" : ""}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4">
                      <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                        <button
                          onClick={() => toggleStep(step)}
                          disabled={pending}
                          aria-pressed={step.completed}
                          aria-label={step.completed ? t("roadmap.markNotDone") : t("roadmap.markDone")}
                          title={step.completed ? t("roadmap.markNotDone") : t("roadmap.markDone")}
                          className={`shrink-0 mt-0.5 sm:mt-0 w-7 h-7 rounded-full border-2 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4F8EF7]/25 ${
                            step.completed
                              ? "bg-[#22C55E] border-[#22C55E]"
                              : "border-slate-300 dark:border-slate-500 hover:border-[#4F8EF7] bg-white dark:bg-transparent"
                          }`}
                        >
                          {step.completed && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                        </button>
                        <button
                          onClick={() => toggleExpand(step.id)}
                          aria-expanded={isExpanded}
                          className="flex-1 min-w-0 text-left group"
                        >
                          <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide flex items-center gap-2">
                            {t("roadmap.step", { n: step.order_number })}
                            {isNext && (
                              <span className="normal-case tracking-normal text-[11px] font-semibold text-[#3B76E6] dark:text-[#93c5fd] bg-[#4F8EF7]/10 px-2 py-0.5 rounded-full">
                                {t("roadmap.upNext")}
                              </span>
                            )}
                          </p>
                          <p
                            className={`text-sm sm:text-base font-semibold leading-snug ${
                              step.completed ? "text-slate-400 dark:text-slate-500 line-through" : "text-slate-900 dark:text-slate-100"
                            }`}
                          >
                            {step.title}
                          </p>
                        </button>
                        <button
                          onClick={() => toggleExpand(step.id)}
                          aria-expanded={isExpanded}
                          aria-label={isExpanded ? t("roadmap.closeDesc") : t("roadmap.openDesc")}
                          className="shrink-0 sm:hidden p-1.5 -mr-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#334155]"
                        >
                          <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 pl-10 sm:pl-0 shrink-0">
                        {step.lesson_id && (
                          <Link
                            href={`/dashboard/materi/${step.lesson_id}`}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                              isNext
                                ? "text-white bg-[#4F8EF7] hover:bg-[#3B76E6]"
                                : "text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-[#0f172a] hover:bg-slate-200 dark:hover:bg-[#334155]"
                            }`}
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            {t("roadmap.openMaterial")}
                          </Link>
                        )}
                        <button
                          onClick={() => askMentor(step)}
                          title={t("roadmap.askMentorTooltip")}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#3B76E6] dark:text-[#93c5fd] bg-[#4F8EF7]/8 hover:bg-[#4F8EF7]/15 border border-[#4F8EF7]/20 rounded-lg transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          {t("roadmap.askMentor")}
                        </button>
                        <button
                          onClick={() => toggleExpand(step.id)}
                          aria-expanded={isExpanded}
                          aria-label={isExpanded ? t("roadmap.closeDesc") : t("roadmap.openDesc")}
                          className="hidden sm:inline-flex p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#334155] hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                        >
                          <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
                        </button>
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="px-4 pb-4 pl-14">
                        {step.description ? (
                          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">{step.description}</p>
                        ) : (
                          <p className="text-sm text-slate-400 dark:text-slate-500 italic">{t("roadmap.noDesc")}</p>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Secondary / destructive action lives at the bottom, behind a confirmation */}
          <div className="flex justify-center pt-2">
            <button
              onClick={() => setConfirmRegen(true)}
              disabled={generating || quotaExceeded}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1e293b] rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className="w-4 h-4" />
              {t("roadmap.generateAgain")}
            </button>
          </div>
        </>
      ) : null}

      <ConfirmDialog
        open={confirmRegen}
        title={t("roadmap.regenConfirmTitle")}
        description={t("roadmap.regenConfirmDesc")}
        confirmLabel={t("roadmap.regenConfirmBtn")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => startGenerate(true)}
        onCancel={() => setConfirmRegen(false)}
      />

      {generating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="status" aria-live="polite">
          <div className="absolute inset-0 bg-slate-950/40" />
          <div className={`${card} relative shadow-xl p-6 w-full max-w-sm`}>
            <div className="flex items-center gap-2 pb-2">
              <Sparkles className="w-5 h-5 text-[#4F8EF7] animate-pulse" />
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{t("roadmap.generatingTitle")}</h3>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{t("roadmap.generatingDesc")}</p>
            <div className="h-2.5 w-full bg-slate-100 dark:bg-[#334155] rounded-full overflow-hidden">
              <div className="h-full bg-[#4F8EF7] rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-right text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1.5">{progress}%</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RoadmapPage() {
  return (
    <Suspense fallback={null}>
      <RoadmapPageContent />
    </Suspense>
  );
}
