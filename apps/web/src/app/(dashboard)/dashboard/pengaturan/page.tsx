"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Settings as SettingsIcon, User as UserIcon, Lock, CheckCircle2, AlertCircle } from "lucide-react";
import api, { ApiError } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useLanguage } from "@/context/LanguageContext";
import type { Settings, User } from "@/lib/types";

export default function PengaturanPage() {
  const { user, loading } = useAuth();
  const { theme: currentTheme, setTheme: setCurrentTheme } = useTheme();
  const { lang: contextLang, setLang: setContextLang, t } = useLanguage();

  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsInitial, setSettingsInitial] = useState<Settings | null>(null);
  const [notification, setNotification] = useState(true);
  const [dailyGoal, setDailyGoal] = useState(20);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [settingsSuccess, setSettingsSuccess] = useState<string | null>(null);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const loadSettings = useCallback(() => {
    api
      .get<Settings>("/settings/me")
      .then((s) => {
        setSettingsInitial(s);
        setNotification(s.notification);
        setDailyGoal(s.daily_goal);
      })
      .catch((err) => {
        setSettingsError(err instanceof ApiError ? err.message : t("settings.loadError"));
      })
      .finally(() => setSettingsLoading(false));
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsInitial) return;
    setSettingsSaving(true);
    setSettingsError(null);
    setSettingsSuccess(null);
    const changes: Partial<Settings> = {};
    if (currentTheme !== settingsInitial.theme) changes.theme = currentTheme;
    if (notification !== settingsInitial.notification) changes.notification = notification;
    if (contextLang !== settingsInitial.language) changes.language = contextLang;
    if (dailyGoal !== settingsInitial.daily_goal) changes.daily_goal = dailyGoal;
    try {
      const updated = await api.put<Settings>("/settings/me", changes);
      setSettingsInitial(updated);
      setNotification(updated.notification);
      setDailyGoal(updated.daily_goal);
      setSettingsSuccess(t("settings.saved"));
    } catch (err) {
      setSettingsError(err instanceof ApiError ? err.message : t("settings.saveError"));
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);
    if (newPassword !== confirmPassword) {
      setPasswordError(t("settings.passwordMismatch"));
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError(t("settings.passwordTooShort"));
      return;
    }
    setPasswordSaving(true);
    try {
      await api.put<void>("/users/password", {
        old_password: oldPassword,
        new_password: newPassword,
      });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSuccess(t("settings.passwordChanged"));
    } catch (err) {
      setPasswordError(err instanceof ApiError ? err.message : t("settings.passwordFail"));
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleThemeChange = (newTheme: string) => {
    setCurrentTheme(newTheme as "light" | "dark");
  };

  const handleLanguageChange = (newLang: string) => {
    setContextLang(newLang as "id" | "en");
  };

  const inputClass =
    "w-full px-4 py-3 text-base sm:text-sm bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-[#334155] focus:border-[#4F8EF7] focus:bg-[#FCFAF4] dark:focus:bg-[#0f172a] rounded-xl outline-none transition-all text-slate-900 dark:text-slate-200";
  const labelClass =
    "text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider";

  if (loading || settingsLoading || !user) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 text-[#4F8EF7] animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-8 space-y-6 sm:space-y-8">
      <div className="space-y-1.5 border-b border-slate-100 dark:border-[#334155] pb-6 sm:pb-8">
        <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight font-sans">
          {t("settings.title")}
        </h2>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-sans">
          {t("settings.desc")}
        </p>
      </div>

      <section className="bg-[#FCFAF4] dark:bg-[#172033] border border-slate-100 dark:border-[#334155] rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#4F8EF7]/10 flex items-center justify-center shrink-0">
            <SettingsIcon className="w-5 h-5 text-[#4F8EF7]" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{t("settings.sectionTitle")}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{t("settings.sectionDesc")}</p>
          </div>
        </div>

        {settingsError && (
          <div role="alert" className="flex items-center gap-2 text-sm bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 rounded-xl px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {settingsError}
          </div>
        )}
        {settingsSuccess && (
          <div role="status" className="flex items-center gap-2 text-sm bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-xl px-4 py-3">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {settingsSuccess}
          </div>
        )}

        <form onSubmit={handleSaveSettings} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="set-theme" className={labelClass}>{t("settings.theme")}</label>
              <select id="set-theme" value={currentTheme} onChange={(e) => handleThemeChange(e.target.value)} className={inputClass}>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="set-lang" className={labelClass}>{t("settings.language")}</label>
              <select id="set-lang" value={contextLang} onChange={(e) => handleLanguageChange(e.target.value)} className={inputClass}>
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className={labelClass}>{t("settings.notifications")}</label>
            <label className="flex items-center justify-between bg-slate-50 dark:bg-[#0f172a] border border-slate-100 dark:border-[#334155] rounded-xl px-4 py-3 cursor-pointer">
              <span className="text-sm text-slate-600 dark:text-slate-300">{t("settings.notificationsLabel")}</span>
              <input
                type="checkbox"
                checked={notification}
                onChange={(e) => setNotification(e.target.checked)}
                className="sr-only peer"
              />
              <span aria-hidden="true" className="relative inline-flex w-11 h-6 shrink-0 bg-slate-200 dark:bg-[#334155] rounded-full peer-focus-visible:ring-4 peer-focus-visible:ring-[#4F8EF7]/25 transition-colors duration-200 peer-checked:bg-[#4F8EF7] after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:bg-white after:rounded-full after:shadow-sm after:transition-transform after:duration-200 peer-checked:after:translate-x-5" />
            </label>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-goal" className={labelClass}>{t("settings.dailyGoal")}</label>
            <input
              id="set-goal"
              type="number"
              inputMode="numeric"
              min={5}
              max={600}
              step={5}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(e.target.value === "" ? 0 : Number(e.target.value))}
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={settingsSaving}
            className="w-full sm:w-auto px-5 py-3 bg-[#4F8EF7] text-white font-semibold text-sm rounded-xl shadow-md hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
          >
            {settingsSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            {t("settings.saveSettings")}
          </button>
        </form>
      </section>

      <section className="bg-[#FCFAF4] dark:bg-[#172033] border border-slate-100 dark:border-[#334155] rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#4F8EF7]/10 flex items-center justify-center shrink-0">
            <UserIcon className="w-5 h-5 text-[#4F8EF7]" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{t("settings.profileTitle")}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{t("settings.profileDesc")}</p>
          </div>
        </div>

        <ProfileForm key={user.id} user={user} />
      </section>

      <section className="bg-[#FCFAF4] dark:bg-[#172033] border border-slate-100 dark:border-[#334155] rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F97316]/10 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-[#F97316]" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{t("settings.changePassword")}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{t("settings.changePasswordDesc")}</p>
          </div>
        </div>

        {passwordError && (
          <div role="alert" className="flex items-center gap-2 text-sm bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 rounded-xl px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {passwordError}
          </div>
        )}
        {passwordSuccess && (
          <div role="status" className="flex items-center gap-2 text-sm bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-xl px-4 py-3">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {passwordSuccess}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="set-old-pw" className={labelClass}>{t("settings.oldPassword")}</label>
            <input
              id="set-old-pw"
              autoComplete="current-password"
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder={t("settings.oldPasswordPlaceholder")}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="set-new-pw" className={labelClass}>{t("settings.newPassword")}</label>
            <input
              id="set-new-pw"
              autoComplete="new-password"
              minLength={8}
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t("settings.newPasswordPlaceholder")}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="set-confirm-pw" className={labelClass}>{t("settings.confirmPassword")}</label>
            <input
              id="set-confirm-pw"
              autoComplete="new-password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t("settings.confirmPasswordPlaceholder")}
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={passwordSaving}
            className="w-full sm:w-auto px-5 py-3 bg-[#4F8EF7] text-white font-semibold text-sm rounded-xl shadow-md hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
          >
            {passwordSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            {t("settings.changePasswordBtn")}
          </button>
        </form>
      </section>
    </div>
  );
}

function ProfileForm({ user }: { user: User }) {
  const { t } = useLanguage();
  const { refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user.full_name ?? "");
  const [learningGoal, setLearningGoal] = useState(user.learning_goal ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const inputClass =
    "w-full px-4 py-3 text-base sm:text-sm bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-[#334155] focus:border-[#4F8EF7] focus:bg-[#FCFAF4] dark:focus:bg-[#0f172a] rounded-xl outline-none transition-all text-slate-900 dark:text-slate-200";
  const labelClass =
    "text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider";

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    const changes: { full_name?: string; learning_goal?: string } = {};
    if (fullName !== (user.full_name ?? "")) changes.full_name = fullName;
    if (learningGoal !== (user.learning_goal ?? "")) changes.learning_goal = learningGoal;
    try {
      await api.put<User>("/users/me", changes);
      await refreshUser();
      setSuccess(t("settings.profileSaved"));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("settings.saveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {error && (
        <div role="alert" className="flex items-center gap-2 text-sm bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="flex items-center gap-2 text-sm bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {success}
        </div>
      )}
      <form onSubmit={handleSaveProfile} className="space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="set-name" className={labelClass}>{t("settings.fullName")}</label>
          <input
            id="set-name"
            autoComplete="name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t("settings.fullNamePlaceholder")}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="set-goal-text" className={labelClass}>{t("settings.learningGoal")}</label>
          <input
            id="set-goal-text"
            type="text"
            value={learningGoal}
            onChange={(e) => setLearningGoal(e.target.value)}
            placeholder={t("settings.learningGoalPlaceholder")}
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto px-5 py-3 bg-[#4F8EF7] text-white font-semibold text-sm rounded-xl shadow-md hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {t("settings.saveProfile")}
        </button>
      </form>
    </>
  );
}
