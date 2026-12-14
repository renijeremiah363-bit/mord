import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bell, Menu, Moon, Search, Sun, X } from 'lucide-react';
import {
  Announcement,
  Exam,
  LibraryBook,
  PendingPaymentRequest,
  SchoolClass,
  SchoolMode,
  Staff,
  Student,
  UserRole,
} from '../types';
import { ROLE_CONFIGS, TAB_TITLES, isTabAllowedForRole } from '../data/roleConfig';
import { formatDateDMY, formatUGX, getSchoolModeLabel } from '../utils/eduflowLogic';

interface TopBarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  onNavigateSubTab?: (tab: string, subTab: string) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  userRole: UserRole;
  schoolMode?: SchoolMode;
  currentTerm: string;
  termOpeningDate?: string;
  termClosingDate?: string;
  globalSearchQuery: string;
  setGlobalSearchQuery: (q: string) => void;
  navigationHistory: string[];
  goBack: () => void;
  onOpenMobileMenu: () => void;
  students: Student[];
  staff: Staff[];
  classes: SchoolClass[];
  activeTeacherId?: string;
  library: LibraryBook[];
  pendingPayments: PendingPaymentRequest[];
  exams: Exam[];
  announcements: Announcement[];
  enableNotifications?: boolean;
  onSelectStudentProfile?: (studentId: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentTab,
  setCurrentTab,
  onNavigateSubTab,
  darkMode,
  setDarkMode,
  userRole,
  schoolMode = 'both',
  currentTerm,
  termOpeningDate,
  termClosingDate,
  globalSearchQuery,
  setGlobalSearchQuery,
  navigationHistory,
  goBack,
  onOpenMobileMenu,
  students,
  staff,
  classes,
  activeTeacherId,
  library,
  pendingPayments,
  exams,
  announcements,
  enableNotifications = true,
  onSelectStudentProfile,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const roleMeta = ROLE_CONFIGS[userRole];
  const canGoBack = navigationHistory.length > 1;

  const searchResults = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (q.length < 2) return null;
    const stuMatches =
      userRole === 'student'
        ? []
        : students
            .filter(
              (s) =>
                s.fullName.toLowerCase().includes(q) ||
                s.admissionNo.toLowerCase().includes(q) ||
                (s.linNumber || '').toLowerCase().includes(q) ||
                s.parentName.toLowerCase().includes(q)
            )
            .slice(0, 4);
    const staffMatches =
      userRole === 'student' || userRole === 'parent'
        ? []
        : staff
            .filter((s) => s.fullName.toLowerCase().includes(q) || s.department.toLowerCase().includes(q))
            .slice(0, 3);
    const bookMatches = library
      .filter((b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q))
      .slice(0, 3);
    if (!stuMatches.length && !staffMatches.length && !bookMatches.length) return { empty: true, stuMatches, staffMatches, bookMatches };
    return { empty: false, stuMatches, staffMatches, bookMatches };
  }, [globalSearchQuery, students, staff, library, userRole]);

  const notifications = useMemo(() => {
    const list: { id: string; title: string; detail: string; tab?: string; subTab?: string }[] = [];
    const waitingPay = pendingPayments.filter((p) => p.status === 'Waiting Approval');
    if (waitingPay.length > 0 && (userRole === 'head_teacher' || userRole === 'bursar' || userRole === 'admin')) {
      list.push({
        id: 'notif-pay',
        title: `${waitingPay.length} payment request(s) waiting approval`,
        detail: `${waitingPay[0].payee} · ${formatUGX(waitingPay[0].amount)}`,
        tab: 'finance',
      });
    }

    // Class Teacher Verification notifications (Submitted by subject teacher -> Class Teacher tags tick)
    const myClassIds = new Set(classes.filter((c) => c.classTeacherId === activeTeacherId).map((c) => c.id));
    const classTeacherPending = exams.filter((e) => e.status === 'Submitted' && myClassIds.has(e.classId));
    if (classTeacherPending.length > 0 && userRole === 'teacher') {
      const clsName = classes.find((c) => c.id === classTeacherPending[0].classId)?.name || classTeacherPending[0].classId;
      list.push({
        id: 'notif-ct-verify',
        title: `${classTeacherPending.length} mark sheet(s) awaiting your Class Teacher tick ✓`,
        detail: `${classTeacherPending[0].name} (${clsName}) — click to open & approve`,
        tab: 'exams',
        subTab: 'approval',
      });
    }

    // DOS & Admin exam approval notifications
    const verifiedForDos = exams.filter((e) => e.status === 'ClassTeacherVerified');
    const submittedAll = exams.filter((e) => e.status === 'Submitted');
    if ((verifiedForDos.length > 0 || submittedAll.length > 0) && (userRole === 'dos' || userRole === 'head_teacher' || userRole === 'admin')) {
      const target = verifiedForDos[0] || submittedAll[0];
      list.push({
        id: 'notif-dos-ex',
        title: verifiedForDos.length
          ? `${verifiedForDos.length} Class-Teacher verified mark sheet(s) ready for DOS approval`
          : `${submittedAll.length} mark sheet(s) pending Class Teacher verification`,
        detail: `${target.name} · Open Marks Review`,
        tab: 'exams',
        subTab: 'approval',
      });
    }

    announcements.slice(0, 2).forEach((a) => {
      list.push({
        id: `notif-${a.id}`,
        title: a.title,
        detail: `Notice by ${a.author}`,
        tab: 'communication',
      });
    });
    return list;
  }, [pendingPayments, exams, announcements, userRole, classes, activeTeacherId]);

  return (
    <header
      className={`sticky top-0 z-20 border-b backdrop-blur-md ${
        darkMode
          ? 'bg-slate-950/90 border-slate-800 text-slate-100'
          : 'bg-white/90 border-slate-200 text-slate-900'
      }`}
    >
      {/* Top Row: Menu, Back button, Title, Term, Theme, Notifications */}
      <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={goBack}
            disabled={!canGoBack}
            aria-label="Go back to previous page"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              canGoBack
                ? 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                : 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="min-w-0 ml-1">
            <h1 className="text-sm sm:text-base font-bold truncate text-slate-900 dark:text-white">
              {TAB_TITLES[currentTab] || 'MORD'}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {roleMeta.userName} &bull; {roleMeta.label} &bull; {getSchoolModeLabel(schoolMode)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap pr-1">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">{currentTerm}</span>
            {termOpeningDate && termClosingDate && (
              <span className="text-slate-400 dark:text-slate-500">
                &middot; {formatDateDMY(termOpeningDate)} &ndash; {formatDateDMY(termClosingDate)}
              </span>
            )}
          </span>

          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap shrink-0"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            <span className="hidden lg:inline">{darkMode ? 'Light' : 'Dark'}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Open notifications"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 relative"
            >
              <Bell className="w-4 h-4" />
              {enableNotifications && notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                className={`absolute right-0 mt-2 w-80 rounded-2xl border shadow-xl p-3 z-40 space-y-2 ${
                  darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Updates &amp; Tasks</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500 p-2">All caught up.</p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        if (n.tab && isTabAllowedForRole(userRole, n.tab)) {
                          if (n.subTab && onNavigateSubTab) {
                            onNavigateSubTab(n.tab, n.subTab);
                          } else {
                            setCurrentTab(n.tab);
                          }
                        }
                        setNotifOpen(false);
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{n.detail}</div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Second Row Right Below Header: Quick Search Bar */}
      <div className="px-4 sm:px-6 pb-2.5 pt-0.5 relative">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={globalSearchQuery}
            onChange={(e) => setGlobalSearchQuery(e.target.value)}
            placeholder="Quick search student, admission number, staff member, or library book..."
            aria-label="Global quick search"
            className={`w-full pl-9 pr-8 py-1.5 rounded-xl border text-xs sm:text-sm ${
              darkMode
                ? 'bg-slate-900 border-slate-800 text-white placeholder:text-slate-500'
                : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
            }`}
          />
          {globalSearchQuery && (
            <button
              type="button"
              onClick={() => setGlobalSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {searchResults && (
          <div
            className={`absolute left-4 sm:left-6 right-4 sm:right-auto sm:w-[540px] mt-1.5 rounded-2xl border shadow-xl p-3 z-40 space-y-2 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            {searchResults.empty ? (
              <p className="text-xs text-slate-500 p-1">No matching students, staff, or books found.</p>
            ) : (
              <>
                {searchResults.stuMatches.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      if (onSelectStudentProfile && isTabAllowedForRole(userRole, 'students')) {
                        onSelectStudentProfile(s.id);
                      } else if (isTabAllowedForRole(userRole, 'students')) {
                        setCurrentTab('students');
                      }
                      setGlobalSearchQuery('');
                    }}
                    className="w-full flex items-center justify-between text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                  >
                    <span>
                      <strong className="text-slate-900 dark:text-white">{s.fullName}</strong>{' '}
                      <span className="text-slate-500">({s.admissionNo})</span>
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">Student</span>
                  </button>
                ))}
                {searchResults.staffMatches.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      if (isTabAllowedForRole(userRole, 'staff')) setCurrentTab('staff');
                      setGlobalSearchQuery('');
                    }}
                    className="w-full flex items-center justify-between text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                  >
                    <span>
                      <strong className="text-slate-900 dark:text-white">{st.fullName}</strong>{' '}
                      <span className="text-slate-500">&bull; {st.department}</span>
                    </span>
                    <span className="text-sky-600 dark:text-sky-400 font-medium">{st.role}</span>
                  </button>
                ))}
                {searchResults.bookMatches.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      if (isTabAllowedForRole(userRole, 'library')) setCurrentTab('library');
                      setGlobalSearchQuery('');
                    }}
                    className="w-full flex items-center justify-between text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                  >
                    <span>
                      <strong className="text-slate-900 dark:text-white">{b.title}</strong>{' '}
                      <span className="text-slate-500">&bull; {b.availableCopies} free</span>
                    </span>
                    <span className="text-amber-600 dark:text-amber-400 font-medium">Book</span>
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
