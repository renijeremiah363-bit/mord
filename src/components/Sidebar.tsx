import React from 'react';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  DollarSign,
  CalendarCheck,
  Library,
  Bus,
  Package,
  MessageSquare,
  BarChart3,
  Settings,
  GraduationCap,
  Wand2,
  ClipboardCheck,
  Briefcase,
  IdCard,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { UserRole } from '../types';
import { ROLE_CONFIGS } from '../data/roleConfig';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  collapsed: boolean;
  setCollapsed: (val: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (val: boolean) => void;
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  darkMode: boolean;
}

const TAB_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  students: Users,
  academics: BookOpen,
  term_wizard: Wand2,
  exams: ClipboardCheck,
  finance: DollarSign,
  staff: Briefcase,
  attendance: CalendarCheck,
  library: Library,
  transport: Bus,
  inventory: Package,
  communication: MessageSquare,
  analytics: BarChart3,
  student_id: IdCard,
  settings: Settings,
};

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
  userRole,
  setUserRole,
  darkMode,
}) => {
  const roleMeta = ROLE_CONFIGS[userRole];

  const sidebarContent = (
    <aside
      className={`h-full flex flex-col border-r transition-all duration-200 ${
        collapsed ? 'w-[72px]' : 'w-64'
      } ${darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}
    >
      {/* Clean Header: MORD Logo + Wordmark ONLY + small hide button in top-right */}
      <div className="h-16 px-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-700 text-white flex items-center justify-center shrink-0 shadow-sm font-black text-base tracking-wider">
            M
          </div>
          {!collapsed && (
            <span className="font-extrabold text-lg tracking-tight text-slate-900 dark:text-white truncate">
              MORD
            </span>
          )}
        </div>

        {/* Desktop small hide/collapse button in top-right corner */}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expand sidebar' : 'Hide sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Hide sidebar'}
          className="hidden md:inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>

        {/* Mobile close drawer button */}
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Role-scoped Flat Navigation List (NO dropdowns, NO school switcher, NO search inside sidebar) */}
      <nav aria-label="Role navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {roleMeta.navItems.map((item) => {
          const Icon = TAB_ICONS[item.tab] || LayoutDashboard;
          const active = currentTab === item.tab;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => {
                setCurrentTab(item.tab);
                setMobileOpen(false);
              }}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors text-left ${
                active
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
              } ${collapsed ? 'justify-center px-2' : ''}`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Role Switcher Footer */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
        {collapsed ? (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title={`Role: ${roleMeta.label} (${roleMeta.userName})`}
            className="w-full h-9 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center"
          >
            {roleMeta.label.slice(0, 2).toUpperCase()}
          </button>
        ) : (
          <div className="space-y-1.5">
            <label
              htmlFor="role-switcher-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              Switch Role View
            </label>
            <select
              id="role-switcher-select"
              value={userRole}
              onChange={(e) => {
                setUserRole(e.target.value as UserRole);
                setMobileOpen(false);
              }}
              className={`w-full px-2.5 py-2 rounded-xl border text-xs font-medium ${
                darkMode
                  ? 'bg-slate-950 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            >
              {(Object.keys(ROLE_CONFIGS) as UserRole[]).map((key) => (
                <option key={key} value={key}>
                  {ROLE_CONFIGS[key].label} — {ROLE_CONFIGS[key].userName}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {roleMeta.description}
            </p>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <div className="hidden md:block h-screen sticky top-0 z-30 shrink-0">
        {sidebarContent}
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
