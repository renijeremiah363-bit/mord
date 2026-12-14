import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart2,
  CandlestickChart,
  Download,
  FileText,
  Maximize2,
  Minimize2,
  Presentation,
  Printer,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  AoiAssessment,
  AppSettings,
  Exam,
  ExamSet,
  Expense,
  FeeTransaction,
  GradingRule,
  Payslip,
  ReportCommentRecord,
  SchoolBudget,
  SchoolClass,
  SchoolLoan,
  Staff,
  Student,
  StudentAttendanceRow,
  StudentMark,
  Subject,
  UserRole,
  VendorBill,
} from '../types';
import {
  aggregateClassExamAverages,
  aggregateMonthlyCashflow,
  buildClassMarkSheet,
  calculateBursarFinancialProjection,
  calculateGradeForScore,
  calculateSchoolFinancialReport,
  canRoleViewFinancialReports,
  computeDynamicExamFinalMark,
  computeMarkTotal,
  formatDateDMY,
  formatUGX,
  getActiveReportCardExamSet,
  resolveExamTests,
} from '../utils/eduflowLogic';
import { ReportCardView } from './ReportCardView';
import {
  BarChartCard,
  DoughnutChartCard,
  ExnessPoint,
  ExnessTrendChart,
} from './InteractiveCharts';

export type AnalyticsMode = 'marksheet' | 'academic' | 'comparison' | 'financial';

interface AnalyticsModuleProps {
  userRole?: UserRole;
  initialMode?: AnalyticsMode;
  initialClassFilter?: string;
  filterTrigger?: number;
  passMark?: number;
  students: Student[];
  classes: SchoolClass[];
  subjects: Subject[];
  exams: Exam[];
  examSets?: ExamSet[];
  aoiAssessments?: AoiAssessment[];
  marks: StudentMark[];
  fees: FeeTransaction[];
  expenses: Expense[];
  budgets?: SchoolBudget[];
  vendorBills?: VendorBill[];
  loans?: SchoolLoan[];
  payslips?: Payslip[];
  gradingRules: GradingRule[];
  staff?: Staff[];
  studentAttendance?: StudentAttendanceRow[];
  reportComments?: ReportCommentRecord[];
  onSaveReportComment?: (record: ReportCommentRecord) => void;
  settings?: AppSettings;
  onOpenStudentProfile?: (studentId: string) => void;
  darkMode: boolean;
}

