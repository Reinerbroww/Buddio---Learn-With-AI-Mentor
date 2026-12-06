"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import { useLanguage } from "@/context/LanguageContext";
import {
  LayoutDashboard,
  BookOpen,
  Map,
  Sparkles,
  ClipboardCheck,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  Sun,
  Moon,
  Languages,
} from "lucide-react";

type NavItem = {
  label: string;
  shortLabel?: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
};

// Buddio Logo Component (uses shared web logo asset)
const Logo = ({ collapsed = false }: { collapsed?: boolean }) => (
  <Link href="/dashboard" className="flex items-center gap-3" aria-label="Buddio">
    <div className="relative flex items-center justify-center w-9 h-9 rounded-xl shrink-0 select-none">
      <img src="/buddio-logo.png" alt="" className="w-full h-full object-contain" draggable={false} />
    </div>
    {!collapsed && (
      <span className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight font-sans">Buddio</span>
    )}
  </Link>
);

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <DashboardLayoutInner>{children}</DashboardLayoutInner>
      </LanguageProvider>
    </ThemeProvider>
  );
}

function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { lang, toggleLang, t } = useLanguage();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  // Close overlays on route change (state adjusted during render, not in an effect).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setIsMobileOpen(false);
    setIsProfileMenuOpen(false);
  }

  // Escape closes any open overlay.
  useEffect(() => {
    if (!isMobileOpen && !isProfileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileOpen(false);
        setIsProfileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMobileOpen, isProfileMenuOpen]);

  // Prevent background scroll while the mobile drawer is open.
  useEffect(() => {
    document.body.style.overflow = isMobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileOpen]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#F7F5EF] dark:bg-[#0f172a] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#4F8EF7] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const initials = (user.full_name || user.email)
    .split(" ")
    .map((p) => p[0]?.toUpperCase() ?? "")
    .slice(0, 2)
    .join("");

  const displayName = user.full_name || user.email.split("@")[0];
  const gradeLabel = user.grade_level ? t(`dashboard.grade.${user.grade_level}`) : "—";

  const homeItem: NavItem = { label: t("dashboard.title"), shortLabel: t("dashboard.home"), href: "/dashboard", icon: LayoutDashboard };
  const topicItem: NavItem = { label: t("dashboard.topic"), href: "/dashboard/topik", icon: BookOpen };
  const roadmapItem: NavItem = { label: t("dashboard.roadmap"), href: "/dashboard/roadmap", icon: Map };
  const mentorItem: NavItem = { label: t("dashboard.mentor"), shortLabel: "Mentor", href: "/dashboard/mentor", icon: Sparkles };
  const assessmentItem: NavItem = { label: t("dashboard.assessment"), shortLabel: t("dashboard.quiz"), href: "/dashboard/assessment", icon: ClipboardCheck };
  const progressItem: NavItem = { label: t("dashboard.progress"), href: "/dashboard/progress", icon: BarChart3 };
  const settingsItem: NavItem = { label: t("dashboard.settings"), href: "/dashboard/pengaturan", icon: Settings };

  const navSections = [
    { key: "home", label: t("dashboard.groupHome"), items: [homeItem] },
    { key: "learning", label: t("dashboard.groupLearning"), items: [topicItem, roadmapItem, mentorItem, assessmentItem] },
    { key: "insights", label: t("dashboard.groupInsights"), items: [progressItem] },
  ];

  // Bottom tab bar on phones: the five destinations used most often.
  const mobileTabs = [homeItem, roadmapItem, mentorItem, assessmentItem, progressItem];

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/dashboard/roadmap" && pathname.startsWith("/dashboard/materi")) return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const getPageTitle = () => {
    if (pathname.startsWith("/dashboard/materi")) return t("dashboard.lesson");
    const titles: Record<string, string> = {
      "/dashboard": t("dashboard.title"),
      "/dashboard/topik": t("dashboard.topic"),
      "/dashboard/roadmap": t("dashboard.roadmap"),
      "/dashboard/assessment": t("dashboard.assessment"),
      "/dashboard/progress": t("dashboard.progress"),
      "/dashboard/pengaturan": t("dashboard.settings"),
      "/dashboard/profile": t("dashboard.profile"),
      "/dashboard/mentor": t("dashboard.mentor"),
    };
    return titles[pathname] ?? t("dashboard.title");
  };

  const iconBtn =
    "items-center justify-center w-10 h-10 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1e293b] hover:text-slate-800 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8EF7]";

  const renderNavItem = (item: NavItem, collapsed = false) => {
    const active = isActive(item.href);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        aria-label={collapsed ? item.label : undefined}
        className={`flex items-center gap-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8EF7] ${
          active
            ? "bg-blue-50 dark:bg-blue-400/10 text-blue-600 dark:text-blue-400 font-semibold"
            : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-[#1e293b] hover:text-slate-900 dark:hover:text-slate-100"
        } ${collapsed ? "justify-center px-0" : "px-3"}`}
      >
        <Icon
          className={`w-5 h-5 shrink-0 ${
            active ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300"
          }`}
        />
        {!collapsed && <span>{item.label}</span>}
        {collapsed && (
          <span className="absolute left-full ml-3 px-2.5 py-1.5 bg-slate-900 text-white text-xs rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 whitespace-nowrap z-50 shadow-md">
            {item.label}
          </span>
        )}
      </Link>
    );
  };

  const renderNavItems = (collapsed = false) => (
    <nav aria-label={t("dashboard.mainNav")} className={`flex-1 py-5 ${collapsed ? "px-3" : "px-4"}`}>
      <div className="space-y-5">
        {navSections.map((section) => (
          <div key={section.key}>
            {collapsed ? (
              section.key !== "home" && <div className="mx-2 mb-3 border-t border-slate-100 dark:border-[#334155]" />
            ) : (
              <p className="px-3 mb-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                {section.label}
              </p>
            )}
            <div className="space-y-1">{section.items.map((item) => renderNavItem(item, collapsed))}</div>
          </div>
        ))}
        <div className="pt-4 border-t border-slate-100 dark:border-[#334155]">{renderNavItem(settingsItem, collapsed)}</div>
      </div>
    </nav>
  );

  const renderProfileSection = (collapsed = false) => (
    <div className={`p-4 border-t border-slate-100 dark:border-[#334155] ${collapsed ? "flex flex-col items-center gap-3" : "space-y-2"}`}>
      <Link
        href="/dashboard/profile"
        aria-label={collapsed ? t("dashboard.profile") : undefined}
        className={`flex items-center gap-3 rounded-xl hover:bg-slate-100/70 dark:hover:bg-[#1e293b] transition-colors ${collapsed ? "justify-center p-0" : "p-2 -m-1"}`}
      >
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-[#4F8EF7] text-white font-semibold text-sm shrink-0 select-none">
          {initials}
        </div>
        {!collapsed && (
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{displayName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{gradeLabel}</p>
          </div>
        )}
      </Link>
      <button
        onClick={logout}
        aria-label={t("dashboard.logout")}
        className={`flex items-center gap-3 rounded-xl text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors ${
          collapsed ? "justify-center w-10 h-10" : "w-full px-3 py-2.5"
        }`}
      >
        <LogOut className="w-5 h-5 shrink-0" />
        {!collapsed && <span>{t("dashboard.logout")}</span>}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F5EF] dark:bg-[#0f172a] text-slate-900 dark:text-slate-100 flex font-sans antialiased transition-colors">
      {/* Sidebar — tablet (icon rail) and desktop (full) */}
      <aside className="fixed top-0 bottom-0 left-0 z-30 bg-[#FCFAF4] dark:bg-[#172033] border-r border-slate-100 dark:border-[#334155] flex-col justify-between hidden sm:flex sm:w-20 lg:w-64">
        <div className="h-16 flex items-center justify-center lg:justify-start lg:px-6 border-b border-slate-100 dark:border-[#334155] shrink-0">
          <div className="lg:hidden">
            <Logo collapsed />
          </div>
          <div className="hidden lg:block">
            <Logo />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="hidden lg:block">{renderNavItems(false)}</div>
          <div className="lg:hidden">{renderNavItems(true)}</div>
        </div>
        <div className="hidden lg:block">{renderProfileSection(false)}</div>
        <div className="lg:hidden">{renderProfileSection(true)}</div>
      </aside>

      {/* Mobile drawer — full navigation list */}
      {isMobileOpen && (
        <div className="sm:hidden">
          <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 z-40" onClick={() => setIsMobileOpen(false)} aria-hidden="true" />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={t("dashboard.menu")}
            className="fixed top-0 bottom-0 left-0 w-72 max-w-[85vw] bg-[#FCFAF4] dark:bg-[#172033] z-50 shadow-xl flex flex-col justify-between"
          >
            <div className="h-16 flex items-center justify-between px-5 border-b border-slate-100 dark:border-[#334155] shrink-0">
              <Logo />
              <button onClick={() => setIsMobileOpen(false)} className={`${iconBtn} inline-flex`} aria-label={t("dashboard.closeMenu")}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNavItems(false)}</div>
            {renderProfileSection(false)}
          </aside>
        </div>
      )}

      {/* Click-away layer for the account menu */}
      {isProfileMenuOpen && <div className="fixed inset-0 z-10" onClick={() => setIsProfileMenuOpen(false)} aria-hidden="true" />}

      <div className="flex-1 flex flex-col min-w-0 sm:pl-20 lg:pl-64 min-h-screen">
        <header className="sticky top-0 z-20 h-16 bg-[#FCFAF4]/85 dark:bg-[#0f172a]/85 backdrop-blur-md border-b border-slate-100 dark:border-[#334155] flex items-center justify-between gap-3 px-3 sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <button onClick={() => setIsMobileOpen(true)} className={`${iconBtn} inline-flex sm:hidden shrink-0`} aria-label={t("dashboard.openMenu")}>
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate">{getPageTitle()}</h1>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Quick toggles — on phones they live inside the account menu */}
            <button
              onClick={toggleTheme}
              className={`${iconBtn} hidden sm:inline-flex`}
              aria-label={theme === "dark" ? t("dashboard.lightMode") : t("dashboard.darkMode")}
              title={theme === "dark" ? t("dashboard.lightMode") : t("dashboard.darkMode")}
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              onClick={toggleLang}
              className={`${iconBtn} hidden sm:inline-flex text-xs font-bold`}
              aria-label={lang === "id" ? "Switch to English" : "Ganti ke Bahasa Indonesia"}
              title={lang === "id" ? "Switch to English" : "Ganti ke Bahasa Indonesia"}
            >
              {lang === "id" ? "EN" : "ID"}
            </button>

            <div className="relative z-20">
              <button
                onClick={() => setIsProfileMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={isProfileMenuOpen}
                aria-label={t("dashboard.accountMenu")}
                className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F8EF7] ${
                  isProfileMenuOpen ? "border-[#4F8EF7]" : "border-transparent hover:border-slate-200 dark:hover:border-[#334155]"
                }`}
              >
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#4F8EF7] text-white font-semibold text-xs select-none">
                  {initials}
                </span>
              </button>

              {isProfileMenuOpen && (
                <div role="menu" className="absolute right-0 top-full mt-2 w-64 bg-[#FCFAF4] dark:bg-[#172033] rounded-2xl border border-slate-100 dark:border-[#334155] shadow-lg py-2">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-[#334155] flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#4F8EF7] text-white flex items-center justify-center font-bold text-sm select-none shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{displayName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                    </div>
                  </div>
                  <div className="py-1">
                    <Link role="menuitem" href="/dashboard/profile" className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-[#1e293b] transition-colors">
                      <User className="w-4 h-4 text-slate-400" />
                      {t("dashboard.profile")}
                    </Link>
                    <Link role="menuitem" href="/dashboard/pengaturan" className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-[#1e293b] transition-colors">
                      <Settings className="w-4 h-4 text-slate-400" />
                      {t("dashboard.accountSettings")}
                    </Link>
                  </div>
                  {/* Phone-only preferences */}
                  <div className="sm:hidden border-t border-slate-100 dark:border-[#334155] py-1">
                    <button role="menuitem" onClick={toggleTheme} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-[#1e293b] transition-colors text-left">
                      {theme === "dark" ? <Sun className="w-4 h-4 text-slate-400" /> : <Moon className="w-4 h-4 text-slate-400" />}
                      {theme === "dark" ? t("dashboard.lightMode") : t("dashboard.darkMode")}
                    </button>
                    <button role="menuitem" onClick={toggleLang} className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-[#1e293b] transition-colors text-left">
                      <span className="flex items-center gap-3">
                        <Languages className="w-4 h-4 text-slate-400" />
                        {t("dashboard.language")}
                      </span>
                      <span className="text-xs font-bold text-slate-400">{lang === "id" ? "Indonesia" : "English"}</span>
                    </button>
                  </div>
                  <div className="border-t border-slate-100 dark:border-[#334155] pt-1">
                    <button
                      role="menuitem"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      {t("dashboard.logout")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Extra bottom padding on phones so content clears the tab bar */}
        <main className="flex-1 px-4 pt-2 pb-28 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Bottom tab bar — phones only */}
      <nav
        aria-label={t("dashboard.mainNav")}
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FCFAF4]/95 dark:bg-[#172033]/95 backdrop-blur-md border-t border-slate-100 dark:border-[#334155] pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid grid-cols-5">
          {mobileTabs.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center justify-center gap-1 h-16 text-[11px] font-semibold transition-colors ${
                    active ? "text-[#4F8EF7]" : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <span className={`flex items-center justify-center w-12 h-7 rounded-full transition-colors ${active ? "bg-[#4F8EF7]/10" : ""}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="truncate max-w-full px-1">{item.shortLabel ?? item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
