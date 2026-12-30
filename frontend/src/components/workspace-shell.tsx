"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  ChevronDown,
  Compass,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  NotebookPen,
  Search,
  Settings,
  Sparkles,
  X,
} from "lucide-react";

import { AuthGuard } from "@/components/auth-guard";
import { BackendStatus } from "@/components/backend-status";
import { RaiseLogo } from "@/components/raise-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPaths: string[];
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    matchPaths: ["/dashboard"],
  },
  {
    label: "Discover Papers",
    href: "/discover",
    icon: Compass,
    matchPaths: ["/discover", "/papers"],
  },
  {
    label: "My Library",
    href: "/library",
    icon: BookOpen,
    matchPaths: ["/library"],
  },
  {
    label: "My Notebook",
    href: "/notebook",
    icon: NotebookPen,
    matchPaths: ["/notebook"],
  },
  {
    label: "AI Research Assistant",
    href: "/assistant",
    icon: Sparkles,
    matchPaths: ["/assistant"],
  },
  {
    label: "Paper Comparison",
    href: "/compare",
    icon: ArrowLeftRight,
    matchPaths: ["/compare"],
  },
  {
    label: "Collections",
    href: "/library#collections",
    icon: FolderKanban,
    matchPaths: [],
  },
  {
    label: "Research Insights",
    href: "/insights",
    icon: LineChart,
    matchPaths: ["/insights"],
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
  }
  return (name.slice(0, 2) || "RA").toUpperCase();
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [activeModal, setActiveModal] = useState<"help" | "settings" | null>(
    null
  );

  const displayName = user?.name ?? "Researcher";
  const displayRole = user?.role ?? "Research Scholar";
  const initials = getInitials(displayName);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = globalQuery.trim();
    router.push(
      trimmed ? `/discover?q=${encodeURIComponent(trimmed)}` : "/discover"
    );
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/auth");
  };

  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-surface text-on-surface">
        {/* Mobile Sidebar Backdrop */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Persistent Left Sidebar (256px / w-64) */}
        <aside
          aria-label="Workspace sidebar"
          className={cn(
            "fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col justify-between border-r border-outline-variant bg-surface-container-lowest transition-transform duration-200 lg:static lg:translate-x-0",
            mobileNavOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="flex flex-col">
            {/* Brand Header */}
            <div className="flex h-16 items-center justify-between border-b border-outline-variant px-gutter-lg">
              <Link href="/" className="flex items-center gap-2.5">
                <RaiseLogo />
                <div className="flex flex-col">
                  <span className="font-headline text-title-md leading-none text-on-surface">
                    RAISE
                  </span>
                  <span className="text-label-sm text-on-surface-variant">
                    Evidence-First Discovery.
                  </span>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded p-1 text-on-surface-variant hover:bg-surface-container-low lg:hidden"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Primary Navigation */}
            <nav
              className="flex flex-col gap-1 p-gutter-md"
              aria-label="Workspace navigation"
            >
              {PRIMARY_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.matchPaths.some(
                  (p) => pathname === p || pathname.startsWith(`${p}/`)
                );
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded px-3 py-2 font-label text-label-lg transition-colors duration-state-change",
                      isActive
                        ? "bg-primary text-on-primary"
                        : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Bottom Utility & Profile Section */}
          <div className="flex flex-col gap-1 border-t border-outline-variant p-gutter-md">
            <button
              type="button"
              onClick={() => setActiveModal("help")}
              className="flex items-center gap-3 rounded px-3 py-2 text-left font-label text-label-lg text-on-surface-variant transition-colors duration-state-change hover:bg-surface-container-low hover:text-on-surface"
            >
              <HelpCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Help &amp; Support</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal("settings")}
              className="flex items-center gap-3 rounded px-3 py-2 text-left font-label text-label-lg text-on-surface-variant transition-colors duration-state-change hover:bg-surface-container-low hover:text-on-surface"
            >
              <Settings className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex items-center gap-3 rounded px-3 py-2 text-left font-label text-label-lg text-on-surface-variant transition-colors duration-state-change hover:bg-rose-container/50 hover:text-on-rose-container"
            >
              <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Sign Out</span>
            </button>

            <div className="mt-2 flex items-center gap-2.5 rounded border border-outline-variant bg-surface p-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-label text-label-md text-on-primary">
                {initials}
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-label text-label-md text-on-surface">
                  {displayName}
                </span>
                <span className="truncate text-label-sm text-on-surface-variant">
                  {displayRole}
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Sticky Top Navigation Bar (64px / h-16) */}
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-gutter-md border-b border-outline-variant/80 bg-surface-container-lowest/85 px-gutter-lg backdrop-blur-md">
            <div className="flex max-w-xl flex-1 items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Toggle navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-outline-variant bg-surface-container-lowest/70 text-on-surface lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <form
                onSubmit={handleGlobalSearch}
                className="relative flex w-full items-center"
              >
                <Search
                  className="pointer-events-none absolute left-3 h-[18px] w-[18px] text-on-surface-variant"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="Search papers, DOIs, collections, or ask RAISE..."
                  className="w-full rounded-md border border-outline-variant bg-surface-container-low/70 py-2 pl-10 pr-3 text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors focus:border-royal-blue focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-royal-blue/20"
                />
              </form>
            </div>

            <div className="relative flex items-center gap-gutter-sm">
              <ThemeToggle compactLabel />
              <button
                type="button"
                onClick={() => setShowNotifications((prev) => !prev)}
                aria-label="Notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-outline-variant bg-surface-container-lowest/70 text-on-surface-variant transition-colors duration-state-change hover:bg-surface-container-low hover:text-on-surface"
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-royal-blue ring-2 ring-surface-container-lowest" />
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-12 z-30 w-80 rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-md shadow-md">
                  <div className="mb-2 flex items-center justify-between border-b border-outline-variant pb-2">
                    <span className="font-title text-title-md text-on-surface">
                      Recent Updates
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="text-label-sm text-secondary hover:underline"
                    >
                      Dismiss
                    </button>
                  </div>
                  <ul className="flex flex-col gap-2 text-body-sm text-on-surface-variant">
                    <li>Session authenticated for {user?.email}.</li>
                    <li>Self-RAG PDF indexing ready (13 pages).</li>
                  </ul>
                </div>
              )}

              <button
                type="button"
                onClick={() => setActiveModal("settings")}
                className="flex items-center gap-2 border-l border-outline-variant pl-2 text-left"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary font-label text-label-sm text-on-primary">
                  {initials}
                </div>
                <span className="hidden font-label text-label-md text-on-surface sm:inline">
                  {displayName}
                </span>
                <ChevronDown
                  className="h-4 w-4 text-on-surface-variant"
                  aria-hidden="true"
                />
              </button>
            </div>
          </header>

          {/* Page Content */}
          <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col p-gutter-lg md:p-gutter-xl">
            <div className="flex-1">{children}</div>
          </main>
        </div>

        {/* Help / Settings Modal */}
        {activeModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={
              activeModal === "help" ? "Help and Support" : "Workspace Settings"
            }
          >
            <div className="w-full max-w-lg rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-lg">
              <div className="mb-4 flex items-center justify-between border-b border-outline-variant pb-3">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  {activeModal === "help"
                    ? "RAISE Help & Citation Guidelines"
                    : "Workspace Settings & Account"}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="rounded p-1 text-on-surface-variant hover:bg-surface-container-low"
                  aria-label="Close modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {activeModal === "help" ? (
                <div className="flex flex-col gap-3 text-body-sm text-on-surface-variant">
                  <p>
                    RAISE grounds every AI explanation in indexed academic PDFs
                    and federated metadata from 10 scholarly APIs including
                    Semantic Scholar, OpenAlex, arXiv, Crossref, PubMed, Europe
                    PMC, DOAJ, OpenAIRE, PLOS, and DataCite.
                  </p>
                  <p>
                    Click any citation chip (e.g.,{" "}
                    <span className="font-mono text-mono-sm text-on-tertiary-container">
                      [Paper 2, Page 4]
                    </span>
                    ) in the AI Research Assistant to inspect the exact
                    retrieved passage.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="rounded border border-outline-variant bg-surface p-3 text-body-sm">
                    <p className="font-label text-label-md text-on-surface">
                      Signed in as {displayName}
                    </p>
                    <p className="text-on-surface-variant">
                      {user?.email} · {displayRole}
                    </p>
                  </div>
                  <BackendStatus />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="inline-flex items-center gap-1.5 rounded border border-outline px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-rose-container/50 hover:text-on-rose-container"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
