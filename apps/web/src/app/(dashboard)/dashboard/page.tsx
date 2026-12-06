"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Sparkles, GraduationCap, ArrowRight, Play, Loader2, Flame, Clock, Target, Zap, AlertCircle, RotateCw } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import api, { ApiError } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import type { ProgressStat, Topic } from "@/lib/types";

export default function DashboardPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const router = useRouter();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [stats, setStats] = useState<ProgressStat | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [topicName, setTopicName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const fetchData = useCallback(() => {
    Promise.all([
      api.get<Topic[]>("/topics"),
      api.get<ProgressStat>("/progress/statistics"),
    ])
      .then(([topicList, statData]) => {
        setTopics(topicList);
        setStats(statData);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : t("home.loadFail"));
      })
      .finally(() => setLoading(false));
  }, [t]);

  const loadData = () => {
    setLoading(true);
    setError(null);
    fetchData();
  };

  useEffect(() => {
    fetchData();
    // Fetch once on mount; language changes shouldn't refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicName.trim()) return;
    setCreating(true);
    setModalError(null);
    try {
      const topic = await api.post<Topic>("/topics", { title: topicName.trim() });
      // Go straight to the roadmap and let it build automatically.
      router.push(`/dashboard/roadmap?topic=${topic.id}&generate=1`);
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : t("home.createFail"));
      setCreating(false);
    }
  };

  const openModal = (prefill = "") => {
    setTopicName(prefill);
    setModalError(null);
    setShowModal(true);
  };

  const sorted = [...topics].sort((a, b) => b.progress_percentage - a.progress_percentage);
  const active = sorted[0];
  const others = sorted.slice(1);

  const aiRecommendations = [
    { name: "Algorithms & Programming", reason: "Great for strengthening your mathematical logic foundation.", tag: "Basic Logic" },
    { name: "SNBT Prep: Cognitive Test", reason: "Designed specifically for university admission goals.", tag: "University Exam" },
    { name: "Intro to Data Science", reason: "An ideal next step after data topics.", tag: "Advanced" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 text-[#4F8EF7] animate-spin" />
      </div>
    );
  }

  const name = user?.full_name || user?.email.split("@")[0] || t("home.learner");

  const statCards = [
    { label: t("home.studyHours"), value: stats?.study_hours ?? 0, icon: Clock, color: "#4F8EF7" },
    { label: t("home.activeTopics"), value: stats?.topics ?? 0, icon: Target, color: "#4F8EF7" },
    { label: t("home.streakDays"), value: stats?.streak ?? 0, icon: Flame, color: "#F97316" },
    { label: t("home.avgProgress"), value: `${stats?.completion ?? 0}%`, icon: Zap, color: "#22C55E" },
  ];

  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-8 space-y-8 animate-in fade-in duration-300">
      {error && (
        <div role="alert" className="flex items-center gap-3 text-sm bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={loadData} className="inline-flex items-center gap-1.5 font-semibold hover:underline shrink-0">
            <RotateCw className="w-3.5 h-3.5" /> {t("home.retry")}
          </button>
        </div>
      )}

      {/* Welcome Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 border-b border-slate-100 dark:border-[#334155] pb-6 sm:pb-8">
        <div className="space-y-1.5 min-w-0">
          <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 tracking-tight font-sans break-words">
            {topics.length > 0 ? t("home.hello", { name }) : t("home.helloNew", { name })}
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-sans">
            {topics.length > 0 ? t("home.subtitle") : t("home.subtitleNew")}
          </p>
        </div>

        <div className="shrink-0">
          <button
            onClick={() => openModal()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#4F8EF7] hover:bg-[#3B76E6] text-white font-semibold text-sm rounded-xl shadow-sm transition-colors duration-150 group cursor-pointer"
          >
            <Plus className="w-5 h-5 transition-transform group-hover:rotate-90 duration-300" />
            <span>{t("home.newTopicBtn")}</span>
          </button>
        </div>
      </div>

      {/* Stats Grid — hidden for brand-new learners (all zeros is just noise) */}
      {topics.length > 0 && (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-[#FCFAF4] dark:bg-[#172033] border border-slate-100 dark:border-[#334155] rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${card.color}14`, color: card.color }}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100 leading-tight">{card.value}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">{card.label}</p>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {topics.length > 0 ? (
        <div className="space-y-8 animate-in fade-in duration-300">
          {/* Continue Learning */}
          <div className="space-y-4">
            <h3 className="text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{t("home.continueLearning")}</h3>
            <div className="bg-[#FCFAF4] dark:bg-[#172033] border border-slate-100 dark:border-[#334155] rounded-2xl p-6 shadow-xs transition-colors duration-150 relative overflow-hidden group">
              <div className="space-y-5 relative z-10">
                <div className="h-2.5 w-full bg-slate-100 dark:bg-[#334155] rounded-full overflow-hidden">
                  <div className="h-full bg-[#4F8EF7] rounded-full transition-all duration-500" style={{ width: `${active?.progress_percentage ?? 0}%` }} />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xl font-bold text-slate-900 dark:text-slate-100">{active?.title}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {active?.has_roadmap ? t("home.roadmapReady") : t("home.noRoadmap")}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-6">
                    <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100">{active?.progress_percentage ?? 0}%</span>
                    <Link
                      href={`/dashboard/roadmap?topic=${active?.id}`}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#4F8EF7] hover:bg-[#4F8EF7]/90 text-white font-semibold text-xs rounded-xl transition-all duration-200 shadow-xs"
                    >
                      <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                      <span>{active?.has_roadmap ? t("home.continueBtn") : t("home.createRoadmapBtn")}</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Other topics */}
          {others.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{t("home.otherTopics")}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {others.map((topic) => (
                  <Link
                    key={topic.id}
                    href={`/dashboard/roadmap?topic=${topic.id}`}
                    className="bg-[#FCFAF4] dark:bg-[#172033] border border-slate-100 dark:border-[#334155] rounded-xl p-5 hover:border-[#4F8EF7]/30 transition-all duration-200 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <h5 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{topic.title}</h5>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                        {topic.has_roadmap ? t("home.roadmapAvailable") : t("home.noRoadmapShort")}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                        <span>{t("home.progress")}</span>
                        <span className="text-slate-800 dark:text-slate-200">{topic.progress_percentage}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-50 dark:bg-[#334155] rounded-full overflow-hidden">
                        <div className="h-full bg-[#4F8EF7] rounded-full" style={{ width: `${topic.progress_percentage}%` }} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* AI Recommendations */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-[#334155]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#4F8EF7]" />
              <h3 className="text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{t("home.aiRecommendations")}</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {aiRecommendations.map((rec) => (
                <div key={rec.name} className="bg-[#FCFAF4] dark:bg-[#172033] border border-slate-100 dark:border-[#334155] rounded-xl p-5 hover:border-[#4F8EF7]/30 transition-colors duration-150 flex flex-col justify-between gap-4 group">
                  <div className="space-y-2">
                    <span className="inline-block px-2.5 py-0.5 text-[9px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-[#1e293b] rounded-full">{rec.tag}</span>
                    <h5 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{rec.name}</h5>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">{rec.reason}</p>
                  </div>
                  <button
                    onClick={() => openModal(rec.name)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4F8EF7] hover:text-[#3B76E6] transition-colors mt-2 text-left"
                  >
                    <span>{t("home.createLearningMap")}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 duration-200" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="flex flex-col items-center justify-center text-center py-20 px-4 space-y-6 animate-in fade-in duration-300">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-full bg-slate-50 dark:bg-[#172033] border border-slate-100 dark:border-[#334155]">
            <GraduationCap className="w-8 h-8 text-[#4F8EF7]" />
          </div>
          <div className="space-y-2 max-w-sm">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{t("home.emptyTitle")}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t("home.emptyDesc")}
            </p>
          </div>
          <Link
            href="/dashboard/topik"
            className="inline-flex items-center gap-2 px-5 py-3 bg-[#4F8EF7] hover:bg-[#3B76E6] text-sm font-semibold text-white rounded-xl transition-colors group"
          >
            <span>{t("home.startLearning")}</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 duration-200" />
          </Link>
        </div>
      )}

      {/* Topic creation dialog */}
      <Dialog
        open={showModal}
        onClose={() => setShowModal(false)}
        busy={creating}
        title={t("home.newTopicTitle")}
        icon={<Sparkles className="w-5 h-5 text-[#4F8EF7]" />}
        closeLabel={t("common.close")}
      >
        <form onSubmit={handleCreateTopic} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="new-topic" className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {t("home.whatLearn")}
            </label>
            <input
              id="new-topic"
              type="text"
              required
              maxLength={120}
              value={topicName}
              onChange={(e) => setTopicName(e.target.value)}
              placeholder={t("home.topicPlaceholder")}
              aria-invalid={modalError ? true : undefined}
              className="w-full px-4 py-3 text-base sm:text-sm bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-[#334155] focus:border-[#4F8EF7] focus:ring-4 focus:ring-[#4F8EF7]/15 rounded-xl outline-none transition-colors text-slate-900 dark:text-slate-200"
            />
            {modalError && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{modalError}</p>}
          </div>
          <button
            type="submit"
            disabled={creating || !topicName.trim()}
            className="w-full py-3 bg-[#4F8EF7] hover:bg-[#3B76E6] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl shadow-sm transition-colors duration-150 flex items-center justify-center gap-2"
          >
            {creating && <Loader2 className="w-4 h-4 animate-spin" />}
            {creating ? t("home.creating") : t("home.createRoadmapAi")}
          </button>
        </form>
      </Dialog>
    </div>
  );
}
