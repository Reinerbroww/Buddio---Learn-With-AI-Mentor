"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Compass,
  Zap,
  FlaskConical,
  Dna,
  Languages,
  Code,
  Layers,
  Brain,
  ArrowRight,
  Sparkles,
  X,
  Loader2,
  AlertCircle,
} from "lucide-react";
import api, { ApiError } from "@/services/api";
import type { Topic } from "@/lib/types";
import { useLanguage } from "@/context/LanguageContext";

const POPULAR_TOPICS = [
  { name: "Matematika", icon: Compass },
  { name: "Fisika", icon: Zap },
  { name: "Kimia", icon: FlaskConical },
  { name: "Biologi", icon: Dna },
  { name: "Bahasa Inggris", icon: Languages },
  { name: "Pemrograman", icon: Code },
  { name: "UI/UX", icon: Layers },
  { name: "Machine Learning", icon: Brain },
];

export default function PilihTopikPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [topicName, setTopicName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = topicName.trim();
  const canSubmit = trimmed.length > 0 && !creating;

  const handleCreateTopic = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canSubmit) return;
    setCreating(true);
    setError(null);
    try {
      const topic = await api.post<Topic>("/topics", { title: trimmed });
      // Land on the roadmap and build it automatically.
      router.push(`/dashboard/roadmap?topic=${topic.id}&generate=1`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("topik.createFail"));
      setCreating(false);
    }
  };

  return (
    <form onSubmit={handleCreateTopic} className="max-w-4xl mx-auto py-4 sm:py-8 space-y-8 sm:space-y-10">
      <div className="text-center space-y-2 max-w-xl mx-auto sm:py-4">
        <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          {t("topik.title")}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{t("topik.subtitle")}</p>
      </div>

      {error && (
        <div
          role="alert"
          className="max-w-2xl mx-auto flex items-start gap-2 text-sm bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl px-4 py-3"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      {/* Topic input — type anything, or pick a suggestion below */}
      <div className="relative max-w-2xl mx-auto">
        <label htmlFor="topic-input" className="sr-only">
          {t("topik.searchPlaceholder")}
        </label>
        <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-slate-400" />
        </span>
        <input
          id="topic-input"
          type="text"
          maxLength={120}
          autoComplete="off"
          value={topicName}
          onChange={(e) => setTopicName(e.target.value)}
          placeholder={t("topik.searchPlaceholder")}
          className="w-full pl-11 pr-12 py-4 text-base bg-white dark:bg-[#172033] border border-slate-200 dark:border-[#334155] focus:border-[#4F8EF7] focus:ring-4 focus:ring-[#4F8EF7]/15 rounded-xl outline-none transition-colors text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
        />
        {topicName && (
          <button
            type="button"
            onClick={() => setTopicName("")}
            aria-label={t("common.close")}
            className="absolute inset-y-0 right-0 w-12 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#4F8EF7]" />
          {t("topik.popularTopics")}
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {POPULAR_TOPICS.map((topic) => {
            const TopicIcon = topic.icon;
            const isSelected = trimmed.toLowerCase() === topic.name.toLowerCase();
            return (
              <button
                type="button"
                key={topic.name}
                onClick={() => setTopicName(topic.name)}
                aria-pressed={isSelected}
                className={`p-4 rounded-xl border-2 text-left flex items-center gap-3 transition-colors group focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4F8EF7]/20 ${
                  isSelected
                    ? "border-[#4F8EF7] bg-[#4F8EF7]/5"
                    : "border-slate-100 dark:border-[#334155] bg-[#FCFAF4] dark:bg-[#172033] hover:border-slate-300 dark:hover:border-slate-500"
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                    isSelected
                      ? "bg-[#4F8EF7] text-white"
                      : "bg-slate-100 dark:bg-[#0f172a] text-slate-500 dark:text-slate-400 group-hover:text-[#4F8EF7]"
                  }`}
                >
                  <TopicIcon className="w-5 h-5" />
                </span>
                <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm leading-tight">{topic.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sticky on phones so the main action is always reachable */}
      <div className="sticky bottom-20 sm:static z-10 sm:pt-2 text-center">
        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-10 py-4 font-semibold text-sm rounded-xl shadow-lg sm:shadow-sm transition-colors bg-[#4F8EF7] hover:bg-[#3B76E6] text-white disabled:bg-slate-200 dark:disabled:bg-[#334155] disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed"
        >
          {creating && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{creating ? t("topik.creatingTopic") : t("topik.createRoadmapBtn")}</span>
          {!creating && <ArrowRight className="w-4 h-4" />}
        </button>
      </div>
    </form>
  );
}
