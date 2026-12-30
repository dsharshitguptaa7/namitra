import { ExternalLink, LogOut, Menu, X, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { User } from '../api/client';

export interface DashboardNavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface DashboardLayoutProps {
  user: User;
  roleTitle: string;
  navItems: DashboardNavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function DashboardLayout({
  user,
  roleTitle,
  navItems,
  activeKey,
  onSelect,
  onLogout,
  children,
}: DashboardLayoutProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const activeLabel = navItems.find((n) => n.key === activeKey)?.label ?? 'Overview';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0E1930] p-5 text-[#FAF7F2]">
      <div className="space-y-6">
        {/* Brand + User */}
        <div className="flex items-center gap-3 border-b border-white/10 pb-5">
          <img
            src="/namitra-logo.svg"
            alt="NAMITRA Logo"
            className="h-11 w-11 shrink-0 rounded-full object-cover border border-[#C59B27]/50 shadow-md"
          />
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#DFC06B]">
              NAMITRA • {roleTitle}
            </div>
            <div className="truncate font-editorial text-xl font-bold text-white">
              {user.full_name}
            </div>
            <div className="truncate text-[11px] text-slate-400">{user.email}</div>
          </div>
        </div>

        {/* Workspace Navigation */}
        <div className="space-y-1.5">
          <div className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Workspace
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = item.key === activeKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    onSelect(item.key);
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[#C59B27] to-[#DFC06B] text-[#0C1528] shadow-md'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isActive ? 'bg-[#0C1528] text-[#DFC06B]' : 'bg-[#C59B27]/25 text-[#DFC06B]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Sign Out */}
      <div className="border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/15"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF7F2]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-72 shrink-0 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="relative h-full w-72 max-w-[85vw] shrink-0 overflow-y-auto shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close Dashboard Menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
          <div
            className="flex-1 bg-black/45 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#14213D]/10 bg-[#FAF7F2]/90 px-4 py-3.5 backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="shrink-0 rounded-lg p-1.5 text-[#14213D] hover:bg-[#F3EDE2] lg:hidden"
              aria-label="Toggle Dashboard Menu"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8A6A16]">
                {roleTitle}
              </div>
              <div className="truncate font-editorial text-lg font-bold text-[#14213D] leading-tight sm:text-xl">
                {activeLabel}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Portal Live
            </span>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#14213D]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#14213D] shadow-xs transition-colors hover:border-[#14213D] sm:px-3.5"
            >
              <span>Public Site</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </header>

        {/* Workspace Body */}
        <div className="flex-1 p-4 sm:p-8">
          <div className="mx-auto max-w-6xl space-y-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
