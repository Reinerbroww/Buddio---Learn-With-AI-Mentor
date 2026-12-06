"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Send, Trash2, Loader2, GraduationCap, ArrowRight, AlertCircle, X, ChevronDown } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/Dialog";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import api, { ApiError } from "@/services/api";
import type { ChatHistory, ChatMessageItem, ChatResponse, Topic } from "@/lib/types";
import { useLanguage } from "@/context/LanguageContext";

function BuddioAvatar({ className = "w-7 h-7 text-[10px]" }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-full bg-[#4F8EF7] text-white font-bold flex items-center justify-center shrink-0 select-none`}
    >
      B
    </div>
  );
}

function MentorPageContent() {
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const topicParam = searchParams.get("topic");

  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [lastMode, setLastMode] = useState<string | null>(null);
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<Topic[]>("/topics")
      .then((t) => {
        if (cancelled) return;
        setTopics(t);
        if (t.length === 0) {
          setSelectedTopicId(null);
          setMessages([]);
        } else {
          const fromParam = topicParam ? t.find((x) => String(x.id) === topicParam) : undefined;
          setSelectedTopicId(fromParam ? fromParam.id : t[0].id);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : t("mentor.loadTopicsFail"));
      })
      .finally(() => { if (!cancelled) setLoadingTopics(false); });
    return () => { cancelled = true; };
  }, [topicParam]);

  useEffect(() => {
    if (selectedTopicId == null) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading state before async is fine
    setLoadingHistory(true);
    api
      .get<ChatHistory[]>(`/mentor/history/${selectedTopicId}`)
      .then((history) => {
        if (cancelled) return;
        const sorted = [...history].sort((a, b) => a.id - b.id);
        const latest = sorted.length > 0 ? sorted[sorted.length - 1] : null;
        setMessages(latest ? latest.messages : []);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : t("mentor.loadHistoryFail"));
          setMessages([]);
        }
      })
      .finally(() => { if (!cancelled) setLoadingHistory(false); });
    return () => { cancelled = true; };
  }, [selectedTopicId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending, loadingHistory]);

  // Grow the composer with its content (up to ~5 lines).
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);

  const handleSend = useCallback(async (overrideText?: string) => {
    const text = (overrideText !== undefined ? overrideText : input).trim();
    if (!text || sending || selectedTopicId == null || remaining === 0) return;
    const tempId = Date.now();
    const userMsg: ChatMessageItem = {
      id: tempId,
      role: "user",
      message: text,
      created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, userMsg]);
    if (overrideText === undefined) {
      setInput("");
    }
    setError(null);
    setSending(true);
    try {
      const res = await api.post<ChatResponse>("/mentor/chat", {
        topic_id: selectedTopicId,
        message: text,
      });
      const assistantMsg: ChatMessageItem = {
        id: tempId + 1,
        role: "assistant",
        message: res.answer,
        created_at: new Date().toISOString(),
      };
      setMessages((m) => [...m, assistantMsg]);
      setRemaining(res.remaining);
      setLastMode(res.mode);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.status === 429 ? err.message || t("mentor.quotaExhausted") : err.message);
        if (err.status === 429) setRemaining(0);
      } else {
        setError(t("mentor.sendFail"));
      }
      setMessages((m) => m.filter((msg) => msg.id !== tempId));
      if (overrideText === undefined) {
        setInput(text);
      }
    } finally {
      setSending(false);
    }
  }, [input, sending, selectedTopicId, remaining]);

  const hasAutoSent = useRef(false);

  useEffect(() => {
    const promptParam = searchParams.get("prompt");
    if (promptParam && selectedTopicId != null && !loadingTopics && !loadingHistory && !hasAutoSent.current) {
      hasAutoSent.current = true;
      
      const params = new URLSearchParams(window.location.search);
      params.delete("prompt");
      router.replace(`?${params.toString()}`);
      
      handleSend(promptParam);
    }
  }, [selectedTopicId, loadingTopics, loadingHistory, searchParams, router, handleSend]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDeleteHistory = async () => {
    if (selectedTopicId == null || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await api.delete(`/mentor/history/${selectedTopicId}`);
      setMessages([]);
      setConfirmDelete(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("mentor.deleteFail"));
    } finally {
      setDeleting(false);
    }
  };

  if (loadingTopics) {
    return (
      <div className="max-w-4xl mx-auto py-6 sm:py-8 animate-in fade-in duration-300">
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 text-[#4F8EF7] animate-spin" />
        </div>
      </div>
    );
  }

  if (topics.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-6 sm:py-8 space-y-8 animate-in fade-in duration-300">
        {error && (
          <div role="alert" className="text-sm bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl px-4 py-3">
            {error}
          </div>
        )}
        <div className="flex flex-col items-center justify-center text-center py-20 px-4 space-y-6 animate-in fade-in duration-300 bg-[#FCFAF4] dark:bg-[#172033] border border-slate-100 dark:border-[#334155] rounded-2xl">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-full bg-slate-50 dark:bg-[#0f172a] border border-slate-100 dark:border-[#334155]">
            <GraduationCap className="w-8 h-8 text-[#4F8EF7]" />
          </div>
          <div className="space-y-2 max-w-sm">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{t("mentor.noTopicsTitle")}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t("mentor.noTopicsDesc")}
            </p>
          </div>
          <Link
            href="/dashboard/topik"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#4F8EF7] text-white text-xs font-bold rounded-xl shadow-md transition-all duration-300 group"
          >
            <span>{t("mentor.createTopicBtn")}</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 duration-200" />
          </Link>
        </div>
      </div>
    );
  }

  const topicTitle = topics.find((tp) => tp.id === selectedTopicId)?.title ?? "";
  const suggestions = [t("mentor.suggest1", { topic: topicTitle }), t("mentor.suggest2", { topic: topicTitle }), t("mentor.suggest3", { topic: topicTitle })];
  const outOfQuota = remaining === 0;

  return (
    // Fill the viewport (minus app header, page padding and the phone tab bar) so the composer is always visible.
    <div className="max-w-4xl mx-auto flex flex-col gap-3 h-[calc(100dvh-4rem-7.5rem)] sm:h-[calc(100dvh-4rem-3rem)] lg:h-[calc(100dvh-4rem-4rem)] min-h-[420px]">
      {/* Toolbar: topic + status + history */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-0 sm:flex-none">
          <label htmlFor="topic-select" className="sr-only">{t("mentor.pickTopic")}</label>
          <select
            id="topic-select"
            value={selectedTopicId ?? ""}
            onChange={(e) => {
              setError(null);
              setSelectedTopicId(Number(e.target.value));
            }}
            disabled={sending}
            className="appearance-none w-full sm:w-72 pl-3.5 pr-9 py-2.5 text-sm font-medium bg-white dark:bg-[#172033] border border-slate-200 dark:border-[#334155] focus:border-[#4F8EF7] focus:ring-4 focus:ring-[#4F8EF7]/15 rounded-xl outline-none text-slate-800 dark:text-slate-100 truncate"
          >
            {topics.map((tt) => (
              <option key={tt.id} value={tt.id}>
                {tt.title}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
        <div className="hidden sm:flex items-center gap-2 flex-1 min-w-0">
          {remaining !== null && (
            <span className="text-xs text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-[#172033] border border-slate-200 dark:border-[#334155] rounded-full px-3 py-1.5 whitespace-nowrap">
              {t("mentor.quotaLeftShort", { n: remaining })}
            </span>
          )}
          {lastMode === "mock" && (
            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-500/20 rounded-full px-3 py-1.5">
              {t("mentor.demoMode")}
            </span>
          )}
        </div>
        <button
          onClick={() => setConfirmDelete(true)}
          disabled={deleting || sending || messages.length === 0}
          aria-label={t("mentor.deleteHistory")}
          title={t("mentor.deleteHistory")}
          className="inline-flex items-center gap-2 h-10 px-3 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-colors disabled:opacity-40 disabled:pointer-events-none shrink-0"
        >
          <Trash2 className="w-4 h-4" />
          <span className="hidden sm:inline">{t("mentor.deleteHistory")}</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 text-sm bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 rounded-xl px-4 py-3 shrink-0">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError(null)} aria-label={t("common.close")} className="shrink-0"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Chat window */}
      <div className="flex-1 min-h-0 flex flex-col bg-[#FCFAF4] dark:bg-[#172033] border border-slate-100 dark:border-[#334155] rounded-2xl overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4" aria-live="polite">
          {loadingHistory ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-6 h-6 text-[#4F8EF7] animate-spin" />
            </div>
          ) : messages.length === 0 && !sending ? (
            <div className="space-y-5">
              <div className="flex items-end gap-2">
                <BuddioAvatar />
                <div className="max-w-[85%] px-4 py-3 bg-white dark:bg-[#0f172a] border border-slate-100 dark:border-[#334155] text-slate-700 dark:text-slate-300 text-sm leading-relaxed rounded-2xl rounded-bl-md">
                  {t("mentor.greeting")}
                </div>
              </div>
              {!outOfQuota && (
                <div className="pl-9 space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t("mentor.suggestTitle")}</p>
                  <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
                    {suggestions.map((sug) => (
                      <button
                        key={sug}
                        onClick={() => handleSend(sug)}
                        className="text-left text-sm px-3.5 py-2 rounded-xl border border-[#4F8EF7]/25 text-[#3B76E6] dark:text-[#93c5fd] bg-[#4F8EF7]/5 hover:bg-[#4F8EF7]/10 transition-colors"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            messages.map((msg) =>
              msg.role === "user" ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] px-4 py-3 bg-[#4F8EF7] text-white text-sm leading-relaxed rounded-2xl rounded-br-md whitespace-pre-wrap break-words">
                    {msg.message}
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex items-end gap-2">
                  <BuddioAvatar />
                  <div className="max-w-[85%] min-w-0 px-4 py-3 bg-white dark:bg-[#0f172a] border border-slate-100 dark:border-[#334155] text-slate-700 dark:text-slate-300 text-sm leading-relaxed rounded-2xl rounded-bl-md break-words">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm, remarkMath]}
                      rehypePlugins={[rehypeKatex]}
                      components={{
                        p: (props) => <p className="mb-2 last:mb-0 leading-relaxed text-sm" {...props} />,
                        strong: (props) => <strong className="font-extrabold text-slate-900 dark:text-slate-100" {...props} />,
                        em: (props) => <em className="italic" {...props} />,
                        h1: (props) => <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-4 mb-2 first:mt-0" {...props} />,
                        h2: (props) => <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-3 mb-2 first:mt-0" {...props} />,
                        h3: (props) => <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-3 mb-1.5 first:mt-0" {...props} />,
                        h4: (props) => <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-2 mb-1 first:mt-0" {...props} />,
                        ul: (props) => <ul className="list-disc pl-5 mb-2 space-y-1" {...props} />,
                        ol: (props) => <ol className="list-decimal pl-5 mb-2 space-y-1" {...props} />,
                        li: (props) => <li className="text-sm leading-relaxed" {...props} />,
                        hr: (props) => <hr className="my-4 border-slate-200/60 dark:border-slate-700" {...props} />,
                        a: (props) => <a className="text-[#4F8EF7] hover:underline font-semibold" target="_blank" rel="noopener noreferrer" {...props} />,
                        blockquote: (props) => <blockquote className="border-l-4 border-slate-200 pl-3 italic my-2 text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-800/40 py-1 pr-2 rounded-r-lg" {...props} />,
                        pre: (props) => <pre className="block bg-slate-50 dark:bg-[#0f172a] text-slate-800 dark:text-slate-200 p-3 rounded-xl text-xs font-mono border border-slate-100 dark:border-[#334155] overflow-x-auto my-3 max-w-full" {...props} />,
                        code: ({ className, children, ...props }: React.ComponentProps<"code">) => {
                          const isBlock = className?.includes("language-");
                          return isBlock ? (
                            <code className="font-mono text-xs" {...props}>{children}</code>
                          ) : (
                            <code className="bg-slate-50 dark:bg-[#0f172a] text-slate-800 dark:text-slate-200 px-1 py-0.5 rounded text-xs font-mono border border-slate-100 dark:border-[#334155]" {...props}>{children}</code>
                          );
                        }
                      }}
                    >
                      {msg.message}
                    </ReactMarkdown>
                  </div>
                </div>
              )
            )
          )}
          {sending && (
            <div className="flex items-end gap-2" role="status">
              <BuddioAvatar />
              <div className="px-4 py-3 bg-white dark:bg-[#0f172a] border border-slate-100 dark:border-[#334155] rounded-2xl rounded-bl-md flex items-center gap-1.5">
                <span className="sr-only">{t("mentor.thinking")}</span>
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.3s]" />
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.15s]" />
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="border-t border-slate-100 dark:border-[#334155] p-3 sm:p-4 shrink-0"
        >
          {outOfQuota && (
            <p className="mb-2 text-xs text-rose-600 dark:text-rose-400">{t("mentor.quotaExhausted")}</p>
          )}
          <div className="flex items-end gap-2">
            <label htmlFor="mentor-input" className="sr-only">{t("mentor.chatPlaceholder")}</label>
            <textarea
              id="mentor-input"
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={outOfQuota}
              placeholder={t("mentor.chatPlaceholder")}
              className="flex-1 resize-none px-4 py-3 text-base sm:text-sm bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-[#334155] focus:border-[#4F8EF7] focus:ring-4 focus:ring-[#4F8EF7]/15 rounded-xl outline-none transition-colors text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !input.trim() || outOfQuota}
              aria-label={t("mentor.send")}
              className="inline-flex items-center justify-center w-12 h-12 shrink-0 bg-[#4F8EF7] hover:bg-[#3B76E6] text-white rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
          <p className="hidden sm:block mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">{t("mentor.inputHint")}</p>
        </form>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        tone="danger"
        title={t("mentor.deleteConfirmTitle")}
        description={t("mentor.deleteConfirmDesc")}
        confirmLabel={t("mentor.deleteConfirmBtn")}
        cancelLabel={t("common.cancel")}
        busy={deleting}
        onConfirm={handleDeleteHistory}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

export default function MentorPage() {
  return (
    <Suspense fallback={null}>
      <MentorPageContent />
    </Suspense>
  );
}
