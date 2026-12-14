/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { Dashboard } from './components/Dashboard';
import { StudentsModule } from './components/StudentsModule';
import { AcademicsModule } from './components/AcademicsModule';
import { TermSetupWizard } from './components/TermSetupWizard';
import { ExamsModule } from './components/ExamsModule';
import { FinanceModule } from './components/FinanceModule';
import { StaffHRModule } from './components/StaffHRModule';
import { AttendanceModule } from './components/AttendanceModule';
import { LibraryModule } from './components/LibraryModule';
import { TransportModule } from './components/TransportModule';
import { InventoryModule } from './components/InventoryModule';
import { CommunicationModule } from './components/CommunicationModule';
import { AnalyticsModule, AnalyticsMode } from './components/AnalyticsModule';
import { DigitalIdCard } from './components/DigitalIdCard';
import { SettingsModule } from './components/SettingsModule';

import {
  AdmissionApplication,
  Announcement,
  AoiAssessment,
  AppSettings,
  AuditEntry,
  BookBorrowRecord,
  DisciplineRecord,
  DormitoryHouse,
  Exam,
  ExamSet,
  ExeatPass,
  Expense,
  FeeStructure,
  FeeTransaction,
  GradingRule,
  InventoryItem,
  LeaveRequest,
  LibraryBook,
  ParentMessage,
  Payslip,
  PendingPaymentRequest,
  PrefectPost,
  ReconciliationItem,
  ReportCommentRecord,
  SchoolBudget,
  SchoolClass,
  SchoolEvent,
  SchoolLoan,
  SickbayVisit,
  SmsLogEntry,
  Staff,
  StaffAttendanceRecord,
  Student,
  StudentAttendanceRow,
  StudentDocument,
  StudentMark,
  Subject,
  SubjectAssignment,
  TimetableEntry,
  TransportRoute,
  UserRole,
  VendorBill,
  WelfareCase,
} from './types';

