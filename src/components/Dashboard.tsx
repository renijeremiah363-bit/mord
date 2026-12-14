import React from 'react';
import {
  Users,
  Wallet,
  TrendingUp,
  CheckCircle2,
  ClipboardCheck,
  Calendar,
  BookOpen,
  Briefcase,
  AlertTriangle,
  IdCard,
  Bell,
  Clock,
  Wand2,
  ArrowRight,
  GraduationCap,
  Lock,
  Unlock,
  Presentation,
} from 'lucide-react';
import {
  Announcement,
  AoiAssessment,
  AppSettings,
  AuditEntry,
  BookBorrowRecord,
  Exam,
  ExamSet,
  Expense,
  FeeTransaction,
  LeaveRequest,
  LibraryBook,
  Payslip,
  PendingPaymentRequest,
  SchoolBudget,
  SchoolClass,
  SchoolEvent,
  SchoolLoan,
  SchoolMode,
  Staff,
  StaffAttendanceRecord,
  Student,
  StudentAttendanceRow,
  StudentMark,
  Subject,
  TimetableEntry,
  UserRole,
  VendorBill,
} from '../types';
import {
  aggregateClassExamAverages,
  computeMarkTotal,
  formatDateDMY,
  formatUGX,
  getActiveLevelGroupsForMode,
  getClassTeacherClasses,
  getSchoolModeLabel,
} from '../utils/eduflowLogic';
import { BarChartCard, DoughnutChartCard, GroupedBarChartCard } from './InteractiveCharts';

interface DashboardProps {
  userRole: UserRole;
  students: Student[];
  staff: Staff[];
  classes: SchoolClass[];
  subjects: Subject[];
  timetable: TimetableEntry[];
  exams: Exam[];
  examSets?: ExamSet[];
  aoiAssessments?: AoiAssessment[];
  marks: StudentMark[];
  fees: FeeTransaction[];
  expenses: Expense[];
  budgets: SchoolBudget[];
  vendorBills: VendorBill[];
  loans?: SchoolLoan[];
  pendingPayments: PendingPaymentRequest[];
  payslips: Payslip[];
  studentAttendance: StudentAttendanceRow[];
  staffAttendance: StaffAttendanceRecord[];
  leaveRequests: LeaveRequest[];
  library: LibraryBook[];
  borrows: BookBorrowRecord[];
  announcements: Announcement[];
  events: SchoolEvent[];
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  setCurrentTab: (tab: string) => void;
  onNavigateSubTab: (tab: string, subTab?: string) => void;
  onOpenStudentProfile: (studentId: string) => void;
  onOpenAnalyticsMode: (
    mode: 'marksheet' | 'academic' | 'comparison' | 'financial',
    classId?: string
  ) => void;
  onAddAudit?: (action: string, details: string, category?: AuditEntry['category']) => void;
  onToast?: (msg: string) => void;
  darkMode: boolean;
}

interface KpiCardProps {
  label: string;
  value: string;
  helper?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'emerald' | 'amber' | 'rose' | 'sky' | 'slate';
  onClick?: () => void;
  darkMode: boolean;
}