export const AnalyticsModule: React.FC<AnalyticsModuleProps> = ({
  userRole = 'head_teacher',
  initialMode = 'marksheet',
  initialClassFilter = 'all',
  filterTrigger = 0,
  passMark = 50,
  students,
  classes,
  subjects,
  exams,
  examSets = [],
  aoiAssessments = [],
  marks,
  fees,
  expenses,
  budgets = [],
  vendorBills = [],
  loans = [],
  payslips = [],
  gradingRules,
  staff = [],
  studentAttendance = [],
  reportComments = [],
  onSaveReportComment,
  settings,
  onOpenStudentProfile,
  darkMode,
}) => {
  const isBursar = userRole === 'bursar';
  const canViewFinance = canRoleViewFinancialReports(userRole);
  const canPresentAssembly =
    userRole === 'dos' ||
    userRole === 'head_teacher' ||
    userRole === 'deputy_head' ||
    userRole === 'admin';
  const [mode, setMode] = useState<AnalyticsMode>(
    initialMode === 'financial' && !canViewFinance ? 'marksheet' : initialMode
  );
  const [showAssemblyModal, setShowAssemblyModal] = useState(false);
  const [timeframe, setTimeframe] = useState<'weekly' | 'monthly' | 'termly' | 'yearly'>('monthly');
  const [chartStyle, setChartStyle] = useState<'line' | 'candles' | 'bars'>('line');
  const [showMA, setShowMA] = useState(true);
  const [showTarget, setShowTarget] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [filterClassId, setFilterClassId] = useState<string>(initialClassFilter || 'all');
  const [filterSubjectId, setFilterSubjectId] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Class Mark Sheet filters & report preview modals
  const [marksheetClassId, setMarksheetClassId] = useState<string>(
    initialClassFilter && initialClassFilter !== 'all'
      ? initialClassFilter
      : classes.find((c) => c.id === 'c-s1')?.id || classes[0]?.id || 'c-s1'
  );
  const [marksheetStream, setMarksheetStream] = useState<string>('all');
  const [marksheetStatus, setMarksheetStatus] = useState<string>('all');
  const [marksheetSearch, setMarksheetSearch] = useState<string>('');
  const [showClassReportModal, setShowClassReportModal] = useState(false);
  const [showFinancialReportModal, setShowFinancialReportModal] = useState(false);
  const [selectedStudentReportId, setSelectedStudentReportId] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode === 'financial' && !canViewFinance ? 'marksheet' : initialMode);
  }, [initialMode, filterTrigger, canViewFinance]);

  useEffect(() => {
    if (mode === 'financial' && !canViewFinance) {
      setMode('marksheet');
    }
  }, [mode, canViewFinance]);

  useEffect(() => {
    setFilterClassId(initialClassFilter || 'all');
    if (initialClassFilter && initialClassFilter !== 'all') {
      setMarksheetClassId(initialClassFilter);
      setMarksheetStream('all');
    }
  }, [initialClassFilter, filterTrigger]);

  useEffect(() => {
    if (classes.length > 0 && !classes.some((c) => c.id === marksheetClassId)) {
      setMarksheetClassId(classes[0].id);
      setMarksheetStream('all');
    }
  }, [classes, marksheetClassId]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const activeReportExamSet = useMemo(
    () => getActiveReportCardExamSet(examSets),
    [examSets]
  );

  // Mark sheet matrix calculation (live)
  const markSheet = useMemo(() => {
    const res = buildClassMarkSheet({
      classId: marksheetClassId,
      stream: marksheetStream,
      statusFilter: marksheetStatus,
      students,
      classes,
      subjects,
      exams,
      marks,
      examSets,
      aoiAssessments,
      gradingRules,
      passMark,
    });
    const q = marksheetSearch.trim().toLowerCase();
    const filteredRows = q
      ? res.rows.filter(
          (r) =>
            r.studentName.toLowerCase().includes(q) ||
            r.admissionNo.toLowerCase().includes(q)
        )
      : res.rows;
    const classObj = classes.find((c) => c.id === marksheetClassId);
    const subjectColumns = res.subjectAverages.map((sa) => ({
      subjectId: sa.subjectId,
      name: sa.subjectName,
      code: sa.shortCode,
      average: sa.average,
      entries: sa.entries,
    }));
    const topStudent = filteredRows.find((r) => r.subjectsCount > 0) || null;
    return {
      className: classObj?.name || 'All Classes',
      subjectColumns,
      rows: filteredRows,
      gradeCounts: res.gradeCounts,
      classAverage: res.classAverage,
      passRate: res.passRate,
      gradedStudentsCount: res.gradedStudentsCount,
      topStudent,
    };
  }, [
    marksheetClassId,
    marksheetStream,
    marksheetStatus,
    marksheetSearch,
    students,
    classes,
    subjects,
    exams,
    examSets,
    aoiAssessments,
    marks,
    gradingRules,
    passMark,
  ]);

  // Financial report live calculation
  const financialReport = useMemo(() => {
    const raw = calculateSchoolFinancialReport({
      students,
      classes,
      fees,
      expenses,
      budgets,
      vendorBills,
      loans,
      payslips,
    });
    return {
      ...raw,
      totalOutstanding: raw.totalOwed,
      totalUnpaidBills: raw.unpaidBillsTotal,
      totalActiveLoans: raw.activeLoansBalance,
      totalOperatingExpenses: raw.totalExpenses,
      totalNetPayroll: raw.netPayroll,
      netFinancialPosition: raw.netPositionAfterPayrollAndBills,
      channelBreakdown: raw.byChannel,
      budgetVarianceRows: raw.byExpenseCategory,
      classFeeBreakdown: raw.byClassFees.map((c) => ({
        ...c,
        studentCount: c.studentsCount,
        balance: c.owed,
      })),
    };
  }, [students, classes, fees, expenses, budgets, vendorBills, loans, payslips]);

  // Academic Assembly summary (school-wide leaderboard & champions)
  const assemblySummary = useMemo(() => {
    const classRanks = aggregateClassExamAverages(classes, exams, marks, examSets, aoiAssessments).sort(
      (a, b) => b.average - a.average
    );
    const learnerAvgs = students
      .map((stu) => {
        const myMarks = marks.filter((m) => m.studentId === stu.id);
        const totals = myMarks
          .map((m) => {
            const ex = exams.find((e) => e.id === m.examId);
            const set = ex?.examSetId ? examSets.find((es) => es.id === ex.examSetId) : undefined;
            return computeMarkTotal(
              m,
              set
                ? {
                    examSet: set,
                    aoiAssessments,
                    studentId: stu.id,
                    subjectId: ex?.subjectId,
                    term: ex?.term,
                  }
                : undefined
            );
          })
          .filter((v): v is number => v !== null);
        const avg = totals.length
          ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length)
          : null;
        return {
          student: stu,
          className: classes.find((c) => c.id === stu.classId)?.name || stu.classId,
          avg,
          subjectsCount: totals.length,
        };
      })
      .filter((r): r is { student: Student; className: string; avg: number; subjectsCount: number } => r.avg !== null)
      .sort((a, b) => b.avg - a.avg);

    const overallMean = learnerAvgs.length
      ? Math.round(learnerAvgs.reduce((s, r) => s + r.avg, 0) / learnerAvgs.length)
      : 0;
    const passCount = learnerAvgs.filter((r) => r.avg >= passMark).length;
    const overallPassRate = learnerAvgs.length
      ? Math.round((passCount / learnerAvgs.length) * 100)
      : 0;

    return {
      classRanks,
      topLearners: learnerAvgs.slice(0, 6),
      overallMean,
      overallPassRate,
      gradedCount: learnerAvgs.length,
      unebSubmittedCount: exams.filter((e) => e.unebSubmitted).length,
    };
  }, [classes, exams, examSets, aoiAssessments, marks, students, passMark]);

  // Detailed student marks breakdown for Academic / Comparison modes
  const academicRows = useMemo(() => {
    const filteredExams = exams.filter((e) => {
      if (filterClassId !== 'all' && e.classId !== filterClassId) return false;
      if (filterSubjectId !== 'all' && e.subjectId !== filterSubjectId) return false;
      if (filterStatus !== 'all' && e.status !== filterStatus) return false;
      return true;
    });
    const examMap = new Map<string, Exam>(filteredExams.map((e) => [e.id, e]));

    return marks
      .filter((m) => examMap.has(m.examId))
      .map((m) => {
        const ex = examMap.get(m.examId)!;
        const stu = students.find((s) => s.id === m.studentId);
        const cls = classes.find((c) => c.id === ex.classId);
        const sub = subjects.find((s) => s.id === ex.subjectId);
        const set = ex.examSetId ? examSets.find((es) => es.id === ex.examSetId) : undefined;
        const tests = resolveExamTests(set);
        const dyn = computeDynamicExamFinalMark({
          examSet: set,
          mark: m,
          aoiAssessments,
          studentId: m.studentId,
          subjectId: ex.subjectId,
          term: ex.term,
        });
        const total = set ? dyn.finalScore : computeMarkTotal(m);
        const breakdownText = set
          ? tests
              .map((t) => {
                const br = dyn.breakdown.find((b) => b.test.id === t.id);
                if (br?.state === 'absent') return `${t.name}: AB`;
                if (br?.state === 'exempt') return `${t.name}: EX`;
                return `${t.name}: ${br?.rawScore !== null && br?.rawScore !== undefined ? `${br.rawScore}/${t.maxScore}` : '—'}`;
              })
              .join(' · ')
          : `CW ${m.classwork ?? '—'}/30 · Mid ${m.midTerm ?? '—'}/20 · End ${m.endTerm ?? '—'}/50`;
        const grade = calculateGradeForScore(total, gradingRules);
        return {
          id: m.id,
          studentId: m.studentId,
          studentName: stu?.fullName || m.studentId,
          admissionNo: stu?.admissionNo || '',
          className: cls?.name || ex.classId,
          subjectName: sub?.name || ex.subjectId,
          examName: set?.name || ex.name,
          examStatus: ex.status,
          breakdownText,
          testPercentages: dyn.breakdown.map((b) => ({
            testId: b.test.id,
            testName: b.test.name,
            weightPct: b.test.weightPct,
            pct: b.weightedScore !== null && b.test.weightPct > 0 ? Math.round((b.weightedScore / b.test.weightPct) * 100) : 0,
          })),
          classwork: m.classwork ?? 0,
          midTerm: m.midTerm ?? 0,
          endTerm: m.endTerm ?? 0,
          total: total ?? 0,
          grade: grade.label,
          remark: grade.remark,
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [exams, examSets, aoiAssessments, marks, students, classes, subjects, filterClassId, filterSubjectId, filterStatus, gradingRules]);

  // Exness-style chart series
  const chartSeries: ExnessPoint[] = useMemo(() => {
    if (mode === 'financial') {
      const posted = fees.filter((f) => f.status === 'Posted');
      const totalFees = posted.reduce((s, f) => s + f.amount, 0);
      const totalExp = expenses.reduce((s, e) => s + e.amount, 0);
      const monthlyLive = aggregateMonthlyCashflow(fees, expenses);

      if (timeframe === 'weekly') {
        const sortedPosted = [...posted].sort((a, b) => a.date.localeCompare(b.date));
        const buckets = [0, 0, 0, 0, 0];
        const expBuckets = [0, 0, 0, 0, 0];
        sortedPosted.forEach((f) => {
          const day = Math.min(31, Math.max(1, Number(f.date.slice(8, 10)) || 1));
          const wkIdx = Math.min(4, Math.floor((day - 1) / 7));
          buckets[wkIdx] += f.amount;
        });
        expenses.forEach((e) => {
          const day = Math.min(31, Math.max(1, Number(e.date.slice(8, 10)) || 1));
          const wkIdx = Math.min(4, Math.floor((day - 1) / 7));
          expBuckets[wkIdx] += e.amount;
        });
        return buckets.map((val, idx) => ({
          label: `Week ${idx + 1}`,
          value: val,
          secondaryValue: expBuckets[idx],
          open: idx > 0 ? buckets[idx - 1] : Math.round(val * 0.85),
          close: val,
          high: Math.round(Math.max(val, idx > 0 ? buckets[idx - 1] : val) * 1.08),
          low: Math.round(Math.min(val, idx > 0 ? buckets[idx - 1] : val) * 0.85),
        }));
      }
      if (timeframe === 'termly') {
        return [
          { label: 'Term 1 2025', value: 7800000, secondaryValue: 5900000, open: 7200000, close: 7800000 },
          { label: 'Term 2 2025', value: 8400000, secondaryValue: 6400000, open: 7800000, close: 8400000 },
          { label: 'Term 3 2025', value: 8950000, secondaryValue: 6900000, open: 8400000, close: 8950000 },
          { label: 'Term 1 2026', value: 9200000, secondaryValue: 7200000, open: 8950000, close: 9200000 },
          { label: 'Term 2 2026', value: 9650000, secondaryValue: 7400000, open: 9200000, close: 9650000 },
          { label: 'Term 3 2026 (Live)', value: totalFees, secondaryValue: totalExp, open: 9650000, close: totalFees },
        ];
      }
      if (timeframe === 'yearly') {
        return [
          { label: '2023', value: 21500000, secondaryValue: 18400000, open: 19000000, close: 21500000 },
          { label: '2024', value: 24800000, secondaryValue: 20100000, open: 21500000, close: 24800000 },
          { label: '2025', value: 27400000, secondaryValue: 21900000, open: 24800000, close: 27400000 },
          { label: '2026 Live', value: 18850000 + totalFees, secondaryValue: 14600000 + totalExp, open: 25000000, close: 18850000 + totalFees },
        ];
      }
      return monthlyLive.map((m, idx) => ({
        label: m.label,
        value: m.collected,
        secondaryValue: m.spent,
        open: idx > 0 ? monthlyLive[idx - 1].collected : Math.round(m.collected * 0.88),
        close: m.collected,
        high: Math.round(m.collected * 1.09),
        low: Math.round(m.collected * 0.82),
      }));
    }

    if (mode === 'comparison') {
      const classStats = aggregateClassExamAverages(classes, exams, marks, examSets, aoiAssessments);
      return classStats.map((cs) => {
        const filteredRows = academicRows.filter((r) => r.className === cs.className);
        const avg =
          filterClassId !== 'all' || filterSubjectId !== 'all' || filterStatus !== 'all'
            ? filteredRows.length
              ? Math.round(filteredRows.reduce((s, r) => s + r.total, 0) / filteredRows.length)
              : cs.average
            : cs.average;
        return {
          id: cs.classId,
          label: cs.shortLabel,
          value: avg,
          volume: filteredRows.length || cs.entriesCount || 1,
          open: Math.max(0, avg - 6),
          close: avg,
          high: Math.min(100, avg + 8),
          low: Math.max(0, avg - 10),
        };
      });
    }

    const currentAvg = academicRows.length
      ? Math.round(academicRows.reduce((s, r) => s + r.total, 0) / academicRows.length)
      : 0;
    const reportTests = resolveExamTests(activeReportExamSet);
    const cwAvg = academicRows.length
      ? Math.round(academicRows.reduce((s, r) => s + (r.classwork / 30) * 100, 0) / academicRows.length)
      : 0;
    const midAvg = academicRows.length
      ? Math.round(academicRows.reduce((s, r) => s + (r.midTerm / 20) * 100, 0) / academicRows.length)
      : 0;

    if (timeframe === 'weekly') {
      return [
        { label: 'Wk 1', value: Math.max(0, cwAvg - 4), open: Math.max(0, cwAvg - 7), close: Math.max(0, cwAvg - 4), volume: academicRows.length },
        { label: 'Wk 2', value: cwAvg, open: Math.max(0, cwAvg - 4), close: cwAvg, volume: academicRows.length },
        { label: 'Wk 3', value: midAvg, open: cwAvg, close: midAvg, volume: academicRows.length },
        { label: 'Wk 4 (Now)', value: currentAvg, open: midAvg, close: currentAvg, volume: academicRows.length },
      ];
    }
    if (timeframe === 'yearly') {
      return [
        { label: '2023', value: 69, open: 65, close: 69, volume: 220 },
        { label: '2024', value: 73, open: 69, close: 73, volume: 240 },
        { label: '2025', value: 76, open: 73, close: 76, volume: 265 },
        { label: '2026 Live', value: currentAvg, open: 76, close: currentAvg, volume: academicRows.length },
      ];
    }
    const testPoints = reportTests.map((t, idx) => {
      const vals = academicRows
        .map((r) => r.testPercentages.find((tp) => tp.testId === t.id)?.pct)
        .filter((v): v is number => typeof v === 'number');
      const avg = vals.length ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : currentAvg;
      return {
        label: `${t.name} (${t.weightPct}%)`,
        value: avg,
        open: Math.max(0, avg - (idx === 0 ? 6 : 4)),
        close: avg,
        volume: academicRows.length,
      };
    });
    return [
      ...testPoints,
      {
        label: 'Overall Live Avg',
        value: currentAvg,
        open: testPoints.length ? testPoints[testPoints.length - 1].value : currentAvg,
        close: currentAvg,
        volume: academicRows.length,
      },
    ];
  }, [mode, timeframe, fees, expenses, classes, exams, examSets, aoiAssessments, activeReportExamSet, marks, academicRows, filterClassId, filterSubjectId, filterStatus]);

  const handleExportCsv = () => {
    let headers: string[] = [];
    let rows: string[][] = [];

    if (mode === 'marksheet') {
      headers = [
        'Rank',
        'Admission No',
        'Student Name',
        'Stream',
        ...markSheet.subjectColumns.map((s) => `${s.name} (%)`),
        'Average (%)',
        'Grade',
        'Verdict',
      ];
      rows = markSheet.rows.map((r) => [
        r.rank ? String(r.rank) : '—',
        r.admissionNo,
        r.studentName,
        r.stream,
        ...markSheet.subjectColumns.map((sc) =>
          r.cells[sc.subjectId]?.total !== null && r.cells[sc.subjectId]?.total !== undefined
            ? String(r.cells[sc.subjectId].total)
            : ''
        ),
        r.subjectsCount > 0 ? String(r.average) : '—',
        r.grade,
        r.subjectsCount === 0 ? 'Pending' : r.passed ? 'Pass' : 'Needs Support',
      ]);
    } else if (mode === 'financial') {
      headers = ['Class', 'Students', 'Expected Billed (UGX)', 'Collected (UGX)', 'Balance Owed (UGX)', 'Collection %'];
      rows = financialReport.classFeeBreakdown.map((c) => [
        c.className,
        String(c.studentCount),
        String(c.billed),
        String(c.collected),
        String(c.balance),
        `${c.collectionPct}%`,
      ]);
    } else {
      headers = ['Student', 'Admission No', 'Class', 'Subject', 'Exam', 'Tests Breakdown', 'Final Mark (%)', 'Grade'];
      rows = academicRows.map((r) => [
        r.studentName,
        r.admissionNo,
        r.className,
        r.subjectName,
        r.examName,
        r.breakdownText,
        String(r.total),
        r.grade,
      ]);
    }

    const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `EduFlow_${mode}_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleExportJson = () => {
    const payload =
      mode === 'marksheet'
        ? { reportType: 'Class Mark Sheet', generatedAt: new Date().toISOString(), markSheet }
        : mode === 'financial'
        ? { reportType: 'School Financial Report', generatedAt: new Date().toISOString(), financialReport }
        : {
            reportType: mode,
            timeframe,
            generatedAt: new Date().toISOString(),
            series: chartSeries,
            records: academicRows,
          };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    a.download = `EduFlow_${mode}_report_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const modeTabs: { id: AnalyticsMode; label: string }[] = isBursar
    ? [
        { id: 'financial', label: 'Financial Report & Cashflow' },
        { id: 'marksheet', label: 'Class Mark Sheet (View)' },
      ]
    : [
        { id: 'marksheet', label: 'Class Mark Sheet & Reports' },
        { id: 'academic', label: 'Academic Trend' },
        { id: 'comparison', label: 'Class Comparison' },
        ...(canViewFinance ? [{ id: 'financial' as const, label: 'Financial Report & Cashflow' }] : []),
      ];

  const selectedMarksheetClassObj = classes.find((c) => c.id === marksheetClassId) || classes[0];
  const gradeColorMap = ['#10b981', '#0ea5e9', '#f59e0b', '#6366f1', '#ef4444'];
  const gradeEntries = Object.entries(markSheet.gradeCounts);
  const selectedStudentRow = markSheet.rows.find((r) => r.studentId === selectedStudentReportId) || null;

  return (
    <div
      className={
        isFullscreen
          ? `fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`
          : 'space-y-6'
      }
    >
      <div className={isFullscreen ? 'space-y-5 w-full max-w-none' : 'space-y-5 max-w-7xl mx-auto'}>
        {/* Controls Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {mode === 'marksheet'
                ? `Class Academic Analysis & Mark Sheet — ${markSheet.className}`
                : mode === 'financial'
                ? 'School Financial Report & Cashflow Analytics'
                : 'Detailed Analytics & Performance'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {mode === 'marksheet'
                ? 'Live class mark sheet with subject graphs, full-screen review, and automatic report generation'
                : mode === 'financial'
                ? 'Automatic live financial calculations, payroll summary, budget variance, and printable Bursar report'
                : 'Live interactive charts with timeframe filters, Moving Average indicators, and full-screen table view'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canPresentAssembly && (
              <button
                type="button"
                onClick={() => setShowAssemblyModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Presentation className="w-3.5 h-3.5" />
                Academic Assembly Presentation
              </button>
            )}
            {mode === 'marksheet' && (
              <button
                type="button"
                onClick={() => setShowClassReportModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                Generate Class Report
              </button>
            )}
            {mode === 'financial' && (
              <button
                type="button"
                onClick={() => setShowFinancialReportModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                Generate Financial Report
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              {isFullscreen ? 'Exit Full Screen' : 'Maximize Full Screen'}
            </button>
          </div>
        </div>

        {/* Mode Bar */}
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex flex-wrap gap-1.5">
            {modeTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                  mode === tab.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {mode !== 'marksheet' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                {(['weekly', 'monthly', 'termly', 'yearly'] as const).map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-2.5 py-1 text-xs font-medium capitalize ${
                      timeframe === tf
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setChartStyle('line')}
                  title="Area / Line"
                  className={`p-1.5 ${chartStyle === 'line' ? 'bg-emerald-600 text-white' : 'text-slate-500'}`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setChartStyle('candles')}
                  title="Candlestick Range"
                  className={`p-1.5 ${chartStyle === 'candles' ? 'bg-emerald-600 text-white' : 'text-slate-500'}`}
                >
                  <CandlestickChart className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setChartStyle('bars')}
                  title="Volume Bars"
                  className={`p-1.5 ${chartStyle === 'bars' ? 'bg-emerald-600 text-white' : 'text-slate-500'}`}
                >
                  <BarChart2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowMA((v) => !v)}
                className={`px-2.5 py-1 rounded-xl border text-xs font-medium ${
                  showMA
                    ? 'border-amber-500/60 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    : 'border-slate-300 dark:border-slate-700 text-slate-500'
                }`}
              >
                MA(3)
              </button>
              <button
                type="button"
                onClick={() => setShowTarget((v) => !v)}
                className={`px-2.5 py-1 rounded-xl border text-xs font-medium ${
                  showTarget
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-slate-300 dark:border-slate-700 text-slate-500'
                }`}
              >
                Target Line
              </button>
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* MODE 1: CLASS MARK SHEET & AUTO ACADEMIC REPORTS              */}
        {/* ============================================================ */}
        {mode === 'marksheet' && (
          <div className="space-y-5">
            {/* Mark sheet filter strip */}
            <div
              className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div>
                <label className="block text-slate-500 mb-1 font-medium">Class</label>
                <select
                  value={marksheetClassId}
                  onChange={(e) => {
                    setMarksheetClassId(e.target.value);
                    setMarksheetStream('all');
                  }}
                  aria-label="Mark sheet class filter"
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1 font-medium">Stream</label>
                <select
                  value={marksheetStream}
                  onChange={(e) => setMarksheetStream(e.target.value)}
                  aria-label="Mark sheet stream filter"
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="all">All Streams</option>
                  {(selectedMarksheetClassObj?.streams || ['East', 'West']).map((st) => (
                    <option key={st} value={st}>
                      {st} Stream
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1 font-medium">Exam Approval Status</label>
                <select
                  value={marksheetStatus}
                  onChange={(e) => setMarksheetStatus(e.target.value)}
                  aria-label="Mark sheet status filter"
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="all">All Exam Records</option>
                  <option value="Published">Published Only</option>
                  <option value="Submitted">Submitted for Review</option>
                  <option value="Draft">Drafts</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1 font-medium">Search Student</label>
                <input
                  type="text"
                  value={marksheetSearch}
                  onChange={(e) => setMarksheetSearch(e.target.value)}
                  placeholder="Student name or Adm No..."
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
            </div>

            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                <div className="text-xs text-slate-500">Students in Class Sheet</div>
                <div className="text-xl font-bold tabular-nums mt-1">{markSheet.rows.length}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{markSheet.gradedStudentsCount} graded</div>
              </div>
              <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                <div className="text-xs text-slate-500">Class Mean Average</div>
                <div className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                  {markSheet.classAverage}%
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">Pass benchmark: {passMark}%</div>
              </div>
              <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                <div className="text-xs text-slate-500">Class Pass Rate</div>
                <div className="text-xl font-bold tabular-nums text-sky-600 dark:text-sky-400 mt-1">
                  {markSheet.passRate}%
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">Students scoring {passMark}%+</div>
              </div>
              <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                <div className="text-xs text-slate-500">Top Student</div>
                <div className="text-sm font-bold truncate mt-1">
                  {markSheet.topStudent ? markSheet.topStudent.studentName : 'No graded marks'}
                </div>
                <div className="text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {markSheet.topStudent && markSheet.topStudent.subjectsCount > 0
                    ? `${markSheet.topStudent.average}% (${markSheet.topStudent.grade})`
                    : '—'}
                </div>
              </div>
            </div>

            {/* Respective Subject & Grade Distribution Graphs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <BarChartCard
                title={`${markSheet.className} Subject Averages (%)`}
                subtitle="Live average score per subject in this mark sheet"
                data={markSheet.subjectColumns.map((sc) => ({
                  id: sc.subjectId,
                  label: sc.code,
                  value: sc.average,
                  subLabel: `${sc.name} (${sc.entries} marks)`,
                }))}
                unitSuffix="%"
                targetValue={passMark}
                targetLabel={`Pass ${passMark}%`}
                actionLabel="Full Report"
                onCardClick={() => setShowClassReportModal(true)}
                darkMode={darkMode}
              />

              <DoughnutChartCard
                title={`${markSheet.className} Grade Distribution`}
                subtitle="Breakdown of overall student grades across the class"
                centerLabel="Graded"
                centerValue={String(markSheet.gradedStudentsCount)}
                isCurrency={false}
                actionLabel="Full Report"
                slices={
                  gradeEntries.length > 0
                    ? gradeEntries.map(([label, count], idx) => ({
                        label: `Grade ${label}`,
                        value: count,
                        color: gradeColorMap[idx % gradeColorMap.length],
                      }))
                    : [{ label: 'No graded scores yet', value: 1, color: '#94a3b8' }]
                }
                onCardClick={() => setShowClassReportModal(true)}
                darkMode={darkMode}
              />
            </div>

            {/* Full Pivoted Class Mark Sheet Matrix */}
            <div
              className={`rounded-2xl border p-5 space-y-4 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                    {markSheet.className} Complete Student Mark Sheet
                  </h3>
                  <p className="text-xs text-slate-500">
                    Click any student row or &ldquo;Report Card&rdquo; to preview &amp; print their automatic report card
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFullscreen((f) => !f)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-xs font-semibold"
                  >
                    {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                    {isFullscreen ? 'Exit Full Screen' : 'Maximize Mark Sheet'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowClassReportModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Class Performance Report
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2.5 pr-3">Rank</th>
                      <th className="py-2.5 pr-3">Adm No</th>
                      <th className="py-2.5 pr-3">Student Name</th>
                      <th className="py-2.5 pr-3">Stream</th>
                      {markSheet.subjectColumns.map((sc) => (
                        <th key={sc.subjectId} className="py-2.5 px-2 text-right whitespace-nowrap">
                          {sc.code}
                        </th>
                      ))}
                      <th className="py-2.5 px-2 text-right">Avg %</th>
                      <th className="py-2.5 px-2">Grade</th>
                      <th className="py-2.5 px-2">Verdict</th>
                      <th className="py-2.5 text-right">Report Card</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                    {markSheet.rows.map((row) => (
                      <tr
                        key={row.studentId}
                        onClick={() => setSelectedStudentReportId(row.studentId)}
                        className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-2.5 pr-3 font-bold text-slate-700 dark:text-slate-200">
                          {row.rank ? `#${row.rank}` : '—'}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                          {row.admissionNo}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {row.studentName}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-500">{row.stream}</td>
                        {markSheet.subjectColumns.map((sc) => {
                          const cell = row.cells[sc.subjectId];
                          return (
                            <td key={sc.subjectId} className="py-2.5 px-2 text-right whitespace-nowrap">
                              {cell?.total !== null && cell?.total !== undefined ? (
                                <span>
                                  <strong
                                    className={
                                      cell.total >= passMark
                                        ? 'text-slate-900 dark:text-white'
                                        : 'text-rose-600 dark:text-rose-400'
                                    }
                                  >
                                    {cell.total}
                                  </strong>{' '}
                                  <span className="text-[11px] text-slate-400">{cell.grade}</span>
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="py-2.5 px-2 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {row.subjectsCount > 0 ? `${row.average}%` : '—'}
                        </td>
                        <td className="py-2.5 px-2 font-semibold">{row.grade}</td>
                        <td className="py-2.5 px-2 font-semibold">
                          {row.subjectsCount === 0 ? (
                            <span className="text-slate-400">Pending</span>
                          ) : row.passed ? (
                            <span className="text-emerald-600 dark:text-emerald-400">Pass</span>
                          ) : (
                            <span className="text-rose-600 dark:text-rose-400">Support</span>
                          )}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedStudentReportId(row.studentId);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            Report Card
                          </button>
                        </td>
                      </tr>
                    ))}
                    {markSheet.rows.length === 0 && (
                      <tr>
                        <td colSpan={9 + markSheet.subjectColumns.length} className="py-6 text-center text-slate-500">
                          No students found for this class and filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* MODE 2-4: EXNESS CHART + BREAKDOWN / FINANCIAL REPORT        */}
        {/* ============================================================ */}
        {mode !== 'marksheet' && (
          <>
            <ExnessTrendChart
              title={
                mode === 'financial'
                  ? `Cashflow & Fee Collection Trend (${timeframe})`
                  : mode === 'comparison'
                  ? 'Class-by-Class Average Performance (%)'
                  : `School Academic Score Trend (${timeframe})`
              }
              subtitle={
                mode === 'comparison'
                  ? 'Click any class point on the chart to filter the student table below'
                  : 'Hover over chart points to inspect exact figures, Moving Average (3), and period volume'
              }
              series={chartSeries}
              chartMode={chartStyle}
              showMA={showMA}
              showTarget={showTarget}
              targetValue={mode === 'financial' ? 2500000 : passMark}
              targetLabel={mode === 'financial' ? 'Monthly Target' : `Pass Benchmark (${passMark}%)`}
              isCurrency={mode === 'financial'}
              unitSuffix={mode === 'financial' ? '' : '%'}
              onSelectPoint={(pt) => {
                if (mode === 'comparison' && pt.id) {
                  setFilterClassId((prev) => (prev === pt.id ? 'all' : pt.id!));
                }
              }}
              darkMode={darkMode}
            />

            {mode === 'financial' && (
              <div className="space-y-5">
                {/* Live Automatic School Financial Calculations + Forecast */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="text-xs text-slate-500">Expected Fees vs Collected</div>
                    <div className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                      {formatUGX(financialReport.totalCollected)}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {financialReport.collectionRate}% of {formatUGX(financialReport.totalBilled)}
                    </div>
                  </div>
                  <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="text-xs text-slate-500">Outstanding Fee Arrears</div>
                    <div className="text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
                      {formatUGX(financialReport.totalOutstanding)}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Total Unpaid Bills: {formatUGX(financialReport.totalUnpaidBills)}
                    </div>
                  </div>
                  <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="text-xs text-slate-500">Unpaid Bills &amp; Active Loans</div>
                    <div className="text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-1">
                      {formatUGX(financialReport.totalUnpaidBills + financialReport.totalActiveLoans)}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Bills {formatUGX(financialReport.totalUnpaidBills)} &bull; Loans {formatUGX(financialReport.totalActiveLoans)}
                    </div>
                  </div>
                  <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="text-xs text-slate-500">Expenses + Net Payroll</div>
                    <div className="text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                      {formatUGX(financialReport.totalOperatingExpenses + financialReport.totalNetPayroll)}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      NSSF {formatUGX(financialReport.totalNssf)} &bull; PAYE {formatUGX(financialReport.totalPaye)}
                    </div>
                  </div>
                  <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="text-xs text-slate-500">Net Operating Cashflow</div>
                    <div
                      className={`text-lg font-bold tabular-nums mt-1 ${
                        financialReport.netOperatingCashflow >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatUGX(financialReport.netOperatingCashflow)}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      After bills &amp; payroll: {formatUGX(financialReport.netFinancialPosition)}
                    </div>
                  </div>
                </div>

                {/* Channel & Class Breakdown Tables */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className={`rounded-2xl border p-5 space-y-3 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <h3 className="font-semibold text-base">Fee Collection by Class</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs sm:text-sm text-left">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                            <th className="py-2 pr-3">Class</th>
                            <th className="py-2 pr-3 text-right">Billed</th>
                            <th className="py-2 pr-3 text-right">Collected</th>
                            <th className="py-2 text-right">Rate</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                          {financialReport.classFeeBreakdown.map((c) => (
                            <tr key={c.classId}>
                              <td className="py-2 pr-3 font-medium">
                                {c.className} <span className="text-xs text-slate-400">({c.studentCount})</span>
                              </td>
                              <td className="py-2 pr-3 text-right">{formatUGX(c.billed)}</td>
                              <td className="py-2 pr-3 text-right font-semibold text-emerald-600">
                                {formatUGX(c.collected)}
                              </td>
                              <td className="py-2 text-right font-bold">{c.collectionPct}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className={`rounded-2xl border p-5 space-y-3 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <h3 className="font-semibold text-base">Budgets vs Actual Expenses</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs sm:text-sm text-left">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                            <th className="py-2 pr-3">Category</th>
                            <th className="py-2 pr-3 text-right">Planned</th>
                            <th className="py-2 pr-3 text-right">Spent</th>
                            <th className="py-2 text-right">Remaining</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                          {financialReport.budgetVarianceRows.map((b) => (
                            <tr key={b.category}>
                              <td className="py-2 pr-3 font-medium">{b.category}</td>
                              <td className="py-2 pr-3 text-right">{formatUGX(b.planned)}</td>
                              <td className="py-2 pr-3 text-right">{formatUGX(b.spent)}</td>
                              <td
                                className={`py-2 text-right font-bold ${
                                  b.variance >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                }`}
                              >
                                {formatUGX(b.variance)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Breakdown Table Below */}
            <div
              className={`rounded-2xl border p-5 space-y-4 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                  {mode === 'financial' ? 'Fee Receipts Breakdown Table' : 'Student Performance Breakdown Table'}
                </h3>

                {mode !== 'financial' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={filterClassId}
                      onChange={(e) => setFilterClassId(e.target.value)}
                      aria-label="Filter by class"
                      className={`px-3 py-1.5 rounded-xl border text-xs ${
                        darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    >
                      <option value="all">All Classes</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filterSubjectId}
                      onChange={(e) => setFilterSubjectId(e.target.value)}
                      aria-label="Filter by subject"
                      className={`px-3 py-1.5 rounded-xl border text-xs ${
                        darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    >
                      <option value="all">All Subjects</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      aria-label="Filter by approval status"
                      className={`px-3 py-1.5 rounded-xl border text-xs ${
                        darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    >
                      <option value="all">All Statuses</option>
                      <option value="Published">Published</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Draft">Draft</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                {mode === 'financial' ? (
                  <table className="w-full text-xs sm:text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-2.5 pr-3">Receipt</th>
                        <th className="py-2.5 pr-3">Student</th>
                        <th className="py-2.5 pr-3">Channel</th>
                        <th className="py-2.5 pr-3">Date</th>
                        <th className="py-2.5 pr-3 text-right">Amount</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                      {fees.map((f) => (
                        <tr key={f.id}>
                          <td className="py-2.5 pr-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                            {f.receiptNo}
                          </td>
                          <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">{f.studentName}</td>
                          <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{f.paymentMethod}</td>
                          <td className="py-2.5 pr-3 text-slate-500">{formatDateDMY(f.date)}</td>
                          <td className="py-2.5 pr-3 text-right font-bold text-slate-900 dark:text-white">
                            {formatUGX(f.amount)}
                          </td>
                          <td className="py-2.5 font-semibold text-emerald-600 dark:text-emerald-400">{f.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-xs sm:text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-2.5 pr-3">Student</th>
                        <th className="py-2.5 pr-3">Class</th>
                        <th className="py-2.5 pr-3">Subject</th>
                        <th className="py-2.5 pr-3">Exam &amp; Tests Breakdown</th>
                        <th className="py-2.5 pr-3 text-right">Final (%)</th>
                        <th className="py-2.5 pr-3">Grade</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                      {academicRows.map((r) => (
                        <tr
                          key={r.id}
                          onClick={() => onOpenStudentProfile && onOpenStudentProfile(r.studentId)}
                          className={onOpenStudentProfile ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40' : ''}
                        >
                          <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">{r.studentName}</td>
                          <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{r.className}</td>
                          <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{r.subjectName}</td>
                          <td className="py-2.5 pr-3 text-xs text-slate-600 dark:text-slate-300">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{r.examName}:</span>{' '}
                            {r.breakdownText}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                            {r.total}%
                          </td>
                          <td className="py-2.5 pr-3 font-semibold">{r.grade}</td>
                          <td className="py-2.5 font-semibold">{r.examStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Automatic Printable Class Academic Performance Report Modal */}
      {showClassReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`print-area w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-5 ${
              darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
            }`}
          >
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  {settings?.schoolName || 'Greenhill Academy Kampala'} &bull; {settings?.currentTerm || 'Term 3, 2026'}
                </div>
                <h3 className="text-xl font-bold mt-0.5">
                  Official Class Academic Report — {markSheet.className}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Generated automatically on {formatDateDMY(new Date().toISOString().split('T')[0])} &bull; Pass Mark: {passMark}%
                </p>
              </div>
              <button type="button" onClick={() => setShowClassReportModal(false)} aria-label="Close report">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">Class Average</div>
                <div className="text-lg font-bold tabular-nums text-emerald-600">{markSheet.classAverage}%</div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">Pass Rate</div>
                <div className="text-lg font-bold tabular-nums">{markSheet.passRate}%</div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">Graded Learners</div>
                <div className="text-lg font-bold tabular-nums">
                  {markSheet.gradedStudentsCount} / {markSheet.rows.length}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">Top Student</div>
                <div className="text-sm font-bold truncate">
                  {markSheet.topStudent?.studentName || '—'} ({markSheet.topStudent?.average ?? '—'}%)
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-2">Subject Performance Summary</h4>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">Subject</th>
                    <th className="py-2 pr-3 text-right">Students Marked</th>
                    <th className="py-2 pr-3 text-right">Subject Average</th>
                    <th className="py-2 text-right">Status vs {passMark}%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                  {markSheet.subjectColumns.map((sc) => (
                    <tr key={sc.subjectId}>
                      <td className="py-2 pr-3 font-medium">
                        {sc.name} ({sc.code})
                      </td>
                      <td className="py-2 pr-3 text-right">{sc.entries}</td>
                      <td className="py-2 pr-3 text-right font-bold">{sc.average}%</td>
                      <td
                        className={`py-2 text-right font-semibold ${
                          sc.average >= passMark ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {sc.average >= passMark ? 'Above Pass Mark' : 'Needs Review'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-2">Student Ranking &amp; Overall Averages</h4>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">Rank</th>
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Stream</th>
                    <th className="py-2 pr-3 text-right">Average</th>
                    <th className="py-2 pr-3">Grade</th>
                    <th className="py-2">Remark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                  {markSheet.rows.map((r) => (
                    <tr key={r.studentId}>
                      <td className="py-1.5 pr-3 font-bold">{r.rank ? `#${r.rank}` : '—'}</td>
                      <td className="py-1.5 pr-3 font-medium">{r.studentName}</td>
                      <td className="py-1.5 pr-3">{r.stream}</td>
                      <td className="py-1.5 pr-3 text-right font-bold">{r.subjectsCount > 0 ? `${r.average}%` : '—'}</td>
                      <td className="py-1.5 pr-3 font-semibold">{r.grade}</td>
                      <td className="py-1.5 text-slate-500">{r.remark}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Official Class Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Automatic Individual Student Report Card Modal */}
      {selectedStudentRow && (() => {
        const stuObj = students.find((s) => s.id === selectedStudentRow.studentId);
        if (!stuObj || !settings) return null;
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div
              className={`w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border p-5 space-y-4 ${
                darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="text-sm font-bold">
                  Student Academic Report Card — {stuObj.fullName}
                </div>
                <div className="flex items-center gap-2">
                  {onOpenStudentProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        const sid = stuObj.id;
                        setSelectedStudentReportId(null);
                        onOpenStudentProfile(sid);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                    >
                      Open Full 8-Tab Profile
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedStudentReportId(null)}
                    aria-label="Close report card modal"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <ReportCardView
                student={stuObj}
                students={students}
                classes={classes}
                subjects={subjects}
                exams={exams}
                examSets={examSets}
                marks={marks}
                aoiAssessments={aoiAssessments}
                staff={staff}
                attendance={studentAttendance}
                gradingRules={gradingRules}
                settings={settings}
                userRole={userRole}
                reportComments={reportComments}
                onSaveReportComment={onSaveReportComment}
                darkMode={darkMode}
              />
            </div>
          </div>
        );
      })()}

      {/* DOS Academic Assembly Presentation Deck Modal */}
      {showAssemblyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`print-area w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border p-6 sm:p-8 space-y-6 ${
              darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  {settings?.schoolName || 'Greenhill Academy Kampala'} &bull; Academic Assembly Deck
                </div>
                <h3 className="text-2xl font-bold mt-1">
                  Director of Studies Academic Assembly Brief ({settings?.currentTerm || 'Term 3, 2026'})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live academic standings prepared for staff &amp; learners assembly &bull; {formatDateDMY(new Date().toISOString().split('T')[0])}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Assembly Sheet
                </button>
                <button
                  type="button"
                  onClick={() => setShowAssemblyModal(false)}
                  aria-label="Close assembly modal"
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">School Mean Score</div>
                <div className="text-2xl font-bold tabular-nums text-emerald-600 mt-1">
                  {assemblySummary.overallMean}%
                </div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">Overall Pass Rate</div>
                <div className="text-2xl font-bold tabular-nums text-sky-600 mt-1">
                  {assemblySummary.overallPassRate}%
                </div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">Leading Class</div>
                <div className="text-base font-bold mt-1 truncate">
                  {assemblySummary.classRanks[0]?.className || '—'} ({assemblySummary.classRanks[0]?.average || 0}%)
                </div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">UNEB Submissions</div>
                <div className="text-2xl font-bold tabular-nums mt-1">
                  {assemblySummary.unebSubmittedCount}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Performing Scholars */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <h4 className="font-bold text-sm flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  Academic Assembly Honour Roll (Top Scholars)
                </h4>
                <div className="space-y-2.5">
                  {assemblySummary.topLearners.map((item, idx) => (
                    <div
                      key={item.student.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{item.student.fullName}</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {item.className} ({item.student.stream}) &bull; {item.subjectsCount} subject{item.subjectsCount === 1 ? '' : 's'}
                          </div>
                        </div>
                      </div>
                      <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                        {item.avg}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Class Performance Leaderboard */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <h4 className="font-bold text-sm">Class Ranking Leaderboard</h4>
                <div className="space-y-3">
                  {assemblySummary.classRanks.map((cr, idx) => (
                    <div key={cr.classId} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">
                          #{idx + 1} {cr.className}
                        </span>
                        <span className="font-bold tabular-nums">{cr.average}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            cr.average >= passMark ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${Math.min(100, cr.average)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Automatic Printable School Financial Report Modal */}
      {showFinancialReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`print-area w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-5 ${
              darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
            }`}
          >
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  {settings?.schoolName || 'Greenhill Academy Kampala'} &bull; Bursar&rsquo;s Office
                </div>
                <h3 className="text-xl font-bold mt-0.5">
                  Official School Financial Report ({settings?.currentTerm || 'Term 3, 2026'})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automatically computed on {formatDateDMY(new Date().toISOString().split('T')[0])} from live school ledgers
                </p>
              </div>
              <button type="button" onClick={() => setShowFinancialReportModal(false)} aria-label="Close report">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs tabular-nums">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="font-bold text-sm text-emerald-600">1. Fee Income &amp; Receivables</div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Expected Fees (Billed):</span>
                  <strong>{formatUGX(financialReport.totalBilled)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Collected (Posted Receipts):</span>
                  <strong className="text-emerald-600">{formatUGX(financialReport.totalCollected)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Collection Rate:</span>
                  <strong>{financialReport.collectionRate}%</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Outstanding Fee Arrears:</span>
                  <strong className="text-amber-600">{formatUGX(financialReport.totalOutstanding)}</strong>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="font-bold text-sm text-sky-600">2. Expenditure, Payroll &amp; Net Cashflow</div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Operating Expenses:</span>
                  <strong>{formatUGX(financialReport.totalOperatingExpenses)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Net Staff Payroll Paid:</span>
                  <strong>{formatUGX(financialReport.totalNetPayroll)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Statutory NSSF + PAYE:</span>
                  <strong>{formatUGX(financialReport.totalNssf + financialReport.totalPaye)}</strong>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-slate-800">
                  <span className="font-semibold">Net Operating Cashflow:</span>
                  <strong
                    className={financialReport.netOperatingCashflow >= 0 ? 'text-emerald-600' : 'text-rose-600'}
                  >
                    {formatUGX(financialReport.netOperatingCashflow)}
                  </strong>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs tabular-nums">
              <div className="font-bold text-sm">3. Payment Channels Breakdown</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {financialReport.channelBreakdown.map((ch) => (
                  <div key={ch.channel} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950">
                    <div className="text-slate-500">{ch.channel}</div>
                    <div className="font-bold mt-0.5">{formatUGX(ch.amount)}</div>
                    <div className="text-[11px] text-emerald-600">{ch.sharePct}% share</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs tabular-nums">
              <div className="font-bold text-sm">4. Liabilities &amp; Overall Financial Position</div>
              <div className="flex justify-between">
                <span className="text-slate-500">Unpaid Vendor Bills:</span>
                <strong>{formatUGX(financialReport.totalUnpaidBills)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Active School Bank Loan Balances:</span>
                <strong>{formatUGX(financialReport.totalActiveLoans)}</strong>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-slate-800 text-sm">
                <span className="font-bold">Net School Financial Position (Cashflow minus Liabilities):</span>
                <strong
                  className={financialReport.netFinancialPosition >= 0 ? 'text-emerald-600' : 'text-rose-600'}
                >
                  {formatUGX(financialReport.netFinancialPosition)}
                </strong>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Official Financial Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