import { ROLE_CONFIGS, isTabAllowedForRole } from './data/roleConfig';
import {
  defaultSettings,
  getLocalStorageData,
  initialAdmissions,
  initialAnnouncements,
  initialAoiAssessments,
  initialAudit,
  initialBorrows,
  initialBudgets,
  initialClasses,
  initialDisciplineRecords,
  initialDocuments,
  initialDormitories,
  initialEvents,
  initialExamSets,
  initialExams,
  initialExeatPasses,
  initialExpenses,
  initialFeeStructures,
  initialFees,
  initialGradingRules,
  initialInventory,
  initialLeaveRequests,
  initialLibrary,
  initialLoans,
  initialMarks,
  initialParentMessages,
  initialPayslips,
  initialPendingPayments,
  initialPrefects,
  initialReconciliation,
  initialReportComments,
  initialSickbayVisits,
  initialSmsLogs,
  initialStaff,
  initialStaffAttendance,
  initialStudentAttendance,
  initialStudents,
  initialSubjectAssignments,
  initialSubjects,
  initialTimetable,
  initialTransport,
  initialVendorBills,
  initialWelfareCases,
  setLocalStorageData,
} from './data/initialData';
import {
  calculateFeeStructureTotal,
  filterClassesBySchoolMode,
  filterStudentsBySchoolMode,
  filterSubjectsBySchoolMode,
  formatUGX,
  getActiveLevelGroupsForMode,
} from './utils/eduflowLogic';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => getLocalStorageData('dark_mode', false));
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<UserRole>(() => {
    const stored = getLocalStorageData<UserRole>('user_role', 'head_teacher');
    return stored && stored in ROLE_CONFIGS ? stored : 'head_teacher';
  });
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [navigationHistory, setNavigationHistory] = useState<string[]>(['dashboard']);
  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>('');
  const [analyticsMode, setAnalyticsMode] = useState<AnalyticsMode>(() => {
    const stored = getLocalStorageData<UserRole>('user_role', 'head_teacher');
    return stored === 'bursar' ? 'financial' : 'marksheet';
  });
  const [analyticsClassFilter, setAnalyticsClassFilter] = useState<string>('all');
  const [analyticsTrigger, setAnalyticsTrigger] = useState<number>(0);
  const [subTabTarget, setSubTabTarget] = useState<{ tab: string; subTab?: string; trigger: number }>({
    tab: '',
    subTab: undefined,
    trigger: 0,
  });
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Domain States (live reactive + localStorage backed)
  const [students, setStudents] = useState<Student[]>(() =>
    getLocalStorageData('students', initialStudents)
  );
  const [staff, setStaff] = useState<Staff[]>(() => getLocalStorageData('staff', initialStaff));
  const [staffAttendance, setStaffAttendance] = useState<StaffAttendanceRecord[]>(() =>
    getLocalStorageData('staff_attendance', initialStaffAttendance)
  );
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(() =>
    getLocalStorageData('leave_requests', initialLeaveRequests)
  );
  const [classes, setClasses] = useState<SchoolClass[]>(() =>
    getLocalStorageData('classes', initialClasses)
  );
  const [subjects, setSubjects] = useState<Subject[]>(() =>
    getLocalStorageData('subjects', initialSubjects)
  );
  const [assignments, setAssignments] = useState<SubjectAssignment[]>(() =>
    getLocalStorageData('assignments', initialSubjectAssignments)
  );
  const [timetable, setTimetable] = useState<TimetableEntry[]>(() =>
    getLocalStorageData('timetable', initialTimetable)
  );
  const [exams, setExams] = useState<Exam[]>(() => getLocalStorageData('exams', initialExams));
  const [examSets, setExamSets] = useState<ExamSet[]>(() => {
    const loaded = getLocalStorageData('exam_sets', initialExamSets);
    const hasAnyReportCardFlag = loaded.some((es) => Boolean(es.isReportCardExam));
    return loaded.map((es) => {
      const seed = initialExamSets.find((s) => s.id === es.id);
      return {
        ...es,
        tests: es.tests && es.tests.length > 0 ? es.tests : seed?.tests,
        isReportCardExam: hasAnyReportCardFlag
          ? Boolean(es.isReportCardExam)
          : Boolean(seed?.isReportCardExam),
      };
    });
  });
  const [marks, setMarks] = useState<StudentMark[]>(() =>
    getLocalStorageData('marks', initialMarks)
  );
  const [reportComments, setReportComments] = useState<ReportCommentRecord[]>(() =>
    getLocalStorageData('report_comments', initialReportComments)
  );
  const [gradingRules, setGradingRules] = useState<GradingRule[]>(() =>
    getLocalStorageData('grading_rules', initialGradingRules)
  );
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>(() =>
    getLocalStorageData('fee_structures', initialFeeStructures)
  );
  const [fees, setFees] = useState<FeeTransaction[]>(() =>
    getLocalStorageData('fees', initialFees)
  );
  const [reconciliation, setReconciliation] = useState<ReconciliationItem[]>(() =>
    getLocalStorageData('reconciliation', initialReconciliation)
  );
  const [expenses, setExpenses] = useState<Expense[]>(() =>
    getLocalStorageData('expenses', initialExpenses)
  );
  const [budgets, setBudgets] = useState<SchoolBudget[]>(() =>
    getLocalStorageData('budgets', initialBudgets)
  );
  const [vendorBills, setVendorBills] = useState<VendorBill[]>(() =>
    getLocalStorageData('vendor_bills', initialVendorBills)
  );
  const [loans, setLoans] = useState<SchoolLoan[]>(() =>
    getLocalStorageData('loans', initialLoans)
  );
  const [pendingPayments, setPendingPayments] = useState<PendingPaymentRequest[]>(() =>
    getLocalStorageData('pending_payments', initialPendingPayments)
  );
  const [payslips, setPayslips] = useState<Payslip[]>(() =>
    getLocalStorageData('payslips', initialPayslips)
  );
  const [studentAttendance, setStudentAttendance] = useState<StudentAttendanceRow[]>(() =>
    getLocalStorageData('student_attendance', initialStudentAttendance)
  );
  const [library, setLibrary] = useState<LibraryBook[]>(() =>
    getLocalStorageData('library', initialLibrary)
  );
  const [borrows, setBorrows] = useState<BookBorrowRecord[]>(() =>
    getLocalStorageData('borrows', initialBorrows)
  );
  const [transport, setTransport] = useState<TransportRoute[]>(() =>
    getLocalStorageData('transport', initialTransport)
  );
  const [inventory, setInventory] = useState<InventoryItem[]>(() =>
    getLocalStorageData('inventory', initialInventory)
  );
  const [announcements, setAnnouncements] = useState<Announcement[]>(() =>
    getLocalStorageData('announcements', initialAnnouncements)
  );
  const [events, setEvents] = useState<SchoolEvent[]>(() =>
    getLocalStorageData('events', initialEvents)
  );
  const [parentMessages, setParentMessages] = useState<ParentMessage[]>(() =>
    getLocalStorageData('parent_messages', initialParentMessages)
  );
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>(() =>
    getLocalStorageData('admissions', initialAdmissions)
  );
  const [welfareCases, setWelfareCases] = useState<WelfareCase[]>(() =>
    getLocalStorageData('welfare_cases', initialWelfareCases)
  );
  const [documents, setDocuments] = useState<StudentDocument[]>(() =>
    getLocalStorageData('documents', initialDocuments)
  );
  const [auditTrail, setAuditTrail] = useState<AuditEntry[]>(() =>
    getLocalStorageData('audit_trail', initialAudit)
  );
  const [aoiAssessments, setAoiAssessments] = useState<AoiAssessment[]>(() =>
    getLocalStorageData('aoi_assessments', initialAoiAssessments)
  );
  const [sickbayVisits, setSickbayVisits] = useState<SickbayVisit[]>(() =>
    getLocalStorageData('sickbay_visits', initialSickbayVisits)
  );
  const [dormitories, setDormitories] = useState<DormitoryHouse[]>(() =>
    getLocalStorageData('dormitories', initialDormitories)
  );
  const [exeatPasses, setExeatPasses] = useState<ExeatPass[]>(() =>
    getLocalStorageData('exeat_passes', initialExeatPasses)
  );
  const [disciplineRecords, setDisciplineRecords] = useState<DisciplineRecord[]>(() =>
    getLocalStorageData('discipline_records', initialDisciplineRecords)
  );
  const [prefects, setPrefects] = useState<PrefectPost[]>(() =>
    getLocalStorageData('prefects', initialPrefects)
  );
  const [smsLogs, setSmsLogs] = useState<SmsLogEntry[]>(() =>
    getLocalStorageData('sms_logs', initialSmsLogs)
  );
  const [settings, setSettings] = useState<AppSettings>(() => {
    const stored = getLocalStorageData('settings', defaultSettings);
    const validModes = new Set(['primary', 'secondary', 'both']);
    return {
      ...defaultSettings,
      ...stored,
      schoolMode:
        stored.schoolMode && validModes.has(stored.schoolMode)
          ? stored.schoolMode
          : defaultSettings.schoolMode || 'both',
      marksEntryOpen: stored.marksEntryOpen ?? defaultSettings.marksEntryOpen,
      levelSubjects: stored.levelSubjects || defaultSettings.levelSubjects,
      aLevelCombinations: stored.aLevelCombinations?.length
        ? stored.aLevelCombinations
        : defaultSettings.aLevelCombinations,
      levelGradingRules: stored.levelGradingRules || defaultSettings.levelGradingRules,
    };
  });

  // Sync Tailwind v4 dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    setLocalStorageData('dark_mode', darkMode);
  }, [darkMode]);

  useEffect(() => {
    setLocalStorageData('user_role', userRole);
  }, [userRole]);

  // Persist domain states
  useEffect(() => setLocalStorageData('students', students), [students]);
  useEffect(() => setLocalStorageData('staff', staff), [staff]);
  useEffect(() => setLocalStorageData('staff_attendance', staffAttendance), [staffAttendance]);
  useEffect(() => setLocalStorageData('leave_requests', leaveRequests), [leaveRequests]);
  useEffect(() => setLocalStorageData('classes', classes), [classes]);
  useEffect(() => setLocalStorageData('subjects', subjects), [subjects]);
  useEffect(() => setLocalStorageData('assignments', assignments), [assignments]);
  useEffect(() => setLocalStorageData('timetable', timetable), [timetable]);
  useEffect(() => setLocalStorageData('exams', exams), [exams]);
  useEffect(() => setLocalStorageData('exam_sets', examSets), [examSets]);
  useEffect(() => setLocalStorageData('marks', marks), [marks]);
  useEffect(() => setLocalStorageData('report_comments', reportComments), [reportComments]);
  useEffect(() => setLocalStorageData('grading_rules', gradingRules), [gradingRules]);
  useEffect(() => setLocalStorageData('fee_structures', feeStructures), [feeStructures]);
  useEffect(() => setLocalStorageData('fees', fees), [fees]);
  useEffect(() => setLocalStorageData('reconciliation', reconciliation), [reconciliation]);
  useEffect(() => setLocalStorageData('expenses', expenses), [expenses]);
  useEffect(() => setLocalStorageData('budgets', budgets), [budgets]);
  useEffect(() => setLocalStorageData('vendor_bills', vendorBills), [vendorBills]);
  useEffect(() => setLocalStorageData('loans', loans), [loans]);
  useEffect(() => setLocalStorageData('pending_payments', pendingPayments), [pendingPayments]);
  useEffect(() => setLocalStorageData('payslips', payslips), [payslips]);
  useEffect(() => setLocalStorageData('student_attendance', studentAttendance), [studentAttendance]);
  useEffect(() => setLocalStorageData('library', library), [library]);
  useEffect(() => setLocalStorageData('borrows', borrows), [borrows]);
  useEffect(() => setLocalStorageData('transport', transport), [transport]);
  useEffect(() => setLocalStorageData('inventory', inventory), [inventory]);
  useEffect(() => setLocalStorageData('announcements', announcements), [announcements]);
  useEffect(() => setLocalStorageData('events', events), [events]);
  useEffect(() => setLocalStorageData('parent_messages', parentMessages), [parentMessages]);
  useEffect(() => setLocalStorageData('admissions', admissions), [admissions]);
  useEffect(() => setLocalStorageData('welfare_cases', welfareCases), [welfareCases]);
  useEffect(() => setLocalStorageData('documents', documents), [documents]);
  useEffect(() => setLocalStorageData('audit_trail', auditTrail), [auditTrail]);
  useEffect(() => setLocalStorageData('aoi_assessments', aoiAssessments), [aoiAssessments]);
  useEffect(() => setLocalStorageData('sickbay_visits', sickbayVisits), [sickbayVisits]);
  useEffect(() => setLocalStorageData('dormitories', dormitories), [dormitories]);
  useEffect(() => setLocalStorageData('exeat_passes', exeatPasses), [exeatPasses]);
  useEffect(() => setLocalStorageData('discipline_records', disciplineRecords), [disciplineRecords]);
  useEffect(() => setLocalStorageData('prefects', prefects), [prefects]);
  useEffect(() => setLocalStorageData('sms_logs', smsLogs), [smsLogs]);
  useEffect(() => setLocalStorageData('settings', settings), [settings]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleSaveReportComment = (rec: ReportCommentRecord) => {
    setReportComments((prev) => {
      const idx = prev.findIndex(
        (r) => r.studentId === rec.studentId && r.term === rec.term
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = rec;
        return next;
      }
      return [rec, ...prev];
    });
  };

  const addAudit = (
    action: string,
    details: string,
    category: AuditEntry['category'] = 'Settings'
  ) => {
    const actor = ROLE_CONFIGS[userRole].userName;
    setAuditTrail((prev) => [
      {
        id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        action,
        details,
        actor,
        category,
        date: new Date().toISOString().split('T')[0],
      },
      ...prev.slice(0, 79),
    ]);
  };

  const handleQueueSms = (
    entries: Omit<SmsLogEntry, 'id' | 'date' | 'status' | 'costUgx'>[]
  ) => {
    if (entries.length === 0) return;
    const today = new Date().toISOString().split('T')[0];
    const created: SmsLogEntry[] = entries.map((entry, idx) => ({
      ...entry,
      id: `sms-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      date: today,
      status: 'Delivered',
      costUgx: entry.channel === 'WhatsApp' ? 15 : 35,
    }));
    setSmsLogs((prev) => [...created, ...prev]);
  };

  const pushTab = (tab: string) => {
    if (!isTabAllowedForRole(userRole, tab)) {
      const fallback = ROLE_CONFIGS[userRole].defaultTab;
      setCurrentTab(fallback);
      return;
    }
    if (tab !== currentTab) {
      setCurrentTab(tab);
      setNavigationHistory((prev) => [...prev, tab]);
    }
  };

  const handleTabChange = (tab: string) => {
    if (tab === 'analytics') {
      setAnalyticsMode(userRole === 'bursar' ? 'financial' : 'marksheet');
      setAnalyticsClassFilter('all');
      setAnalyticsTrigger((c) => c + 1);
    }
    pushTab(tab);
  };

  const handleRoleSwitch = (nextRole: UserRole) => {
    setUserRole(nextRole);
    const nextDefault = ROLE_CONFIGS[nextRole].defaultTab;
    setCurrentTab(nextDefault);
    setNavigationHistory([nextDefault]);
    setSelectedProfileId(null);
    setAnalyticsMode(nextRole === 'bursar' ? 'financial' : 'marksheet');
    setAnalyticsClassFilter('all');
    setAnalyticsTrigger((c) => c + 1);
    showToast(`Switched to ${ROLE_CONFIGS[nextRole].label} (${ROLE_CONFIGS[nextRole].userName})`);
  };

  const goBack = () => {
    if (navigationHistory.length > 1) {
      const nextHist = [...navigationHistory];
      nextHist.pop();
      const prevTab = nextHist[nextHist.length - 1];
      setNavigationHistory(nextHist);
      setCurrentTab(isTabAllowedForRole(userRole, prevTab) ? prevTab : ROLE_CONFIGS[userRole].defaultTab);
    }
  };

  const handleRecordPayment = (
    studentId: string,
    amount: number,
    paymentMethod: FeeTransaction['paymentMethod'],
    referenceNo: string
  ) => {
    const stu = students.find((s) => s.id === studentId);
    if (!stu || amount <= 0) return;
    const receiptNo = `RCPT-2026-${String(fees.length + 1).padStart(3, '0')}`;
    const tx: FeeTransaction = {
      id: `fee-${Date.now()}`,
      receiptNo,
      studentId: stu.id,
      studentName: stu.fullName,
      classId: stu.classId,
      amount,
      paymentMethod,
      referenceNo: referenceNo || 'DIRECT',
      date: new Date().toISOString().split('T')[0],
      term: settings.currentTerm,
      receivedBy: ROLE_CONFIGS[userRole].userName,
      status: 'Posted',
    };
    setFees((prev) => [tx, ...prev]);
    setStudents((prev) =>
      prev.map((s) =>
        s.id === stu.id ? { ...s, feesBalance: Math.max(0, s.feesBalance - amount) } : s
      )
    );
    addAudit('Payment posted', `${receiptNo} · ${formatUGX(amount)} (${stu.fullName})`, 'Finance');
    showToast(`Recorded ${formatUGX(amount)} for ${stu.fullName} (${receiptNo})`);
  };

  const navigateToSubTab = (tab: string, subTab?: string) => {
    setSubTabTarget((prev) => ({ tab, subTab, trigger: prev.trigger + 1 }));
    pushTab(tab);
  };

  const handleOpenStudentProfile = (studentId: string) => {
    setSelectedProfileId(studentId);
    if (isTabAllowedForRole(userRole, 'students')) {
      pushTab('students');
    }
  };

  const handleOpenAnalyticsMode = (mode: AnalyticsMode, classId?: string) => {
    setAnalyticsMode(mode);
    setAnalyticsClassFilter(classId || 'all');
    setAnalyticsTrigger((c) => c + 1);
    if (isTabAllowedForRole(userRole, 'analytics')) {
      pushTab('analytics');
    } else if (isTabAllowedForRole(userRole, 'exams')) {
      pushTab('exams');
    }
  };

  const handleExportAllData = () => {
    const payload = {
      settings,
      students,
      staff,
      classes,
      subjects,
      assignments,
      timetable,
      exams,
      examSets,
      marks,
      reportComments,
      fees,
      expenses,
      budgets,
      payslips,
      studentAttendance,
      library,
      borrows,
      transport,
      inventory,
      announcements,
      events,
      aoiAssessments,
      sickbayVisits,
      dormitories,
      exeatPasses,
      disciplineRecords,
      prefects,
      smsLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `EduFlow_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    showToast('Exported complete school backup JSON');
  };

  const handleImportAllData = (jsonData: string) => {
    try {
      const data = JSON.parse(jsonData);
      if (data.students) setStudents(data.students);
      if (data.staff) setStaff(data.staff);
      if (data.classes) setClasses(data.classes);
      if (data.subjects) setSubjects(data.subjects);
      if (data.assignments) setAssignments(data.assignments);
      if (data.timetable) setTimetable(data.timetable);
      if (data.exams) setExams(data.exams);
      if (data.examSets) setExamSets(data.examSets);
      if (data.marks) setMarks(data.marks);
      if (data.reportComments) setReportComments(data.reportComments);
      if (data.fees) setFees(data.fees);
      if (data.expenses) setExpenses(data.expenses);
      if (data.budgets) setBudgets(data.budgets);
      if (data.payslips) setPayslips(data.payslips);
      if (data.studentAttendance) setStudentAttendance(data.studentAttendance);
      if (data.library) setLibrary(data.library);
      if (data.borrows) setBorrows(data.borrows);
      if (data.transport) setTransport(data.transport);
      if (data.inventory) setInventory(data.inventory);
      if (data.announcements) setAnnouncements(data.announcements);
      if (data.events) setEvents(data.events);
      if (data.aoiAssessments) setAoiAssessments(data.aoiAssessments);
      if (data.sickbayVisits) setSickbayVisits(data.sickbayVisits);
      if (data.dormitories) setDormitories(data.dormitories);
      if (data.exeatPasses) setExeatPasses(data.exeatPasses);
      if (data.disciplineRecords) setDisciplineRecords(data.disciplineRecords);
      if (data.prefects) setPrefects(data.prefects);
      if (data.smsLogs) setSmsLogs(data.smsLogs);
      if (data.settings) setSettings(data.settings);
      showToast('Backup JSON restored cleanly');
    } catch {
      showToast('Invalid JSON backup file');
    }
  };

  const handleResetData = () => {
    localStorage.clear();
    window.location.reload();
  };

  const schoolMode = settings.schoolMode || 'both';

  const modeClasses = useMemo(
    () => filterClassesBySchoolMode(classes, schoolMode),
    [classes, schoolMode]
  );
  const modeStudents = useMemo(
    () => filterStudentsBySchoolMode(students, classes, schoolMode),
    [students, classes, schoolMode]
  );
  const modeSubjects = useMemo(
    () => filterSubjectsBySchoolMode(subjects, schoolMode),
    [subjects, schoolMode]
  );
  const modeClassIds = useMemo(() => new Set(modeClasses.map((c) => c.id)), [modeClasses]);
  const modeAssignments = useMemo(
    () => (schoolMode === 'both' ? assignments : assignments.filter((a) => modeClassIds.has(a.classId))),
    [assignments, modeClassIds, schoolMode]
  );
  const modeTimetable = useMemo(
    () => (schoolMode === 'both' ? timetable : timetable.filter((t) => modeClassIds.has(t.classId))),
    [timetable, modeClassIds, schoolMode]
  );
  const modeExams = useMemo(
    () => (schoolMode === 'both' ? exams : exams.filter((e) => modeClassIds.has(e.classId))),
    [exams, modeClassIds, schoolMode]
  );
  const modeExamSets = useMemo(() => {
    if (schoolMode === 'both') return examSets;
    const activeLevels = new Set(getActiveLevelGroupsForMode(schoolMode));
    return examSets.filter((es) => es.targetLevel === 'All' || activeLevels.has(es.targetLevel));
  }, [examSets, schoolMode]);
  const modeStudentIds = useMemo(() => new Set(modeStudents.map((s) => s.id)), [modeStudents]);
  const modeAttendance = useMemo(
    () =>
      schoolMode === 'both'
        ? studentAttendance
        : studentAttendance.filter((a) => modeStudentIds.has(a.studentId)),
    [studentAttendance, modeStudentIds, schoolMode]
  );

  const activeStudentForPortal =
    modeStudents.find((s) => s.id === settings.activeStudentId) ||
    modeStudents[0] ||
    students[0];

  return (
    <div
      className={`min-h-screen flex ${
        darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      } ${settings.fontScale === 'large' ? 'text-[15px] leading-relaxed' : ''}`}
    >
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={handleTabChange}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        userRole={userRole}
        setUserRole={handleRoleSwitch}
        darkMode={darkMode}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          currentTab={currentTab}
          setCurrentTab={handleTabChange}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          userRole={userRole}
          schoolMode={schoolMode}
          currentTerm={settings.currentTerm}
          termOpeningDate={settings.termOpeningDate}
          termClosingDate={settings.termClosingDate}
          globalSearchQuery={globalSearchQuery}
          setGlobalSearchQuery={setGlobalSearchQuery}
          navigationHistory={navigationHistory}
          goBack={goBack}
          onOpenMobileMenu={() => setMobileOpen(true)}
          students={modeStudents}
          staff={staff}
          classes={modeClasses}
          activeTeacherId={settings.activeTeacherId}
          library={library}
          pendingPayments={pendingPayments}
          exams={modeExams}
          announcements={announcements}
          enableNotifications={settings.enableNotifications}
          onSelectStudentProfile={handleOpenStudentProfile}
          onNavigateSubTab={navigateToSubTab}
        />

        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          {currentTab === 'dashboard' && (
            <Dashboard
              userRole={userRole}
              students={modeStudents}
              staff={staff}
              classes={modeClasses}
              subjects={modeSubjects}
              timetable={modeTimetable}
              exams={modeExams}
              examSets={modeExamSets}
              aoiAssessments={aoiAssessments}
              marks={marks}
              fees={fees}
              expenses={expenses}
              budgets={budgets}
              vendorBills={vendorBills}
              loans={loans}
              pendingPayments={pendingPayments}
              payslips={payslips}
              studentAttendance={modeAttendance}
              staffAttendance={staffAttendance}
              leaveRequests={leaveRequests}
              library={library}
              borrows={borrows}
              announcements={announcements}
              events={events}
              settings={settings}
              setSettings={setSettings}
              setCurrentTab={handleTabChange}
              onNavigateSubTab={navigateToSubTab}
              onOpenStudentProfile={handleOpenStudentProfile}
              onOpenAnalyticsMode={handleOpenAnalyticsMode}
              onAddAudit={addAudit}
              onToast={showToast}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'students' && (
            <StudentsModule
              userRole={userRole}
              students={modeStudents}
              setStudents={setStudents}
              classes={modeClasses}
              subjects={modeSubjects}
              staff={staff}
              feeStructures={feeStructures}
              timetable={modeTimetable}
              exams={modeExams}
              examSets={modeExamSets}
              marks={marks}
              fees={fees}
              onRecordPayment={handleRecordPayment}
              studentAttendance={modeAttendance}
              admissions={admissions}
              setAdmissions={setAdmissions}
              welfareCases={welfareCases}
              setWelfareCases={setWelfareCases}
              sickbayVisits={sickbayVisits}
              setSickbayVisits={setSickbayVisits}
              dormitories={dormitories}
              setDormitories={setDormitories}
              exeatPasses={exeatPasses}
              setExeatPasses={setExeatPasses}
              disciplineRecords={disciplineRecords}
              setDisciplineRecords={setDisciplineRecords}
              prefects={prefects}
              setPrefects={setPrefects}
              aoiAssessments={aoiAssessments}
              onQueueSms={handleQueueSms}
              documents={documents}
              setDocuments={setDocuments}
              gradingRules={gradingRules}
              reportComments={reportComments}
              onSaveReportComment={handleSaveReportComment}
              settings={settings}
              setSettings={setSettings}
              globalSearchQuery={globalSearchQuery}
              selectedProfileId={selectedProfileId}
              setSelectedProfileId={setSelectedProfileId}
              onAddAudit={addAudit}
              onToast={showToast}
              initialSubTab={
                subTabTarget.tab === 'students'
                  ? (subTabTarget.subTab as
                      | 'directory'
                      | 'admissions'
                      | 'welfare'
                      | 'boarding'
                      | 'discipline'
                      | undefined)
                  : undefined
              }
              subTabTrigger={subTabTarget.trigger}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'academics' && (
            <AcademicsModule
              userRole={userRole}
              classes={modeClasses}
              setClasses={setClasses}
              subjects={modeSubjects}
              setSubjects={setSubjects}
              staff={staff}
              assignments={modeAssignments}
              setAssignments={setAssignments}
              timetable={modeTimetable}
              setTimetable={setTimetable}
              students={modeStudents}
              setStudents={setStudents}
              settings={settings}
              setSettings={setSettings}
              onAddAudit={addAudit}
              onToast={showToast}
              initialSubTab={
                subTabTarget.tab === 'academics'
                  ? (subTabTarget.subTab as 'timetable' | 'assignments' | 'subjects' | 'classes' | undefined)
                  : undefined
              }
              subTabTrigger={subTabTarget.trigger}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'term_wizard' && userRole === 'admin' && (
            <TermSetupWizard
              classes={modeClasses}
              staff={staff}
              budgets={budgets}
              settings={settings}
              onActivateTermPlan={({
                termLabel,
                academicYear,
                startDate,
                endDate,
                newBudgets,
                feePlan,
                createTermEvents,
              }) => {
                setSettings((prev) => ({
                  ...prev,
                  currentTerm: termLabel,
                  academicYear,
                  termOpeningDate: startDate,
                  termClosingDate: endDate,
                }));
                setBudgets(newBudgets);
                setFeeStructures((prev) =>
                  prev.map((fs) => {
                    const isBoarding = fs.boardingStatus === 'Boarding';
                    const nextTuition =
                      fs.levelGroup === 'Primary' ? feePlan.priDay : feePlan.secDay;
                    const nextBoard = isBoarding
                      ? Math.max(
                          0,
                          (fs.levelGroup === 'Primary' ? feePlan.priBoarding : feePlan.secBoarding) -
                            nextTuition
                        )
                      : 0;
                    const updated = { ...fs, tuition: nextTuition, boardingFee: nextBoard };
                    return { ...updated, total: calculateFeeStructureTotal(updated) };
                  })
                );
                if (createTermEvents && startDate && endDate) {
                  setEvents((prev) => [
                    {
                      id: `ev-open-${Date.now()}`,
                      title: `${termLabel} Opening Day`,
                      description: 'Official reporting day for all learners',
                      startDate,
                      audience: 'All School',
                      category: 'Academic',
                      status: 'Published',
                    },
                    {
                      id: `ev-close-${Date.now() + 1}`,
                      title: `${termLabel} Closing Day`,
                      description: 'End of term & report card collection',
                      startDate: endDate,
                      audience: 'All School',
                      category: 'Holiday',
                      status: 'Published',
                    },
                    ...prev,
                  ]);
                }
                addAudit(
                  'Term activated',
                  `${termLabel} (${academicYear}) · Dates & budgets saved`,
                  'Settings'
                );
                showToast(`${termLabel} activated across EduFlow`);
              }}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'exams' && (
            <ExamsModule
              userRole={userRole}
              students={modeStudents}
              setStudents={setStudents}
              classes={modeClasses}
              subjects={modeSubjects}
              staff={staff}
              assignments={modeAssignments}
              attendance={modeAttendance}
              exams={modeExams}
              setExams={setExams}
              examSets={modeExamSets}
              setExamSets={setExamSets}
              marks={marks}
              setMarks={setMarks}
              aoiAssessments={aoiAssessments}
              setAoiAssessments={setAoiAssessments}
              gradingRules={gradingRules}
              setGradingRules={setGradingRules}
              reportComments={reportComments}
              onSaveReportComment={handleSaveReportComment}
              settings={settings}
              setSettings={setSettings}
              onAddAudit={addAudit}
              onToast={showToast}
              initialSubTab={
                subTabTarget.tab === 'exams'
                  ? (subTabTarget.subTab as
                      | 'entry'
                      | 'aoi'
                      | 'approval'
                      | 'report'
                      | 'grading'
                      | 'uneb_reg'
                      | 'uneb'
                      | undefined)
                  : undefined
              }
              subTabTrigger={subTabTarget.trigger}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'finance' && (
            <FinanceModule
              userRole={userRole}
              students={modeStudents}
              setStudents={setStudents}
              classes={modeClasses}
              staff={staff}
              feeStructures={feeStructures}
              setFeeStructures={setFeeStructures}
              fees={fees}
              onRecordPayment={handleRecordPayment}
              reconciliation={reconciliation}
              setReconciliation={setReconciliation}
              expenses={expenses}
              setExpenses={setExpenses}
              budgets={budgets}
              vendorBills={vendorBills}
              setVendorBills={setVendorBills}
              loans={loans}
              setLoans={setLoans}
              pendingPayments={pendingPayments}
              setPendingPayments={setPendingPayments}
              payslips={payslips}
              setPayslips={setPayslips}
              onQueueSms={handleQueueSms}
              settings={settings}
              onAddAudit={addAudit}
              onOpenFinancialReport={() => handleOpenAnalyticsMode('financial')}
              onToast={showToast}
              initialSubTab={subTabTarget.tab === 'finance' ? subTabTarget.subTab : undefined}
              subTabTrigger={subTabTarget.trigger}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'staff' && (
            <StaffHRModule
              userRole={userRole}
              staff={staff}
              setStaff={setStaff}
              staffAttendance={staffAttendance}
              setStaffAttendance={setStaffAttendance}
              leaveRequests={leaveRequests}
              setLeaveRequests={setLeaveRequests}
              payslips={payslips}
              classes={modeClasses}
              setClasses={setClasses}
              subjects={modeSubjects}
              assignments={modeAssignments}
              setAssignments={setAssignments}
              onGoToPayroll={() => {
                if (isTabAllowedForRole(userRole, 'finance')) {
                  navigateToSubTab('finance', 'payroll');
                }
              }}
              onAddAudit={addAudit}
              onToast={showToast}
              initialSubTab={
                subTabTarget.tab === 'staff'
                  ? (subTabTarget.subTab as 'directory' | 'attendance' | 'leave' | 'contracts' | undefined)
                  : undefined
              }
              subTabTrigger={subTabTarget.trigger}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'attendance' && (
            <AttendanceModule
              userRole={userRole}
              students={modeStudents}
              classes={modeClasses}
              staff={staff}
              studentAttendance={modeAttendance}
              setStudentAttendance={setStudentAttendance}
              onQueueSms={handleQueueSms}
              settings={settings}
              onAddAudit={addAudit}
              onToast={showToast}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'library' && (
            <LibraryModule
              userRole={userRole}
              library={library}
              setLibrary={setLibrary}
              borrows={borrows}
              setBorrows={setBorrows}
              students={modeStudents}
              onToast={showToast}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'transport' && (
            <TransportModule transport={transport} darkMode={darkMode} />
          )}

          {currentTab === 'inventory' && (
            <InventoryModule
              inventory={inventory}
              setInventory={setInventory}
              onToast={showToast}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'communication' && (
            <CommunicationModule
              userRole={userRole}
              announcements={announcements}
              setAnnouncements={setAnnouncements}
              events={events}
              setEvents={setEvents}
              parentMessages={parentMessages}
              setParentMessages={setParentMessages}
              smsLogs={smsLogs}
              onQueueSms={handleQueueSms}
              classes={modeClasses}
              students={modeStudents}
              settings={settings}
              onAddAudit={addAudit}
              onToast={showToast}
              initialSubTab={
                subTabTarget.tab === 'communication'
                  ? (subTabTarget.subTab as 'notices' | 'events' | 'messages' | 'sms' | undefined)
                  : undefined
              }
              subTabTrigger={subTabTarget.trigger}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'analytics' && (
            <AnalyticsModule
              userRole={userRole}
              initialMode={analyticsMode}
              initialClassFilter={analyticsClassFilter}
              filterTrigger={analyticsTrigger}
              passMark={settings.passMark}
              students={modeStudents}
              classes={modeClasses}
              subjects={modeSubjects}
              exams={modeExams}
              examSets={modeExamSets}
              aoiAssessments={aoiAssessments}
              marks={marks}
              fees={fees}
              expenses={expenses}
              budgets={budgets}
              vendorBills={vendorBills}
              loans={loans}
              payslips={payslips}
              gradingRules={gradingRules}
              staff={staff}
              studentAttendance={modeAttendance}
              reportComments={reportComments}
              onSaveReportComment={handleSaveReportComment}
              settings={settings}
              onOpenStudentProfile={handleOpenStudentProfile}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'student_id' && activeStudentForPortal && (
            <DigitalIdCard
              student={activeStudentForPortal}
              allStudents={modeStudents}
              classes={modeClasses}
              settings={settings}
              showSchoolPayCode={userRole !== 'dos'}
              canSwitchStudent={userRole !== 'student'}
              onSelectStudent={(id) => setSettings((prev) => ({ ...prev, activeStudentId: id }))}
              darkMode={darkMode}
            />
          )}

          {currentTab === 'settings' && (
            <SettingsModule
              userRole={userRole}
              settings={settings}
              setSettings={setSettings}
              staff={staff}
              setStaff={setStaff}
              classes={modeClasses}
              setClasses={setClasses}
              subjects={modeSubjects}
              setSubjects={setSubjects}
              students={modeStudents}
              setStudents={setStudents}
              gradingRules={gradingRules}
              setGradingRules={setGradingRules}
              auditTrail={auditTrail}
              onAddAudit={addAudit}
              onExportAllData={handleExportAllData}
              onImportAllData={handleImportAllData}
              onResetData={handleResetData}
              onToast={showToast}
              initialSubTab={
                subTabTarget.tab === 'settings'
                  ? (subTabTarget.subTab as
                      | 'school'
                      | 'curriculum'
                      | 'preferences'
                      | 'roles'
                      | 'audit'
                      | 'backup'
                      | undefined)
                  : undefined
              }
              subTabTrigger={subTabTarget.trigger}
              darkMode={darkMode}
              setDarkMode={setDarkMode}
            />
          )}
        </main>
      </div>

      {/* Live Toast Feedback */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-medium shadow-lg"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