const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  helper,
  icon: Icon,
  tone = 'emerald',
  onClick,
  darkMode,
}) => {
  const toneStyles: Record<string, string> = {
    emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
    sky: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
    slate: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-2xl border p-4 transition-all w-full group ${
        darkMode
          ? 'bg-slate-900 border-slate-800 hover:border-emerald-600/60'
          : 'bg-white border-slate-200 hover:border-emerald-400 shadow-sm'
      } ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-snug">{label}</div>
          <div
            className={`font-bold tabular-nums text-slate-900 dark:text-white mt-1 leading-tight ${
              value.startsWith('UGX ') && value.length > 12
                ? 'text-[15px] sm:text-base whitespace-nowrap'
                : 'text-base xl:text-lg'
            }`}
          >
            {value}
          </div>
          {helper && (
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1 leading-snug">
              <span>{helper}</span>
              {onClick && (
                <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-emerald-500 shrink-0" />
              )}
            </div>
          )}
        </div>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${toneStyles[tone]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
    </button>
  );
};

const QuickTasksStrip: React.FC<{
  tasks: { label: string; onClick: () => void; primary?: boolean }[];
  darkMode: boolean;
}> = ({ tasks, darkMode }) => (
  <div
    className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 ${
      darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
    }`}
  >
    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
      Quick Tasks:
    </span>
    <div className="flex flex-wrap items-center gap-2">
      {tasks.map((t) => (
        <button
          key={t.label}
          type="button"
          onClick={t.onClick}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
            t.primary
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  </div>
);

export const Dashboard: React.FC<DashboardProps> = ({
  userRole,
  students,
  staff,
  classes,
  subjects,
  timetable,
  exams,
  examSets = [],
  aoiAssessments = [],
  marks,
  fees,
  expenses,
  budgets,
  vendorBills,
  loans = [],
  pendingPayments,
  payslips,
  studentAttendance,
  staffAttendance,
  leaveRequests,
  library,
  borrows,
  announcements,
  events,
  settings,
  setSettings,
  setCurrentTab,
  onNavigateSubTab,
  onOpenStudentProfile,
  onOpenAnalyticsMode,
  onAddAudit,
  onToast,
  darkMode,
}) => {
  // Shared computed metrics (100% live from app records)
  const postedFees = fees.filter((f) => f.status === 'Posted');
  const totalCollected = postedFees.reduce((s, f) => s + f.amount, 0);
  const totalOwed = students.reduce((s, st) => s + st.feesBalance, 0);
  const totalBilled = students.reduce((s, st) => s + st.feesBilled, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const totalBudget = budgets.reduce((s, b) => s + b.plannedAmount, 0);
  const unpaidBills = vendorBills.filter((b) => b.status !== 'Paid');
  const unpaidBillsAmount = unpaidBills.reduce((s, b) => s + (b.amount - b.paidAmount), 0);
  const waitingPayments = pendingPayments.filter((p) => p.status === 'Waiting Approval');
  const waitingExams = exams.filter((e) => e.status === 'Submitted');
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'Pending');
  const passMark = settings.passMark ?? 50;
  const attTarget = settings.attendanceTarget ?? 85;

  // Attendance Today / Latest
  const presentStudents = studentAttendance.filter((a) => a.status === 'Present').length;
  const attRate =
    studentAttendance.length > 0
      ? Math.round((presentStudents / studentAttendance.length) * 100)
      : 0;

  // Class performance averages strictly from live marks (zero hardcoded fallback)
  const classPerfData = aggregateClassExamAverages(classes, exams, marks, examSets, aoiAssessments).map((row) => ({
    id: row.classId,
    label: row.shortLabel,
    value: row.average,
    subLabel: `${row.entriesCount} mark row(s)`,
  }));

  // Fees Collected vs Expected by Class
  const feeByClass = classes.slice(0, 5).map((cls) => {
    const clsStudents = students.filter((s) => s.classId === cls.id);
    const expected = clsStudents.reduce((a, b) => a + b.feesBilled, 0);
    const balance = clsStudents.reduce((a, b) => a + b.feesBalance, 0);
    return {
      id: cls.id,
      label: cls.name.match(/\(([^)]+)\)/)?.[1] || cls.name,
      primary: Math.max(0, expected - balance),
      secondary: expected,
    };
  });

  // Money Spent vs Budget by Category
  const spendVsBudget = budgets.slice(0, 5).map((b) => {
    const spent = expenses
      .filter((e) => e.category === b.category)
      .reduce((sum, e) => sum + e.amount, 0);
    return {
      id: b.id,
      label: b.category.split(' ')[0],
      primary: spent,
      secondary: b.plannedAmount,
    };
  });

  // Channel split for Bursar
  const channelColors: Record<string, string> = {
    'Bank Deposit': '#10b981',
    'MTN MoMo': '#f59e0b',
    'Airtel Money': '#ef4444',
    Cash: '#0ea5e9',
  };
  const channelSlices = (['Bank Deposit', 'MTN MoMo', 'Airtel Money', 'Cash'] as const).map((ch) => ({
    label: ch,
    value: postedFees.filter((f) => f.paymentMethod === ch).reduce((s, f) => s + f.amount, 0),
    color: channelColors[ch],
  }));

  // ==========================
  // ROLE 0: DIRECTOR OF STUDIES (DOS)
  // ==========================
  if (userRole === 'dos') {
    const classTeacherVerifiedCount = exams.filter((e) => e.status === 'ClassTeacherVerified').length;
    const pendingReviewCount = exams.filter(
      (e) => e.status === 'ClassTeacherVerified' || e.status === 'Submitted'
    ).length;
    const unebSubmittedCount = exams.filter((e) => e.unebSubmitted).length;
    const activeLevels = getActiveLevelGroupsForMode(settings.schoolMode);
    const levelCounts = activeLevels.map((lvl) => ({
      label: lvl,
      value: students.filter((s) => {
        const cls = classes.find((c) => c.id === s.classId);
        return (s.levelGroup || cls?.levelGroup) === lvl;
      }).length,
    }));

    return (
      <div className="space-y-6">
        <QuickTasksStrip
          darkMode={darkMode}
          tasks={[
            { label: 'Class Mark Sheet & Assembly', primary: true, onClick: () => onOpenAnalyticsMode('marksheet') },
            { label: 'Create Exam Set', onClick: () => onNavigateSubTab('exams', 'entry') },
            { label: 'Approve Results', onClick: () => onNavigateSubTab('exams', 'approval') },
            { label: 'Subjects & Auto-Timetable', onClick: () => setCurrentTab('academics') },
            { label: 'Register Learner & Photo', onClick: () => setCurrentTab('students') },
            { label: 'UNEB Marks Portal', onClick: () => onNavigateSubTab('exams', 'uneb') },
            { label: 'Per-Level Grading', onClick: () => onNavigateSubTab('exams', 'grading') },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <KpiCard
            label="Enrolled Learners"
            value={String(students.length)}
            helper="Register learner, photo & combination"
            icon={Users}
            tone="emerald"
            onClick={() => setCurrentTab('students')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Teacher Marks Entry"
            value={settings.marksEntryOpen ? 'OPEN' : 'CLOSED'}
            helper={settings.marksEntryOpen ? 'Click to lock teacher marks entry' : 'Click to open marks entry'}
            icon={settings.marksEntryOpen ? Unlock : Lock}
            tone={settings.marksEntryOpen ? 'emerald' : 'rose'}
            onClick={() =>
              setSettings((prev) => ({ ...prev, marksEntryOpen: !prev.marksEntryOpen }))
            }
            darkMode={darkMode}
          />
          <KpiCard
            label="Ready for DOS Publish"
            value={String(pendingReviewCount)}
            helper={`${classTeacherVerifiedCount} Class Teacher verified ✓`}
            icon={ClipboardCheck}
            tone={pendingReviewCount > 0 ? 'amber' : 'emerald'}
            onClick={() => onNavigateSubTab('exams', 'approval')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Exam Sets & Curriculum"
            value={`${examSets.length} Sets · ${subjects.length} Subj`}
            helper={`${subjects.filter((s) => s.isCompulsory).length} Compulsory · ${
              subjects.filter((s) => !s.isCompulsory).length
            } Optional`}
            icon={BookOpen}
            tone="sky"
            onClick={() => onNavigateSubTab('exams', 'entry')}
            darkMode={darkMode}
          />
          <KpiCard
            label="UNEB Portal & Assembly"
            value={`${unebSubmittedCount} Submitted`}
            helper="PLE / UCE / UACE & Assembly Brief"
            icon={Presentation}
            tone="emerald"
            onClick={() => onNavigateSubTab('exams', 'uneb')}
            darkMode={darkMode}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarChartCard
            title="Class Exam Average (%)"
            subtitle="Click any class bar to open full Class Mark Sheet & Academic Assembly"
            data={classPerfData}
            unitSuffix="%"
            targetValue={passMark}
            targetLabel={`Pass Mark (${passMark}%)`}
            onSelectBar={(item) => onOpenAnalyticsMode('marksheet', item.id)}
            onCardClick={() => onOpenAnalyticsMode('marksheet')}
            darkMode={darkMode}
          />
          <BarChartCard
            title="Enrolled Learners by School Level"
            subtitle="Uganda Primary, O-Level, and A-Level student distribution"
            data={levelCounts}
            actionLabel="Curriculum & Combinations"
            onSelectBar={() => onNavigateSubTab('settings', 'curriculum')}
            onCardClick={() => onNavigateSubTab('settings', 'curriculum')}
            darkMode={darkMode}
          />
        </div>

        <div
          className={`rounded-2xl border p-5 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Exam Approval &amp; Class Teacher Tick (✓) Pipeline
              </h3>
              <p className="text-xs text-slate-500">
                Class teachers verify teacher marks first with a tick (✓), then DOS approves &amp; publishes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSubTab('exams', 'approval')}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Open Approval Queue &rarr;
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3">Exam Sheet</th>
                  <th className="py-2 pr-3">Class</th>
                  <th className="py-2 pr-3">Exam Set</th>
                  <th className="py-2 pr-3">Class Teacher ✓</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {exams.slice(0, 6).map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-2 pr-3 font-semibold">{ex.name}</td>
                    <td className="py-2 pr-3">
                      {classes.find((c) => c.id === ex.classId)?.name || ex.classId}
                    </td>
                    <td className="py-2 pr-3 text-slate-500">{ex.examSetName || 'Term Exam'}</td>
                    <td className="py-2 pr-3">
                      {ex.classTeacherVerified ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold">
                          ✓ {ex.classTeacherVerifiedBy || 'Verified'}
                        </span>
                      ) : (
                        <span className="text-slate-400">Pending CT Tick</span>
                      )}
                    </td>
                    <td className="py-2 font-semibold">{ex.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ==========================
  // ROLE 1: HEAD TEACHER
  // ==========================
  if (userRole === 'head_teacher') {
    const netPayroll = payslips.reduce((s, p) => s + p.netSalary, 0);
    return (
      <div className="space-y-6">
        <QuickTasksStrip
          darkMode={darkMode}
          tasks={[
            {
              label: 'Class Mark Sheet & Reports',
              primary: true,
              onClick: () => onOpenAnalyticsMode('marksheet'),
            },
            { label: 'Review Waiting Marks', onClick: () => onNavigateSubTab('exams', 'approval') },
            { label: 'Approve Payments', onClick: () => onNavigateSubTab('finance', 'approvals') },
            { label: 'Exness Trend Charts', onClick: () => onOpenAnalyticsMode('academic') },
            { label: 'School & App Settings', onClick: () => setCurrentTab('settings') },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <KpiCard
            label="Total Students"
            value={String(students.length)}
            helper="View full directory"
            icon={Users}
            tone="emerald"
            onClick={() => onNavigateSubTab('students', 'directory')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Active Staff"
            value={String(staff.filter((s) => s.status === 'Active').length)}
            helper="Staff & attendance"
            icon={Briefcase}
            tone="sky"
            onClick={() => onNavigateSubTab('staff', 'directory')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Money Collected"
            value={formatUGX(totalCollected)}
            helper={`${Math.round((totalCollected / Math.max(1, totalBilled)) * 100)}% of expected`}
            icon={Wallet}
            tone="emerald"
            onClick={() => onNavigateSubTab('finance', 'receipts')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Money Still Owed"
            value={formatUGX(totalOwed)}
            helper="Open cashbook & receipts"
            icon={AlertTriangle}
            tone="amber"
            onClick={() => onNavigateSubTab('finance', 'budgets')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Money Spent"
            value={formatUGX(totalExpenses)}
            helper={`Budget: ${formatUGX(totalBudget)}`}
            icon={TrendingUp}
            tone="slate"
            onClick={() => onNavigateSubTab('finance', 'cashbook')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Marks Waiting Approval"
            value={String(waitingExams.length)}
            helper={waitingExams.length ? 'Needs review & publish' : 'All marks reviewed'}
            icon={ClipboardCheck}
            tone={waitingExams.length ? 'amber' : 'emerald'}
            onClick={() => onNavigateSubTab('exams', 'approval')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Payments Waiting Approval"
            value={String(waitingPayments.length)}
            helper="Approve or decline"
            icon={CheckCircle2}
            tone={waitingPayments.length ? 'rose' : 'emerald'}
            onClick={() => onNavigateSubTab('finance', 'approvals')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Student Attendance"
            value={`${attRate}%`}
            helper="Open attendance log"
            icon={Calendar}
            tone="emerald"
            onClick={() => setCurrentTab('attendance')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Monthly Payroll Total"
            value={formatUGX(netPayroll)}
            helper="Read-only salary summary"
            icon={Briefcase}
            tone="sky"
            onClick={() => onNavigateSubTab('finance', 'payroll')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Academic Analysis"
            value="Mark Sheet"
            helper="Full screen table, graphs & reports"
            icon={GraduationCap}
            tone="emerald"
            onClick={() => onOpenAnalyticsMode('marksheet')}
            darkMode={darkMode}
          />
        </div>

        {/* 4 Clickable Graphs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarChartCard
            title="Class Exam Average (%)"
            subtitle="Click a bar or card to open that class in Academic Mark Sheet Analysis"
            data={classPerfData}
            unitSuffix="%"
            targetValue={passMark}
            targetLabel={`Pass Mark (${passMark}%)`}
            onSelectBar={(item) => onOpenAnalyticsMode('marksheet', item.id)}
            onCardClick={() => onOpenAnalyticsMode('marksheet')}
            darkMode={darkMode}
          />
          <GroupedBarChartCard
            title="Fees Collected vs Expected"
            subtitle="Click graph to open Financial Cashflow analytics"
            primaryLabel="Collected"
            secondaryLabel="Expected"
            data={feeByClass}
            onSelectBar={() => onOpenAnalyticsMode('financial')}
            onCardClick={() => onOpenAnalyticsMode('financial')}
            darkMode={darkMode}
          />
          <GroupedBarChartCard
            title="Money Spent vs Term Budget"
            subtitle="Click graph to inspect budget variance"
            primaryLabel="Spent"
            secondaryLabel="Planned Budget"
            data={spendVsBudget}
            onSelectBar={() => onNavigateSubTab('finance', 'budgets')}
            onCardClick={() => onOpenAnalyticsMode('financial')}
            darkMode={darkMode}
          />
          <BarChartCard
            title="Class Attendance Overview (%)"
            subtitle="Click to open daily attendance summary"
            data={classes.map((c) => {
              const rows = studentAttendance.filter((r) => r.classId === c.id);
              const pct = rows.length
                ? Math.round((rows.filter((r) => r.status === 'Present').length / rows.length) * 100)
                : 0;
              return { id: c.id, label: c.name.match(/\(([^)]+)\)/)?.[1] || c.name, value: pct };
            })}
            unitSuffix="%"
            targetValue={attTarget}
            targetLabel={`Target ${attTarget}%`}
            actionLabel="Open Attendance"
            onSelectBar={() => setCurrentTab('attendance')}
            onCardClick={() => setCurrentTab('attendance')}
            darkMode={darkMode}
          />
        </div>

        {/* Notices + Events */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div
            className={`rounded-2xl border p-5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-500" />
                Latest School Notices
              </h3>
              <button
                type="button"
                onClick={() => onNavigateSubTab('communication', 'notices')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Manage Notices &rarr;
              </button>
            </div>
            <div className="space-y-3">
              {announcements.slice(0, 3).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onNavigateSubTab('communication', 'notices')}
                  className="w-full text-left p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">{a.title}</span>
                    <span className="text-[11px] text-slate-500 tabular-nums shrink-0">{formatDateDMY(a.date)}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{a.message}</p>
                </button>
              ))}
            </div>
          </div>

          <div
            className={`rounded-2xl border p-5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-500" />
                Upcoming School Events
              </h3>
              <button
                type="button"
                onClick={() => onNavigateSubTab('communication', 'events')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                View Calendar &rarr;
              </button>
            </div>
            <div className="space-y-3">
              {events.slice(0, 3).map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onNavigateSubTab('communication', 'events')}
                  className="w-full text-left p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">{ev.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {ev.audience} &bull; {ev.category}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold tabular-nums whitespace-nowrap shrink-0">
                    {formatDateDMY(ev.startDate)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================
  // ROLE 2: DEPUTY HEAD TEACHER
  // ==========================
  if (userRole === 'deputy_head') {
    const presentStaff = staffAttendance.filter((s) => s.status === 'Present' || s.status === 'Late').length;
    const recentAbsences = studentAttendance.filter((a) => a.status !== 'Present');
    return (
      <div className="space-y-6">
        <QuickTasksStrip
          darkMode={darkMode}
          tasks={[
            { label: 'Daily Attendance Register', primary: true, onClick: () => setCurrentTab('attendance') },
            { label: 'View Classes & Timetable', onClick: () => setCurrentTab('academics') },
            { label: 'Teachers & Salaries', onClick: () => onNavigateSubTab('staff', 'directory') },
            { label: 'Term Fee Structures', onClick: () => onNavigateSubTab('finance', 'structures') },
            { label: 'Opening & Closing Events', onClick: () => onNavigateSubTab('communication', 'events') },
            { label: 'School Settings', onClick: () => setCurrentTab('settings') },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <KpiCard
            label="Active Term (Read-Only)"
            value={settings.currentTerm}
            helper={
              settings.termOpeningDate && settings.termClosingDate
                ? `${formatDateDMY(settings.termOpeningDate)} – ${formatDateDMY(settings.termClosingDate)}`
                : 'Managed by System Admin'
            }
            icon={Calendar}
            tone="emerald"
            onClick={() => onNavigateSubTab('communication', 'events')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Timetable Lessons"
            value={String(timetable.length)}
            helper="View class & teacher schedule"
            icon={Clock}
            tone="sky"
            onClick={() => setCurrentTab('academics')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Student Attendance"
            value={`${attRate}%`}
            helper="Daily register overview"
            icon={Calendar}
            tone="emerald"
            onClick={() => setCurrentTab('attendance')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Marks Waiting Review"
            value={String(waitingExams.length)}
            helper="Check teacher submissions"
            icon={ClipboardCheck}
            tone="amber"
            onClick={() => onNavigateSubTab('exams', 'approval')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Staff Checked In"
            value={`${presentStaff}/${staff.length}`}
            helper="View staff roles & attendance"
            icon={Briefcase}
            tone="sky"
            onClick={() => onNavigateSubTab('staff', 'attendance')}
            darkMode={darkMode}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarChartCard
            title="Class Exam Performance (%)"
            subtitle="Click a bar or card to open Class Performance Comparison"
            data={classPerfData}
            unitSuffix="%"
            targetValue={passMark}
            targetLabel={`Pass ${passMark}%`}
            onSelectBar={(item) => onOpenAnalyticsMode('comparison', item.id)}
            onCardClick={() => onOpenAnalyticsMode('comparison')}
            darkMode={darkMode}
          />

          <div
            className={`rounded-2xl border p-5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900 dark:text-white">Recent Student Absences &amp; Lates</h3>
              <button
                type="button"
                onClick={() => setCurrentTab('attendance')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Open Register &rarr;
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Class</th>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentAbsences.map((row) => {
                    const stu = students.find((s) => s.id === row.studentId);
                    const cls = classes.find((c) => c.id === row.classId);
                    return (
                      <tr
                        key={row.id}
                        onClick={() => onOpenStudentProfile(row.studentId)}
                        className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">
                          {stu?.fullName || row.studentId}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{cls?.name || row.classId}</td>
                        <td className="py-2.5 pr-3 tabular-nums text-slate-500">{formatDateDMY(row.date)}</td>
                        <td className="py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-md font-semibold ${
                              row.status === 'Absent'
                                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {recentAbsences.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-slate-500">
                        No recent absences recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================
  // ROLE 3: BURSAR (EXPANDED DASHBOARD)
  // ==========================
  if (userRole === 'bursar') {
    const collectionPct = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;
    const grossPayroll = payslips.reduce((s, p) => s + p.basicSalary + p.allowances, 0);
    const owingStudents = [...students]
      .filter((s) => s.feesBalance > 0)
      .sort((a, b) => b.feesBalance - a.feesBalance);

    return (
      <div className="space-y-6">
        <QuickTasksStrip
          darkMode={darkMode}
          tasks={[
            { label: 'Student Fee Balances Ledger', primary: true, onClick: () => onNavigateSubTab('finance', 'ledger') },
            { label: 'Record Fee Payment', onClick: () => onNavigateSubTab('finance', 'receipts') },
            { label: 'Auto Financial Report', onClick: () => onOpenAnalyticsMode('financial') },
            { label: 'Who Owes Fees', onClick: () => onNavigateSubTab('finance', 'defaulters') },
            { label: 'Payroll & Payslips', onClick: () => onNavigateSubTab('finance', 'payroll') },
            { label: 'Activity Audit Log', onClick: () => onNavigateSubTab('settings', 'audit') },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <KpiCard
            label="Expected to Collect"
            value={formatUGX(totalBilled)}
            helper={`${students.length} enrolled learners`}
            icon={Wallet}
            tone="sky"
            onClick={() => onNavigateSubTab('finance', 'ledger')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Fees Collected"
            value={formatUGX(totalCollected)}
            helper={`${collectionPct}% recovery rate`}
            icon={CheckCircle2}
            tone="emerald"
            onClick={() => onNavigateSubTab('finance', 'receipts')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Money Still Owed"
            value={formatUGX(totalOwed)}
            helper={`${owingStudents.length} student(s) with balance`}
            icon={AlertTriangle}
            tone="amber"
            onClick={() => onNavigateSubTab('finance', 'defaulters')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Expenses & Payroll"
            value={formatUGX(totalExpenses + grossPayroll)}
            helper={`Expenses ${formatUGX(totalExpenses)}`}
            icon={TrendingUp}
            tone="slate"
            onClick={() => onNavigateSubTab('finance', 'cashbook')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Unpaid Vendor Bills"
            value={formatUGX(unpaidBillsAmount)}
            helper={`${unpaidBills.length} open supplier bill(s)`}
            icon={AlertTriangle}
            tone={unpaidBillsAmount > 0 ? 'rose' : 'emerald'}
            onClick={() => onOpenAnalyticsMode('financial')}
            darkMode={darkMode}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <GroupedBarChartCard
            title="Fees Collected vs Expected by Class"
            subtitle="Click any class bar or card to open Full Financial Analysis"
            primaryLabel="Collected"
            secondaryLabel="Expected"
            data={feeByClass}
            onSelectBar={() => onOpenAnalyticsMode('financial')}
            onCardClick={() => onOpenAnalyticsMode('financial')}
            darkMode={darkMode}
          />
          <DoughnutChartCard
            title="Fee Collection by Payment Channel"
            subtitle="Click to open Financial Report & Cashflow Indicators"
            centerLabel="Collected"
            centerValue={formatUGX(totalCollected)}
            slices={channelSlices}
            onCardClick={() => onOpenAnalyticsMode('financial')}
            darkMode={darkMode}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <GroupedBarChartCard
            title="Term Expenses vs Planned Budget"
            subtitle="Click to inspect Exness-style cashflow & budget variance"
            primaryLabel="Spent"
            secondaryLabel="Budget"
            data={spendVsBudget}
            onSelectBar={() => onNavigateSubTab('finance', 'budgets')}
            onCardClick={() => onOpenAnalyticsMode('financial')}
            darkMode={darkMode}
          />

          <div
            className={`rounded-2xl border p-5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">Students Owing Fees</h3>
                <p className="text-xs text-slate-500">Click any student to open their full 8-tab profile</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSubTab('finance', 'defaulters')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
              >
                View All ({owingStudents.length}) &rarr;
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Class</th>
                    <th className="py-2 pr-3 text-right">Balance</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                  {owingStudents.slice(0, 5).map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => onOpenStudentProfile(s.id)}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">
                        {s.fullName}
                        <span className="block text-[11px] text-slate-500 font-normal">
                          {s.admissionNo} &bull; {s.parentPhone}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                        {classes.find((c) => c.id === s.classId)?.name || s.classId}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-amber-600 dark:text-amber-400">
                        {formatUGX(s.feesBalance)}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateSubTab('finance', 'receipts');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold text-[11px] whitespace-nowrap"
                        >
                          Post Fee
                        </button>
                      </td>
                    </tr>
                  ))}
                  {owingStudents.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-slate-500">
                        All students have cleared their balances.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Recent Fee Receipts */}
        <div
          className={`rounded-2xl border p-5 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Latest Official Fee Receipts</h3>
              <p className="text-xs text-slate-500">Live fee payments posted this term</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSubTab('finance', 'receipts')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Open Receipts &amp; Post Payment &rarr;
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3">Receipt No</th>
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Channel</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {postedFees.slice(0, 5).map((f) => (
                  <tr
                    key={f.id}
                    onClick={() => onOpenStudentProfile(f.studentId)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="py-2 pr-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {f.receiptNo}
                    </td>
                    <td className="py-2 pr-3 font-medium text-slate-900 dark:text-white">{f.studentName}</td>
                    <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">{f.paymentMethod}</td>
                    <td className="py-2 pr-3 text-slate-500">{formatDateDMY(f.date)}</td>
                    <td className="py-2 text-right font-bold">{formatUGX(f.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ==========================
  // ROLE 4: TEACHER
  // ==========================
  if (userRole === 'teacher') {
    const teacherId = settings.activeTeacherId || 'st-04';
    const activeTeacherProfile = staff.find((s) => s.id === teacherId);
    const myClasses = timetable.filter((t) => t.teacherId === teacherId);
    const uniqueClassIds = [...new Set(myClasses.map((t) => t.classId))];
    const myClassTeacherClasses = getClassTeacherClasses(classes, teacherId);
    const classTeacherClassIds = new Set(myClassTeacherClasses.map((c) => c.id));
    const myDraftExams = exams.filter(
      (e) =>
        (e.teacherId === teacherId || uniqueClassIds.includes(e.classId)) &&
        (e.status === 'Draft' || e.status === 'Returned')
    );
    const pendingVerifyForClassTeacher = exams.filter(
      (e) => e.status === 'Submitted' && classTeacherClassIds.has(e.classId)
    );
    const myPerfData = classPerfData.filter(
      (row) => uniqueClassIds.includes(row.id) || classTeacherClassIds.has(row.id)
    );
    const classTeacherStudentCount = students.filter(
      (s) => classTeacherClassIds.has(s.classId) && s.status === 'Active'
    ).length;

    return (
      <div className="space-y-6">
        {/* Class Teacher Assignment Banner */}
        <div
          className={`rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 ${
            myClassTeacherClasses.length > 0
              ? darkMode
                ? 'bg-emerald-950/35 border-emerald-800/60'
                : 'bg-emerald-50/70 border-emerald-200 shadow-sm'
              : darkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                {myClassTeacherClasses.length > 0
                  ? 'Class Teacher Responsibility'
                  : 'Subject Teacher Profile'}
              </span>
              {activeTeacherProfile && (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  &bull; {activeTeacherProfile.fullName}
                </span>
              )}
            </div>
            {myClassTeacherClasses.length > 0 ? (
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {myClassTeacherClasses.map((cls) => {
                    const clsCount = students.filter(
                      (s) => s.classId === cls.id && s.status === 'Active'
                    ).length;
                    return (
                      <div
                        key={cls.id}
                        className={`px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold ${
                          darkMode
                            ? 'bg-slate-900 border-emerald-700/60 text-white'
                            : 'bg-white border-emerald-300 text-slate-900'
                        }`}
                      >
                        {cls.name}{' '}
                        <span className="font-normal text-emerald-700 dark:text-emerald-300">
                          &middot; Streams: {cls.streams.join(', ')}
                        </span>{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({clsCount} learners)
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  You manage daily attendance, submitted marks approval, and report cards strictly for your assigned class(es) ({classTeacherStudentCount} learners).
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                You are currently assigned as a Subject Teacher only. Class roll call and class report cards are managed by each class&rsquo;s Class Teacher.
              </p>
            )}
          </div>

          {myClassTeacherClasses.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCurrentTab('attendance')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
              >
                Class Roll Call
              </button>
              <button
                type="button"
                onClick={() => onNavigateSubTab('exams', 'approval')}
                className="px-3.5 py-2 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 text-xs font-semibold whitespace-nowrap"
              >
                Approve Marks ({pendingVerifyForClassTeacher.length})
              </button>
              <button
                type="button"
                onClick={() => onNavigateSubTab('exams', 'report')}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
              >
                Class Report Cards
              </button>
            </div>
          )}
        </div>

        <QuickTasksStrip
          darkMode={darkMode}
          tasks={[
            { label: 'Enter Subject Marks', primary: true, onClick: () => onNavigateSubTab('exams', 'entry') },
            ...(pendingVerifyForClassTeacher.length > 0
              ? [
                  {
                    label: `Approve Class Marks (${pendingVerifyForClassTeacher.length}) ✓`,
                    onClick: () => onNavigateSubTab('exams', 'approval'),
                  },
                ]
              : []),
            ...(myClassTeacherClasses.length > 0
              ? [
                  { label: 'My Class Roll Call', onClick: () => setCurrentTab('attendance') },
                  { label: 'Class Report Cards', onClick: () => onNavigateSubTab('exams', 'report') },
                ]
              : []),
            { label: 'My Timetable', onClick: () => setCurrentTab('academics') },
            { label: 'School Notices', onClick: () => onNavigateSubTab('communication', 'notices') },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Marks Entry Status"
            value={settings.marksEntryOpen ? 'OPEN' : 'LOCKED'}
            helper={settings.marksEntryOpen ? 'Opened by DOS for entry' : 'Closed by DOS'}
            icon={settings.marksEntryOpen ? Unlock : Lock}
            tone={settings.marksEntryOpen ? 'emerald' : 'rose'}
            onClick={() => onNavigateSubTab('exams', 'entry')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Marks to Approve ✓"
            value={String(pendingVerifyForClassTeacher.length)}
            helper={
              myClassTeacherClasses.length === 0
                ? 'Assigned to Class Teachers only'
                : pendingVerifyForClassTeacher.length
                ? 'Click to open & approve marks ✓'
                : 'All class mark sheets reviewed'
            }
            icon={CheckCircle2}
            tone={pendingVerifyForClassTeacher.length ? 'amber' : 'emerald'}
            onClick={() => onNavigateSubTab('exams', 'approval')}
            darkMode={darkMode}
          />
          <KpiCard
            label="My Weekly Lessons"
            value={String(myClasses.length)}
            helper={`${Math.max(uniqueClassIds.length, 1)} taught class(es)`}
            icon={Clock}
            tone="sky"
            onClick={() => setCurrentTab('academics')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Draft / Returned Sheets"
            value={String(myDraftExams.length)}
            helper="Finish entry & submit"
            icon={ClipboardCheck}
            tone="slate"
            onClick={() => onNavigateSubTab('exams', 'entry')}
            darkMode={darkMode}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarChartCard
            title="My Classes Exam Performance (%)"
            subtitle="Average performance across classes you teach or manage"
            data={myPerfData.length > 0 ? myPerfData : classPerfData}
            unitSuffix="%"
            targetValue={passMark}
            targetLabel={`Pass ${passMark}%`}
            actionLabel="Open Marks"
            onSelectBar={() => onNavigateSubTab('exams', 'entry')}
            onCardClick={() => onNavigateSubTab('exams', 'entry')}
            darkMode={darkMode}
          />

          <div
            className={`rounded-2xl border p-5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900 dark:text-white">My Teaching Schedule</h3>
              <button
                type="button"
                onClick={() => setCurrentTab('academics')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Full Timetable &rarr;
              </button>
            </div>
            <div className="space-y-2">
              {myClasses.slice(0, 5).map((slot) => {
                const cls = classes.find((c) => c.id === slot.classId);
                const sub = subjects.find((s) => s.id === slot.subjectId);
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setCurrentTab('academics')}
                    className="w-full text-left flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {sub?.name || slot.subjectId}
                      </span>{' '}
                      <span className="text-slate-500">&bull; {cls?.name} ({slot.stream})</span>
                    </div>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      {slot.day} P{slot.period} ({slot.timeSlot})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================
  // ROLE 5: STUDENT
  // ==========================
  if (userRole === 'student') {
    const me = students.find((s) => s.id === settings.activeStudentId) || students[0];
    if (!me) {
      return (
        <div
          className={`rounded-2xl border p-6 text-sm ${
            darkMode ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600'
          }`}
        >
          No learners found under the active school mode ({getSchoolModeLabel(settings.schoolMode)}). Switch school mode or enroll a student to view the Student Portal.
        </div>
      );
    }
    const myCls = classes.find((c) => c.id === me.classId);
    const myLessons = timetable.filter((t) => t.classId === me.classId && t.stream === me.stream);
    const myAttRows = studentAttendance.filter((a) => a.studentId === me.id);
    const myAttRate = myAttRows.length
      ? Math.round((myAttRows.filter((a) => a.status === 'Present').length / myAttRows.length) * 100)
      : 96;
    const publishedExamIds = new Set(exams.filter((e) => e.status === 'Published').map((e) => e.id));
    const myPublishedMarks = marks.filter((m) => m.studentId === me.id && publishedExamIds.has(m.examId));
    const myTotals = myPublishedMarks
      .map((m) => {
        const ex = exams.find((e) => e.id === m.examId);
        const set = ex?.examSetId ? examSets.find((es) => es.id === ex.examSetId) : undefined;
        return computeMarkTotal(m, set ? { examSet: set, aoiAssessments, studentId: me.id, subjectId: ex?.subjectId, term: ex?.term } : undefined);
      })
      .filter((v): v is number => v !== null);
    const myAvg = myTotals.length ? Math.round(myTotals.reduce((a, b) => a + b, 0) / myTotals.length) : 0;
    const myBorrows = borrows.filter((b) => b.studentId === me.id && b.status !== 'Returned');

    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-6 flex flex-wrap items-center justify-between gap-4 shadow-md">
          <div>
            <div className="text-xs uppercase tracking-wider text-emerald-100 font-semibold">
              Student Portal &bull; {me.admissionNo}
            </div>
            <h2 className="text-2xl font-bold mt-1">Welcome back, {me.fullName}</h2>
            <p className="text-sm text-emerald-100 mt-0.5">
              {myCls?.name} ({me.stream}) &bull; {me.boardingStatus} Student
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCurrentTab('student_id')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-emerald-800 font-semibold text-sm hover:bg-emerald-50 whitespace-nowrap shrink-0"
          >
            <IdCard className="w-4 h-4" />
            Open Digital School ID
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="My Attendance"
            value={`${myAttRate}%`}
            helper="View attendance history"
            icon={Calendar}
            tone="emerald"
            onClick={() => setCurrentTab('attendance')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Published Average"
            value={myTotals.length ? `${myAvg}%` : 'Pending'}
            helper={`${myPublishedMarks.length} published subject(s)`}
            icon={ClipboardCheck}
            tone="sky"
            onClick={() => setCurrentTab('exams')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Weekly Lessons"
            value={String(myLessons.length)}
            helper="Open class timetable"
            icon={Clock}
            tone="emerald"
            onClick={() => setCurrentTab('academics')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Library Books Borrowed"
            value={String(myBorrows.length)}
            helper="View library catalogue"
            icon={BookOpen}
            tone="amber"
            onClick={() => setCurrentTab('library')}
            darkMode={darkMode}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarChartCard
            title="My Published Subject Scores (%)"
            subtitle="Only Head Teacher published results are shown here"
            data={myPublishedMarks.map((m) => {
              const ex = exams.find((e) => e.id === m.examId);
              const sub = subjects.find((s) => s.id === ex?.subjectId);
              const set = ex?.examSetId ? examSets.find((es) => es.id === ex.examSetId) : undefined;
              return {
                label: sub?.code || 'SUB',
                value:
                  computeMarkTotal(
                    m,
                    set ? { examSet: set, aoiAssessments, studentId: me.id, subjectId: ex?.subjectId, term: ex?.term } : undefined
                  ) || 0,
              };
            })}
            unitSuffix="%"
            targetValue={passMark}
            targetLabel={`Pass ${passMark}%`}
            actionLabel="Open Report Card"
            onSelectBar={() => onNavigateSubTab('exams', 'report')}
            onCardClick={() => onNavigateSubTab('exams', 'report')}
            darkMode={darkMode}
          />

          <div
            className={`rounded-2xl border p-5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900 dark:text-white">School Notices</h3>
              <button
                type="button"
                onClick={() => onNavigateSubTab('communication', 'notices')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                All Notices &rarr;
              </button>
            </div>
            <div className="space-y-3">
              {announcements.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onNavigateSubTab('communication', 'notices')}
                  className="w-full text-left p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-400"
                >
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">{a.title}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{a.message}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================
  // ROLE 6: PARENT / GUARDIAN
  // ==========================
  if (userRole === 'parent') {
    const linkedChildren = students.filter((s) => settings.linkedChildIds.includes(s.id));
    const activeChild =
      linkedChildren.find((c) => c.id === settings.activeStudentId) || linkedChildren[0] || students[0];
    if (!activeChild) {
      return (
        <div
          className={`rounded-2xl border p-6 text-sm ${
            darkMode ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600'
          }`}
        >
          No linked learners found under the active school mode ({getSchoolModeLabel(settings.schoolMode)}).
        </div>
      );
    }
    const totalChildBalance = linkedChildren.reduce((s, c) => s + c.feesBalance, 0);

    return (
      <div className="space-y-6">
        {/* Synced Child Switcher Bar */}
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Parent Portal &bull; {settings.activeParentName}
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
              Active Child: {activeChild.fullName} ({classes.find((c) => c.id === activeChild.classId)?.name})
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {linkedChildren.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => setSettings((prev) => ({ ...prev, activeStudentId: child.id }))}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeChild.id === child.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {child.fullName}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Linked Children"
            value={String(linkedChildren.length)}
            helper="View child profiles"
            icon={Users}
            tone="emerald"
            onClick={() => setCurrentTab('students')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Total Balance Owed"
            value={formatUGX(totalChildBalance)}
            helper="View fee bills & receipts"
            icon={Wallet}
            tone={totalChildBalance > 0 ? 'amber' : 'emerald'}
            onClick={() => onNavigateSubTab('finance', 'receipts')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Report Cards"
            value="Published"
            helper={`View ${activeChild.fullName}'s marks`}
            icon={ClipboardCheck}
            tone="sky"
            onClick={() => onNavigateSubTab('exams', 'report')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Messages & Notices"
            value={String(announcements.length)}
            helper="Message class teacher"
            icon={Bell}
            tone="slate"
            onClick={() => onNavigateSubTab('communication', 'messages')}
            darkMode={darkMode}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Linked Children Table */}
          <div
            className={`rounded-2xl border p-5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-slate-900 dark:text-white mb-3">My Linked Children</h3>
            <div className="space-y-3">
              {linkedChildren.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">{c.fullName}</div>
                    <div className="text-xs text-slate-500">
                      {classes.find((cl) => cl.id === c.classId)?.name} &bull; {c.boardingStatus} &bull; Balance:{' '}
                      <span className="font-semibold tabular-nums">{formatUGX(c.feesBalance)}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenStudentProfile(c.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium"
                    >
                      Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSettings((prev) => ({ ...prev, activeStudentId: c.id }));
                        onNavigateSubTab('exams', 'report');
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      Report Card
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <BarChartCard
            title="Fee Balance by Child (UGX)"
            subtitle="Click to open Fees & Printable Receipts"
            data={linkedChildren.map((c) => ({
              label: c.fullName.split(' ')[0],
              value: c.feesBalance,
            }))}
            isCurrency
            actionLabel="Open Receipts"
            onSelectBar={() => onNavigateSubTab('finance', 'receipts')}
            onCardClick={() => onNavigateSubTab('finance', 'receipts')}
            darkMode={darkMode}
          />
        </div>
      </div>
    );
  }

  // ==========================
  // ROLE 7: LIBRARIAN
  // ==========================
  if (userRole === 'librarian') {
    const totalCopies = library.reduce((s, b) => s + b.totalCopies, 0);
    const availableCopies = library.reduce((s, b) => s + b.availableCopies, 0);
    const overdueCount = borrows.filter((b) => b.status === 'Overdue').length;
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Book Titles"
            value={String(library.length)}
            helper="Manage book catalogue"
            icon={BookOpen}
            tone="emerald"
            onClick={() => setCurrentTab('library')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Copies Available"
            value={`${availableCopies} / ${totalCopies}`}
            helper="Issue & return books"
            icon={CheckCircle2}
            tone="sky"
            onClick={() => setCurrentTab('library')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Active Loans"
            value={String(borrows.filter((b) => b.status !== 'Returned').length)}
            helper="Currently with students"
            icon={Clock}
            tone="amber"
            onClick={() => setCurrentTab('library')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Overdue Books"
            value={String(overdueCount)}
            helper="Follow up returns"
            icon={AlertTriangle}
            tone={overdueCount ? 'rose' : 'emerald'}
            onClick={() => setCurrentTab('library')}
            darkMode={darkMode}
          />
        </div>

        <BarChartCard
          title="Available Copies by Book Title"
          subtitle="Click to open Library Catalogue & Lending"
          data={library.map((b) => ({ label: b.title.slice(0, 12), value: b.availableCopies }))}
          actionLabel="Open Library"
          onSelectBar={() => setCurrentTab('library')}
          onCardClick={() => setCurrentTab('library')}
          darkMode={darkMode}
        />
      </div>
    );
  }

  // ==========================
  // ROLE 8: HR OFFICER
  // ==========================
  if (userRole === 'hr_officer') {
    const presentStaff = staffAttendance.filter((a) => a.status === 'Present' || a.status === 'Late').length;
    const latestNet = payslips.reduce((s, p) => s + p.netSalary, 0);
    const depts = [...new Set(staff.map((s) => s.department))];

    return (
      <div className="space-y-6">
        <QuickTasksStrip
          darkMode={darkMode}
          tasks={[
            { label: 'Register Staff Member', primary: true, onClick: () => onNavigateSubTab('staff', 'directory') },
            { label: 'Daily Staff Check-In', onClick: () => onNavigateSubTab('staff', 'attendance') },
            { label: 'Review Leave Requests', onClick: () => onNavigateSubTab('staff', 'leave') },
            { label: 'Generate & Print Payslips', onClick: () => onNavigateSubTab('finance', 'payroll') },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Active Staff"
            value={String(staff.filter((s) => s.status === 'Active').length)}
            helper="Directory & register staff"
            icon={Briefcase}
            tone="emerald"
            onClick={() => onNavigateSubTab('staff', 'directory')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Staff Checked In Today"
            value={`${presentStaff}/${staff.length}`}
            helper="Check-in attendance register"
            icon={Calendar}
            tone="sky"
            onClick={() => onNavigateSubTab('staff', 'attendance')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Pending Leave Requests"
            value={String(pendingLeaves.length)}
            helper="Approve or decline leave"
            icon={Clock}
            tone={pendingLeaves.length ? 'amber' : 'emerald'}
            onClick={() => onNavigateSubTab('staff', 'leave')}
            darkMode={darkMode}
          />
          <KpiCard
            label="Monthly Net Payroll"
            value={formatUGX(latestNet)}
            helper="View & print payslips"
            icon={Wallet}
            tone="emerald"
            onClick={() => onNavigateSubTab('finance', 'payroll')}
            darkMode={darkMode}
          />
        </div>

        <BarChartCard
          title="Staff Headcount by Department"
          subtitle="Click to open HR Directory, Leave & Contracts"
          data={depts.map((d) => ({ label: d, value: staff.filter((s) => s.department === d).length }))}
          actionLabel="Open Staff HR"
          onSelectBar={() => onNavigateSubTab('staff', 'directory')}
          onCardClick={() => onNavigateSubTab('staff', 'directory')}
          darkMode={darkMode}
        />
      </div>
    );
  }

  // ==========================
  // ROLE 9: SYSTEM ADMIN
  // ==========================
  const activeSchoolMode: SchoolMode = settings.schoolMode || 'both';
  const handleAdminSwitchSchoolMode = (nextMode: SchoolMode) => {
    setSettings((prev) => ({ ...prev, schoolMode: nextMode }));
    onAddAudit?.(
      'School mode updated',
      `System Admin set school mode to ${getSchoolModeLabel(nextMode)}`,
      'Settings'
    );
    onToast?.(`School mode switched to ${getSchoolModeLabel(nextMode)}`);
  };

  return (
    <div className="space-y-6">
      <div
        className={`rounded-2xl border p-4 space-y-4 ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              System Admin Control &bull; School Mode &amp; Term Setup
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              System Admin exclusively controls school operating mode, active term, term opening/closing dates, and academic year.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'primary' as const, label: 'Primary Only' },
                { id: 'secondary' as const, label: 'Secondary Only' },
                { id: 'both' as const, label: 'Both Primary & Secondary' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleAdminSwitchSchoolMode(opt.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  activeSchoolMode === opt.id
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs items-end">
          <div>
            <label className="block text-slate-500 mb-1 font-medium">Current Term</label>
            <input
              type="text"
              value={settings.currentTerm}
              onChange={(e) => setSettings((prev) => ({ ...prev, currentTerm: e.target.value }))}
              aria-label="Admin current term"
              className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1 font-medium">Academic Year</label>
            <input
              type="number"
              value={settings.academicYear}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, academicYear: Number(e.target.value) || 2026 }))
              }
              aria-label="Admin academic year"
              className={`w-full px-3 py-2 rounded-xl border text-xs tabular-nums ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1 font-medium">Opening Date</label>
            <input
              type="date"
              value={settings.termOpeningDate || '2026-09-14'}
              onChange={(e) => setSettings((prev) => ({ ...prev, termOpeningDate: e.target.value }))}
              aria-label="Admin term opening date"
              className={`w-full px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1 font-medium">Closing Date</label>
            <input
              type="date"
              value={settings.termClosingDate || '2026-12-18'}
              onChange={(e) => setSettings((prev) => ({ ...prev, termClosingDate: e.target.value }))}
              aria-label="Admin term closing date"
              className={`w-full px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
          </div>
          <button
            type="button"
            onClick={() => setCurrentTab('term_wizard')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Launch Term Wizard
          </button>
        </div>
      </div>

      <QuickTasksStrip
        darkMode={darkMode}
        tasks={[
          { label: '7-Step Term Setup', primary: true, onClick: () => setCurrentTab('term_wizard') },
          { label: 'School & App Settings', onClick: () => setCurrentTab('settings') },
          { label: 'Open Finance & Payroll', onClick: () => onNavigateSubTab('finance', 'receipts') },
          { label: 'Exness Analytics', onClick: () => onOpenAnalyticsMode('academic') },
        ]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Total Students"
          value={String(students.length)}
          helper="Students & admissions"
          icon={Users}
          tone="emerald"
          onClick={() => setCurrentTab('students')}
          darkMode={darkMode}
        />
        <KpiCard
          label="Total Staff"
          value={String(staff.length)}
          helper="Staff, HR & role permissions"
          icon={Briefcase}
          tone="sky"
          onClick={() => setCurrentTab('staff')}
          darkMode={darkMode}
        />
        <KpiCard
          label="Fees Collected"
          value={formatUGX(totalCollected)}
          helper="Finance & payroll"
          icon={Wallet}
          tone="emerald"
          onClick={() => onNavigateSubTab('finance', 'receipts')}
          darkMode={darkMode}
        />
        <KpiCard
          label="Settings & Audit Trail"
          value={settings.schoolCode}
          helper="Roles, backup & reset"
          icon={CheckCircle2}
          tone="slate"
          onClick={() => setCurrentTab('settings')}
          darkMode={darkMode}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BarChartCard
          title="Class Exam Performance (%)"
          subtitle="Click a bar or card to launch Exness-style Academic Analytics"
          data={classPerfData}
          unitSuffix="%"
          targetValue={passMark}
          targetLabel={`Pass ${passMark}%`}
          onSelectBar={(item) => onOpenAnalyticsMode('academic', item.id)}
          onCardClick={() => onOpenAnalyticsMode('academic')}
          darkMode={darkMode}
        />
        <GroupedBarChartCard
          title="Fees Collected vs Expected"
          subtitle="Click to launch Financial Cashflow Analytics"
          primaryLabel="Collected"
          secondaryLabel="Expected"
          data={feeByClass}
          onSelectBar={() => onOpenAnalyticsMode('financial')}
          onCardClick={() => onOpenAnalyticsMode('financial')}
          darkMode={darkMode}
        />
      </div>
    </div>
  );
};
