import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Download,
  Eye,
  Lock,
  Search,
  Send,
  Upload,
} from 'lucide-react';
import {
  AoiAssessment,
  AppSettings,
  Exam,
  ExamSet,
  ExamTestComponent,
  GradingRule,
  SchoolClass,
  Staff,
  Student,
  StudentMark,
  Subject,
  SubjectAssignment,
  UserRole,
} from '../types';
import {
  DEFAULT_LEVEL_GRADING_RULES,
  buildClassMarkSheet,
  calculateGradeByLevel,
  computeDynamicExamFinalMark,
  computeNcdcCaScore,
  parseAoiCellScore,
  resolveSubjectAoiSlots,
} from '../utils/eduflowLogic';

interface TeacherMarksGradebookProps {
  userRole: UserRole;
  isDOS: boolean;
  activeTeacherId: string;
  onSwitchTeacher: (teacherId: string) => void;
  staff: Staff[];
  assignments: SubjectAssignment[];
  classes: SchoolClass[];
  subjects: Subject[];
  students: Student[];
  examSets: ExamSet[];
  selectedSetId: string;
  onSelectSet: (setId: string) => void;
  activeExamSet?: ExamSet;
  activeExamTests: ExamTestComponent[];
  selectedTestId: string;
  onSelectTest: (testId: string) => void;
  selectedClassId: string;
  onSelectClass: (classId: string) => void;
  selectedSubjectId: string;
  onSelectSubject: (subjectId: string) => void;
  allowedClasses: SchoolClass[];
  myClassTeacherClasses?: SchoolClass[];
  allowedSubjectsForClass: Subject[];
  matchingExams: Exam[];
  exams: Exam[];
  activeExam: Exam | null;
  onSelectExamId: (examId: string) => void;
  onEnsureExam: () => Exam | null;
  marks: StudentMark[];
  onUpsertScore: (
    studentId: string,
    test: ExamTestComponent,
    value: number | null,
    explicitExamId?: string
  ) => void;
  onUpsertState: (
    studentId: string,
    testId: string | 'ALL',
    nextState: StudentMark['state'],
    explicitExamId?: string
  ) => void;
  aoiAssessments: AoiAssessment[];
  onUpsertAoiCell: (studentId: string, topicTitle: string, score: number | null) => void;
  onRateAoi?: (studentId: string, rating: 1 | 2 | 3) => void;
  onRemoveAoi?: (aoiId: string, studentName: string) => void;
  onFillAoiRemainingGood?: (unscoredStudents: Student[]) => void;
  aoiTopic?: string;
  setAoiTopic?: (topic: string) => void;
  aoiActivityType?: AoiAssessment['activityType'];
  setAoiActivityType?: (type: AoiAssessment['activityType']) => void;
  marksLockedForTeacher: boolean;
  onSubmitToClassTeacher: () => void;
  onDownloadCsv: () => void;
  onImportCsv: (e: React.ChangeEvent<HTMLInputElement>) => void;
  gradingRules: GradingRule[];
  settings: AppSettings;
  onToast: (msg: string) => void;
  darkMode: boolean;
}

function formatStatusLabel(status?: Exam['status']): string {
  switch (status) {
    case 'Submitted':
      return 'Sent to Class Teacher';
    case 'ClassTeacherVerified':
      return 'Checked by Class Teacher';
    case 'Approved':
      return 'Approved by DOS';
    case 'Published':
      return 'Published on Reports';
    case 'Returned':
      return 'Sent Back to Fix';
    default:
      return 'Draft (Not Sent)';
  }
}

export const TeacherMarksGradebook: React.FC<TeacherMarksGradebookProps> = ({
  userRole,
  isDOS,
  activeTeacherId,
  onSwitchTeacher,
  staff,
  assignments,
  classes,
  subjects,
  students,
  examSets,
  selectedSetId,
  onSelectSet,
  activeExamSet,
  activeExamTests,
  selectedTestId,
  onSelectTest,
  selectedClassId,
  onSelectClass,
  selectedSubjectId,
  onSelectSubject,
  allowedClasses,
  myClassTeacherClasses = [],
  allowedSubjectsForClass,
  matchingExams,
  exams,
  activeExam,
  onSelectExamId,
  onEnsureExam,
  marks,
  onUpsertScore,
  onUpsertState,
  aoiAssessments,
  onUpsertAoiCell,
  marksLockedForTeacher,
  onSubmitToClassTeacher,
  onDownloadCsv,
  onImportCsv,
  gradingRules,
  settings,
  onToast,
  darkMode,
}) => {
  const [gradebookMode, setGradebookMode] = useState<'enter' | 'history' | 'class_overview'>('enter');
  const [overviewClassId, setOverviewClassId] = useState<string>(
    myClassTeacherClasses[0]?.id || ''
  );
  const [overviewStream, setOverviewStream] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [streamFilter, setStreamFilter] = useState<string>('ALL');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [csvMenuOpen, setCsvMenuOpen] = useState(false);
  const [invalidCellWarning, setInvalidCellWarning] = useState<Record<string, string>>({});

  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const csvMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!csvMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (csvMenuRef.current && !csvMenuRef.current.contains(e.target as Node)) {
        setCsvMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [csvMenuOpen]);

  const canViewMyClassMarks = userRole === 'teacher' && myClassTeacherClasses.length > 0;
  const effectiveMode = gradebookMode;
  const resolvedOverviewClassId = myClassTeacherClasses.some((c) => c.id === overviewClassId)
    ? overviewClassId
    : myClassTeacherClasses[0]?.id || '';
  const overviewClassObj = myClassTeacherClasses.find((c) => c.id === resolvedOverviewClassId);

  const levelRulesMap = settings.levelGradingRules || DEFAULT_LEVEL_GRADING_RULES;
  const effectiveClassId = activeExam?.classId || selectedClassId;
  const effectiveSubjectId = activeExam?.subjectId || selectedSubjectId;
  const activeClass = classes.find((c) => c.id === effectiveClassId);
  const activeSubject = subjects.find((s) => s.id === effectiveSubjectId);
  const activeRules = levelRulesMap[activeClass?.levelGroup || 'O-Level'] || gradingRules;
  const currentTerm = activeExam?.term || activeExamSet?.term || settings.currentTerm;

  const selectedTest = useMemo(
    () =>
      selectedTestId === '__ALL__'
        ? null
        : activeExamTests.find((t) => t.id === selectedTestId) || null,
    [activeExamTests, selectedTestId]
  );

  const classStudents = useMemo(
    () => students.filter((s) => s.status === 'Active' && s.classId === effectiveClassId),
    [students, effectiveClassId]
  );

  const availableStreams = useMemo(
    () => Array.from(new Set(classStudents.map((s) => s.stream).filter(Boolean))).sort(),
    [classStudents]
  );

  // Deduplicated teacher Class + Subject options for a single clean dropdown
  const teacherSubjectOptions = useMemo(() => {
    if (userRole !== 'teacher') return [];
    const seen = new Set<string>();
    const list: {
      key: string;
      classId: string;
      subjectId: string;
      label: string;
      doneCount: number;
      totalCount: number;
    }[] = [];

    assignments
      .filter((a) => a.teacherId === activeTeacherId)
      .forEach((a) => {
        const key = `${a.classId}::${a.subjectId}`;
        if (seen.has(key)) return;
        seen.add(key);
        const cls = classes.find((c) => c.id === a.classId);
        const sub = subjects.find((s) => s.id === a.subjectId);
        if (!cls || !sub) return;
        const learners = students.filter((st) => st.status === 'Active' && st.classId === cls.id);
        const ex = exams.find(
          (e) =>
            e.classId === cls.id &&
            e.subjectId === sub.id &&
            (!selectedSetId || !e.examSetId || e.examSetId === selectedSetId)
        );
        const doneCount = ex
          ? learners.filter((st) => {
              const mk = marks.find((m) => m.examId === ex.id && m.studentId === st.id);
              return computeDynamicExamFinalMark({
                examSet: activeExamSet,
                mark: mk,
                aoiAssessments,
                studentId: st.id,
                subjectId: sub.id,
                term: ex.term || currentTerm,
              }).isComplete;
            }).length
          : 0;
        list.push({
          key,
          classId: cls.id,
          subjectId: sub.id,
          label: `${cls.name} — ${sub.name} (${doneCount}/${learners.length})`,
          doneCount,
          totalCount: learners.length,
        });
      });
    return list;
  }, [
    userRole,
    assignments,
    activeTeacherId,
    classes,
    subjects,
    students,
    exams,
    selectedSetId,
    marks,
    activeExamSet,
    aoiAssessments,
    currentTerm,
  ]);

  // Authentic Ugandan NCDC AOI 1..3 columns for this class + subject + term
  const aoiSlots = useMemo(
    () =>
      resolveSubjectAoiSlots(
        aoiAssessments,
        effectiveClassId,
        effectiveSubjectId,
        currentTerm,
        activeExamSet?.id,
        3
      ),
    [aoiAssessments, effectiveClassId, effectiveSubjectId, currentTerm, activeExamSet]
  );

  // Class Teacher View-Only overview sheet
  const classTeacherOverviewSheet = useMemo(() => {
    if (!canViewMyClassMarks || !resolvedOverviewClassId) {
      return {
        subjects: [] as Subject[],
        rows: [] as ReturnType<typeof buildClassMarkSheet>['rows'],
      };
    }
    const cls = myClassTeacherClasses.find((c) => c.id === resolvedOverviewClassId);
    const rules = levelRulesMap[cls?.levelGroup || 'O-Level'] || gradingRules;
    const classStudentsActive = students.filter(
      (s) => s.status === 'Active' && s.classId === resolvedOverviewClassId
    );
    return buildClassMarkSheet({
      students: classStudentsActive,
      classes: myClassTeacherClasses,
      subjects,
      exams,
      marks,
      gradingRules: rules,
      classId: resolvedOverviewClassId,
      stream: overviewStream,
      statusFilter: 'all',
      passMark: settings.passMark,
      examSets,
      aoiAssessments,
      examSetId: selectedSetId || undefined,
    });
  }, [
    canViewMyClassMarks,
    resolvedOverviewClassId,
    myClassTeacherClasses,
    levelRulesMap,
    gradingRules,
    students,
    subjects,
    exams,
    marks,
    overviewStream,
    settings.passMark,
    examSets,
    aoiAssessments,
    selectedSetId,
  ]);

  const visibleStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return classStudents.filter((stu) => {
      if (streamFilter !== 'ALL' && stu.stream !== streamFilter) return false;
      if (
        q &&
        !stu.fullName.toLowerCase().includes(q) &&
        !stu.admissionNo.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (onlyMissing) {
        const mk = activeExam
          ? marks.find((m) => m.examId === activeExam.id && m.studentId === stu.id)
          : undefined;
        const dyn = computeDynamicExamFinalMark({
          examSet: activeExamSet,
          mark: mk,
          aoiAssessments,
          studentId: stu.id,
          subjectId: effectiveSubjectId,
          term: currentTerm,
        });
        if (selectedTest) {
          const item = dyn.breakdown.find((b) => b.test.id === selectedTest.id);
          return !item?.isComplete;
        }
        return !dyn.isComplete;
      }
      return true;
    });
  }, [
    classStudents,
    streamFilter,
    searchQuery,
    onlyMissing,
    activeExam,
    marks,
    activeExamSet,
    aoiAssessments,
    effectiveSubjectId,
    currentTerm,
    selectedTest,
  ]);

  const completedStudentsCount = useMemo(() => {
    return classStudents.filter((stu) => {
      const mk = activeExam
        ? marks.find((m) => m.examId === activeExam.id && m.studentId === stu.id)
        : undefined;
      const dyn = computeDynamicExamFinalMark({
        examSet: activeExamSet,
        mark: mk,
        aoiAssessments,
        studentId: stu.id,
        subjectId: effectiveSubjectId,
        term: currentTerm,
      });
      if (selectedTest) {
        return dyn.breakdown.find((b) => b.test.id === selectedTest.id)?.isComplete ?? false;
      }
      return dyn.isComplete;
    }).length;
  }, [
    classStudents,
    activeExam,
    marks,
    activeExamSet,
    aoiAssessments,
    effectiveSubjectId,
    currentTerm,
    selectedTest,
  ]);

  const summaryStats = useMemo(() => {
    const aoiSlotAverages: Record<string, string> = {};
    aoiSlots.forEach((slot) => {
      const vals = visibleStudents
        .map((stu) =>
          aoiAssessments.find(
            (a) =>
              a.studentId === stu.id &&
              a.subjectId === effectiveSubjectId &&
              a.term === currentTerm &&
              a.topicTitle.toLowerCase() === slot.topicTitle.toLowerCase()
          )?.score
        )
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      aoiSlotAverages[slot.shortLabel] =
        vals.length > 0 ? (vals.reduce((s, n) => s + n, 0) / vals.length).toFixed(1) : '—';
    });

    const testAverages: Record<string, string> = {};
    activeExamTests.forEach((t) => {
      const vals: number[] = [];
      visibleStudents.forEach((stu) => {
        const mk = activeExam
          ? marks.find((m) => m.examId === activeExam.id && m.studentId === stu.id)
          : undefined;
        const dyn = computeDynamicExamFinalMark({
          examSet: activeExamSet,
          mark: mk,
          aoiAssessments,
          studentId: stu.id,
          subjectId: effectiveSubjectId,
          term: currentTerm,
        });
        const cell = dyn.breakdown.find((b) => b.test.id === t.id);
        if (cell?.state === 'present' && cell.rawScore !== null) {
          vals.push(cell.rawScore);
        }
      });
      testAverages[t.id] =
        vals.length > 0 ? (vals.reduce((s, n) => s + n, 0) / vals.length).toFixed(1) : '—';
    });

    const finals = visibleStudents
      .map((stu) => {
        const mk = activeExam
          ? marks.find((m) => m.examId === activeExam.id && m.studentId === stu.id)
          : undefined;
        return computeDynamicExamFinalMark({
          examSet: activeExamSet,
          mark: mk,
          aoiAssessments,
          studentId: stu.id,
          subjectId: effectiveSubjectId,
          term: currentTerm,
        }).finalScore;
      })
      .filter((v): v is number => v !== null);

    const classAvg =
      finals.length > 0 ? Math.round(finals.reduce((a, b) => a + b, 0) / finals.length) : null;
    const passCount = finals.filter((s) => s >= settings.passMark).length;
    return { aoiSlotAverages, testAverages, classAvg, passCount, gradedCount: finals.length };
  }, [
    aoiSlots,
    visibleStudents,
    aoiAssessments,
    effectiveSubjectId,
    currentTerm,
    activeExamTests,
    activeExam,
    marks,
    activeExamSet,
    settings.passMark,
  ]);

  const clearWarning = (key: string) => {
    setInvalidCellWarning((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleNumericTestChange = (
    studentId: string,
    test: ExamTestComponent,
    rawInput: string
  ) => {
    if (marksLockedForTeacher) return;
    const cellKey = `${studentId}::${test.id}`;
    const examId = activeExam?.id || onEnsureExam()?.id;
    if (!examId) return;

    if (rawInput.trim() === '') {
      clearWarning(cellKey);
      onUpsertScore(studentId, test, null, examId);
      return;
    }

    const parsed = Number(rawInput);
    if (!Number.isFinite(parsed)) return;

    if (parsed > test.maxScore) {
      setInvalidCellWarning((prev) => ({ ...prev, [cellKey]: `Max ${test.maxScore}` }));
      onUpsertScore(studentId, test, test.maxScore, examId);
      return;
    }
    if (parsed < 0) {
      setInvalidCellWarning((prev) => ({ ...prev, [cellKey]: 'Min 0' }));
      onUpsertScore(studentId, test, 0, examId);
      return;
    }

    clearWarning(cellKey);
    onUpsertScore(studentId, test, parsed, examId);
  };

  const handleAoiCellChange = (studentId: string, topicTitle: string, slotKey: string, rawInput: string) => {
    if (marksLockedForTeacher) return;
    if (!activeExam) onEnsureExam();
    const cellKey = `${studentId}::${slotKey}`;
    const parsed = parseAoiCellScore(rawInput);
    if (!parsed.valid) return;
    if (parsed.warning) {
      setInvalidCellWarning((prev) => ({ ...prev, [cellKey]: parsed.warning! }));
    } else {
      clearWarning(cellKey);
    }
    onUpsertAoiCell(studentId, topicTitle, parsed.value);
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIndex: number,
    colKey: string
  ) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const nextStu = visibleStudents[rowIndex + 1];
      if (nextStu) {
        const el = inputRefs.current[`${nextStu.id}::${colKey}`];
        el?.focus();
        el?.select();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevStu = visibleStudents[rowIndex - 1];
      if (prevStu) {
        const el = inputRefs.current[`${prevStu.id}::${colKey}`];
        el?.focus();
        el?.select();
      }
    }
  };

  const handleStateChange = (
    studentId: string,
    testScope: string | 'ALL',
    nextState: StudentMark['state']
  ) => {
    if (marksLockedForTeacher) return;
    const examId = activeExam?.id || onEnsureExam()?.id;
    if (!examId) return;
    onUpsertState(studentId, testScope, nextState, examId);
  };

  // Determine columns displayed in the Excel-style table
  const visibleTestColumns = selectedTest ? [selectedTest] : activeExamTests;
  const hasAoiColumn = visibleTestColumns.some((t) => t.kind === 'aoi');
  const aoiComponent = visibleTestColumns.find((t) => t.kind === 'aoi');

  // Count total columns for empty state colSpan
  const totalDesktopCols =
    2 + // #, Student
    visibleTestColumns.reduce(
      (sum, t) => sum + (t.kind === 'aoi' ? aoiSlots.length + 1 : 1),
      0
    ) +
    (selectedTest?.kind === 'aoi' ? 2 : 0) + // Avg (0-3) + Level (1-3) when focused on AOI
    3; // Final %, Grade, Status

  const selectClass = `h-10 w-full px-3 rounded-xl border text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
    darkMode
      ? 'bg-slate-950 border-slate-700 text-white'
      : 'bg-slate-50 border-slate-300 text-slate-900'
  }`;

  const currentTeacherPairValue = `${selectedClassId}::${selectedSubjectId}`;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
        darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      {/* 1. Calm Header Row */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
            {effectiveMode === 'class_overview'
              ? `My Class Marks — ${overviewClassObj?.name || 'Assigned Class'}`
              : 'Marks Entry Sheet'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {effectiveMode === 'class_overview'
              ? 'Read-only view of all subjects entered for your Class Teacher class.'
              : 'Pick class, exam, and paper below, then enter marks in the table. Scores save automatically.'}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 max-w-full">
          <div
            className={`inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-xl border max-w-full ${
              darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setGradebookMode('enter')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                gradebookMode === 'enter'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
              }`}
            >
              Enter Subject Marks
            </button>
            <button
              type="button"
              onClick={() => setGradebookMode('history')}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                gradebookMode === 'history'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
              }`}
            >
              Marks Entered History
            </button>
            {canViewMyClassMarks && (
              <button
                type="button"
                onClick={() => setGradebookMode('class_overview')}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                  gradebookMode === 'class_overview'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                My Class Sheet (View Only)
              </button>
            )}
          </div>

          {userRole === 'teacher' && (
            <select
              value={activeTeacherId}
              onChange={(e) => {
                onSwitchTeacher(e.target.value);
                setOverviewStream('all');
              }}
              aria-label="Switch teacher account"
              className={`h-9 max-w-full px-3 rounded-xl border text-xs sm:text-sm font-medium ${
                darkMode
                  ? 'bg-slate-950 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-300 text-slate-700'
              }`}
            >
              {staff
                .filter((s) => s.role === 'Teacher' || s.assignedRoles.includes('teacher'))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    Teacher: {t.fullName}
                  </option>
                ))}
            </select>
          )}
        </div>
      </div>

      {effectiveMode === 'history' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">Marks Entered &amp; Submitted History</h4>
            <span className="text-xs text-slate-500">View and edit previous exam sheets you have entered</span>
          </div>
          {exams.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-500">
              No exam mark sheets recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className={`border-b ${darkMode ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                    <th className="py-3 px-3 font-semibold">Exam Name</th>
                    <th className="py-3 px-3 font-semibold">Class</th>
                    <th className="py-3 px-3 font-semibold">Subject</th>
                    <th className="py-3 px-3 font-semibold">Term</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {exams.map((ex) => {
                    const cls = classes.find((c) => c.id === ex.classId);
                    const sub = subjects.find((s) => s.id === ex.subjectId);
                    return (
                      <tr key={ex.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">{ex.name}</td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{cls?.name || ex.classId}</td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{sub?.name || ex.subjectId}</td>
                        <td className="py-3 px-3 text-slate-500">{ex.term || currentTerm}</td>
                        <td className="py-3 px-3">
                          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600">
                            {formatStatusLabel(ex.status)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectClass(ex.classId);
                              onSelectSubject(ex.subjectId);
                              if (ex.examSetId) onSelectSet(ex.examSetId);
                              onSelectExamId(ex.id);
                              setGradebookMode('enter');
                              onToast(`Opened ${ex.name} for editing`);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            Edit / Open Sheet
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : effectiveMode === 'class_overview' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="ct-class-select" className="text-xs font-semibold text-slate-500">
                Class:
              </label>
              <select
                id="ct-class-select"
                value={resolvedOverviewClassId}
                onChange={(e) => {
                  setOverviewClassId(e.target.value);
                  setOverviewStream('all');
                }}
                className={`h-9 px-3 rounded-xl border text-xs sm:text-sm font-semibold ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                {myClassTeacherClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.streams.join(', ')})
                  </option>
                ))}
              </select>

              <label htmlFor="ct-exam-select" className="text-xs font-semibold text-slate-500 ml-1">
                Exam:
              </label>
              <select
                id="ct-exam-select"
                value={selectedSetId}
                onChange={(e) => onSelectSet(e.target.value)}
                className={`h-9 px-3 rounded-xl border text-xs sm:text-sm font-medium ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                {examSets.map((set) => (
                  <option key={set.id} value={set.id}>
                    {set.name}
                  </option>
                ))}
              </select>

              {overviewClassObj && overviewClassObj.streams.length > 1 && (
                <select
                  value={overviewStream}
                  onChange={(e) => setOverviewStream(e.target.value)}
                  aria-label="Filter class overview by stream"
                  className={`h-9 px-3 rounded-xl border text-xs sm:text-sm font-medium ${
                    darkMode
                      ? 'bg-slate-950 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-800'
                  }`}
                >
                  <option value="all">All Streams</option>
                  {overviewClassObj.streams.map((st) => (
                    <option key={st} value={st}>
                      Stream {st}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <span className="text-xs text-slate-500 dark:text-slate-400">
              View Only &middot; {myClassTeacherClasses.map((c) => c.name).join(', ')}
            </span>
          </div>

          {classTeacherOverviewSheet.subjects.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-500">
              No subject marks entered yet for {overviewClassObj?.name || 'this class'} in{' '}
              <strong>{activeExamSet?.name || 'the selected exam'}</strong>.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs sm:text-sm text-left tabular-nums">
                <thead>
                  <tr
                    className={`border-b ${
                      darkMode
                        ? 'bg-slate-950 border-slate-800 text-slate-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <th className="py-3 px-3 font-semibold">#</th>
                    <th className="py-3 px-3 font-semibold">Student</th>
                    <th className="py-3 px-3 font-semibold">Stream</th>
                    {classTeacherOverviewSheet.subjects.map((sub) => (
                      <th key={sub.id} className="py-3 px-3 text-center font-semibold whitespace-nowrap">
                        {sub.code}
                        <span className="block text-[10px] font-normal text-slate-400">
                          {sub.name}
                        </span>
                      </th>
                    ))}
                    <th className="py-3 px-3 text-right font-semibold">Avg %</th>
                    <th className="py-3 px-3 text-center font-semibold">Rank</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {classTeacherOverviewSheet.rows.map((row, idx) => (
                    <tr
                      key={row.studentId}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-2.5 px-3 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {row.studentName}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {row.admissionNo}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {row.stream}
                      </td>
                      {classTeacherOverviewSheet.subjects.map((sub) => {
                        const cell = row.cells[sub.id];
                        return (
                          <td key={sub.id} className="py-2.5 px-3 text-center">
                            {cell && cell.total !== null ? (
                              <div>
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {cell.total}%
                                </span>
                                <span className="block text-[10px] text-slate-500">
                                  {cell.grade}
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400">
                        {row.subjectsCount > 0 ? `${row.average}%` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold">
                        {row.subjectsCount > 0 ? `#${row.rank}` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <>
          {marksLockedForTeacher && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-sm flex items-center gap-2.5">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                <strong>Marks Entry is Locked:</strong> Ask the DOS to open marks entry before editing or submitting marks.
              </span>
            </div>
          )}

          {/* Title Banner for Marks Entry */}
          <div className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
            darkMode ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <div>
              <div className="font-bold text-sm">
                Class: {activeClass?.name || 'Class'} &bull; Subject: {activeSubject?.name || 'Subject'} ({activeSubject?.code})
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Exam: {activeExamSet?.name || 'Exam'} &bull; Stream: {streamFilter === 'ALL' ? `All Streams (${activeClass?.streams.join(', ') || 'All'})` : `Stream ${streamFilter}`}
              </div>
            </div>
            <div className="text-xs font-semibold">
              {completedStudentsCount}/{classStudents.length} Students Entered
            </div>
          </div>

          {/* 2. ONE Clean Selection & Action Bar (3 simple dropdowns + 1 primary action) */}
          <div className="flex flex-col lg:flex-row lg:items-end gap-3">
            <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-12 gap-3 items-end">
              {userRole === 'teacher' && teacherSubjectOptions.length > 0 ? (
                <div className="lg:col-span-5">
                  <label
                    htmlFor="gb-teacher-class-subject"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                  >
                    1. Class &amp; Subject
                  </label>
                  <select
                    id="gb-teacher-class-subject"
                    value={currentTeacherPairValue}
                    onChange={(e) => {
                      const [cid, sid] = e.target.value.split('::');
                      if (cid) onSelectClass(cid);
                      if (sid) onSelectSubject(sid);
                      setStreamFilter('ALL');
                    }}
                    className={selectClass}
                  >
                    {teacherSubjectOptions.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div className="lg:col-span-3">
                    <label
                      htmlFor="gb-class-select"
                      className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                    >
                      1. Class
                    </label>
                    <select
                      id="gb-class-select"
                      value={selectedClassId}
                      onChange={(e) => {
                        onSelectClass(e.target.value);
                        setStreamFilter('ALL');
                      }}
                      className={selectClass}
                    >
                      {allowedClasses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="lg:col-span-2">
                    <label
                      htmlFor="gb-subject-select"
                      className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                    >
                      Subject
                    </label>
                    <select
                      id="gb-subject-select"
                      value={selectedSubjectId}
                      onChange={(e) => onSelectSubject(e.target.value)}
                      className={selectClass}
                    >
                      {allowedSubjectsForClass.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="lg:col-span-4">
                <label
                  htmlFor="gb-exam-select"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  2. Exam
                </label>
                <select
                  id="gb-exam-select"
                  value={selectedSetId}
                  onChange={(e) => onSelectSet(e.target.value)}
                  className={selectClass}
                >
                  {examSets.map((set) => (
                    <option key={set.id} value={set.id}>
                      {set.name} {set.isReportCardExam ? '(Report Card)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="gb-paper-select"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
                >
                  3. Paper / Columns
                </label>
                <select
                  id="gb-paper-select"
                  value={selectedTestId}
                  onChange={(e) => onSelectTest(e.target.value)}
                  className={selectClass}
                >
                  <option value="__ALL__">All Papers (Full Sheet)</option>
                  {activeExamTests.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.kind === 'aoi'
                        ? `${t.name} (0–3, ${t.weightPct}%)`
                        : `${t.name} (/${t.maxScore})`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 shrink-0">
              <div className="relative" ref={csvMenuRef}>
                <button
                  type="button"
                  onClick={() => setCsvMenuOpen((o) => !o)}
                  aria-expanded={csvMenuOpen}
                  className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
                >
                  Excel / CSV
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {csvMenuOpen && (
                  <div
                    className={`absolute right-0 mt-1.5 w-52 rounded-xl border shadow-lg py-1 z-30 ${
                      darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCsvMenuOpen(false);
                        onDownloadCsv();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-500" />
                      Download CSV Sheet
                    </button>
                    <label
                      className={`w-full px-3.5 py-2 text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 ${
                        marksLockedForTeacher ? 'opacity-50 pointer-events-none' : 'cursor-pointer'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5 text-slate-500" />
                      Upload Filled CSV
                      <input
                        type="file"
                        accept=".csv"
                        className="hidden"
                        onChange={(e) => {
                          setCsvMenuOpen(false);
                          onImportCsv(e);
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={marksLockedForTeacher || classStudents.length === 0}
                onClick={() => {
                  if (!activeExam) onEnsureExam();
                  onSubmitToClassTeacher();
                  setGradebookMode('history');
                }}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                {isDOS ? 'Submit Sheet' : 'Send to Class Teacher'}
              </button>
            </div>
          </div>

          {/* 3. Quiet Search, Filter & Status Line */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search learner..."
                  aria-label="Search student or admission number"
                  className={`h-9 pl-8 pr-3 rounded-xl border text-xs w-48 sm:w-56 ${
                    darkMode
                      ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              {availableStreams.length > 1 && (
                <select
                  value={streamFilter}
                  onChange={(e) => setStreamFilter(e.target.value)}
                  aria-label="Filter by stream"
                  className={`h-9 px-2.5 rounded-xl border text-xs font-medium ${
                    darkMode
                      ? 'bg-slate-950 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-800'
                  }`}
                >
                  <option value="ALL">All Streams</option>
                  {availableStreams.map((st) => (
                    <option key={st} value={st}>
                      Stream {st}
                    </option>
                  ))}
                </select>
              )}

              <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyMissing}
                  onChange={(e) => setOnlyMissing(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Only missing marks</span>
              </label>

              {matchingExams.length > 1 && activeExam && (
                <select
                  value={activeExam.id}
                  onChange={(e) => onSelectExamId(e.target.value)}
                  aria-label="Choose mark sheet"
                  className={`h-9 px-2.5 rounded-xl border text-xs font-medium ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                  }`}
                >
                  {matchingExams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-2">
              {hasAoiColumn && (
                <>
                  <span>AOI scores: enter 0 to 3 (e.g. 2 or 2.5)</span>
                  <span aria-hidden="true">&middot;</span>
                </>
              )}
              <span>
                <strong className="tabular-nums text-slate-900 dark:text-white">
                  {completedStudentsCount}/{classStudents.length}
                </strong>{' '}
                entered
              </span>
              <span aria-hidden="true">&middot;</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                {formatStatusLabel(activeExam?.status)}
              </span>
              {activeExam?.returnReason && (
                <span className="text-rose-600 dark:text-rose-400 font-semibold">
                  ({activeExam.returnReason})
                </span>
              )}
            </div>
          </div>

          {/* 4. Empty Roster Fallback */}
          {classStudents.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-500">
              No active students found in {activeClass?.name || 'this class'}.
            </div>
          ) : (
            <>
              {/* DESKTOP EXCEL-STYLE SPREADSHEET */}
              <div
                className={`hidden md:block rounded-xl border overflow-hidden ${
                  darkMode ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr
                        className={`border-b ${
                          darkMode
                            ? 'bg-slate-950 border-slate-800 text-slate-300'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <th className="py-2.5 px-2.5 text-center font-semibold w-10">#</th>
                        <th
                          className={`sticky left-0 z-20 py-2.5 px-3 font-semibold min-w-[185px] border-r ${
                            darkMode
                              ? 'bg-slate-950 border-slate-800'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          Student ({activeClass?.name} &middot; {activeSubject?.code})
                        </th>

                        {visibleTestColumns.map((t) => {
                          if (t.kind === 'aoi') {
                            return (
                              <React.Fragment key={t.id}>
                                {aoiSlots.map((slot) => (
                                  <th
                                    key={slot.shortLabel}
                                    title={slot.topicTitle}
                                    className="py-2.5 px-2 text-center font-semibold whitespace-nowrap border-r border-slate-200/70 dark:border-slate-800/70"
                                  >
                                    {slot.shortLabel}
                                    <span className="block text-[10px] font-normal text-slate-400">
                                      0–3
                                    </span>
                                  </th>
                                ))}
                                <th className="py-2.5 px-2.5 text-right font-semibold whitespace-nowrap border-r border-slate-200/70 dark:border-slate-800/70">
                                  AOI /{t.weightPct}
                                  <span className="block text-[10px] font-normal text-slate-400">
                                    Auto {t.weightPct}%
                                  </span>
                                </th>
                                {selectedTest?.kind === 'aoi' && (
                                  <>
                                    <th className="py-2.5 px-2.5 text-right font-semibold whitespace-nowrap border-r border-slate-200/70 dark:border-slate-800/70">
                                      Avg /3
                                    </th>
                                    <th className="py-2.5 px-2.5 text-center font-semibold whitespace-nowrap border-r border-slate-200/70 dark:border-slate-800/70">
                                      Level
                                    </th>
                                  </>
                                )}
                              </React.Fragment>
                            );
                          }
                          return (
                            <th
                              key={t.id}
                              className="py-2.5 px-2.5 text-center font-semibold whitespace-nowrap border-r border-slate-200/70 dark:border-slate-800/70"
                            >
                              {t.name}
                              <span className="block text-[10px] font-normal text-slate-400">
                                Out of {t.maxScore} ({t.weightPct}%)
                              </span>
                            </th>
                          );
                        })}

                        <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">
                          Final %
                        </th>
                        <th className="py-2.5 px-2.5 text-center font-semibold whitespace-nowrap">
                          Grade
                        </th>
                        <th className="py-2.5 px-2.5 text-center font-semibold whitespace-nowrap">
                          Status
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 tabular-nums">
                      {visibleStudents.map((stu, rowIndex) => {
                        const mk = activeExam
                          ? marks.find((m) => m.examId === activeExam.id && m.studentId === stu.id)
                          : undefined;
                        const rowState = selectedTest
                          ? mk?.testStates?.[selectedTest.id] ?? mk?.state ?? 'present'
                          : mk?.state ?? 'present';

                        const { finalScore: finalTot, breakdown } = computeDynamicExamFinalMark({
                          examSet: activeExamSet,
                          mark: mk,
                          aoiAssessments,
                          studentId: stu.id,
                          subjectId: effectiveSubjectId,
                          term: currentTerm,
                        });
                        const gr = calculateGradeByLevel(
                          finalTot,
                          activeClass?.levelGroup,
                          levelRulesMap,
                          activeRules
                        );

                        const subAois = aoiAssessments.filter(
                          (a) =>
                            a.studentId === stu.id &&
                            a.subjectId === effectiveSubjectId &&
                            a.term === currentTerm
                        );
                        const caSummary = computeNcdcCaScore(subAois.map((a) => a.score));

                        return (
                          <tr
                            key={stu.id}
                            className="group hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-2 px-2.5 text-center text-xs font-mono text-slate-400">
                              {rowIndex + 1}
                            </td>
                            <td
                              className={`sticky left-0 z-10 py-2 px-3 border-r ${
                                darkMode
                                  ? 'bg-slate-900 group-hover:bg-slate-800/90 border-slate-800'
                                  : 'bg-white group-hover:bg-slate-50 border-slate-200'
                              }`}
                            >
                              <div className="font-semibold text-slate-900 dark:text-white truncate">
                                {stu.fullName}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400">
                                {stu.admissionNo} &middot; {stu.stream}
                              </div>
                            </td>

                            {visibleTestColumns.map((t) => {
                              const cell = breakdown.find((b) => b.test.id === t.id);

                              if (t.kind === 'aoi') {
                                return (
                                  <React.Fragment key={t.id}>
                                    {aoiSlots.map((slot) => {
                                      const existingAoi = subAois.find(
                                        (a) =>
                                          a.topicTitle.toLowerCase() ===
                                          slot.topicTitle.toLowerCase()
                                      );
                                      const colKey = `aoi-${slot.slotIndex}`;
                                      const warnKey = `${stu.id}::${colKey}`;
                                      const warnMsg = invalidCellWarning[warnKey];
                                      return (
                                        <td
                                          key={slot.shortLabel}
                                          className="py-2 px-1.5 text-center border-r border-slate-200/70 dark:border-slate-800/70"
                                        >
                                          <div className="inline-flex flex-col items-center">
                                            <input
                                              ref={(el) => {
                                                inputRefs.current[warnKey] = el;
                                              }}
                                              type="number"
                                              inputMode="decimal"
                                              step="0.1"
                                              min={0}
                                              max={3}
                                              disabled={marksLockedForTeacher || rowState !== 'present'}
                                              value={existingAoi ? existingAoi.score : ''}
                                              placeholder="0–3"
                                              aria-label={`${slot.shortLabel} (${slot.topicTitle}) out of 3 for ${stu.fullName}`}
                                              onFocus={(e) => e.target.select()}
                                              onKeyDown={(e) => handleCellKeyDown(e, rowIndex, colKey)}
                                              onChange={(e) =>
                                                handleAoiCellChange(
                                                  stu.id,
                                                  slot.topicTitle,
                                                  colKey,
                                                  e.target.value
                                                )
                                              }
                                              className={`w-16 h-9 px-1.5 rounded-lg border text-center text-sm font-bold tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-45 ${
                                                warnMsg
                                                  ? 'border-amber-500 ring-1 ring-amber-500'
                                                  : darkMode
                                                  ? 'bg-slate-950 border-slate-700 text-white'
                                                  : 'bg-white border-slate-300 text-slate-900'
                                              }`}
                                            />
                                            {warnMsg && (
                                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-600 mt-0.5">
                                                <AlertCircle className="w-2.5 h-2.5" />
                                                {warnMsg}
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                      );
                                    })}
                                    <td className="py-2 px-2.5 text-right font-bold text-sky-700 dark:text-sky-300 whitespace-nowrap border-r border-slate-200/70 dark:border-slate-800/70">
                                      {cell && cell.weightedScore !== null
                                        ? cell.weightedScore
                                        : '—'}
                                    </td>
                                    {selectedTest?.kind === 'aoi' && (
                                      <>
                                        <td className="py-2 px-2.5 text-right font-semibold text-slate-700 dark:text-slate-200 border-r border-slate-200/70 dark:border-slate-800/70">
                                          {subAois.length > 0 ? caSummary.meanScore : '—'}
                                        </td>
                                        <td className="py-2 px-2.5 text-center text-xs font-medium text-slate-600 dark:text-slate-300 border-r border-slate-200/70 dark:border-slate-800/70">
                                          {subAois.length > 0 ? caSummary.descriptor : '—'}
                                        </td>
                                      </>
                                    )}
                                  </React.Fragment>
                                );
                              }

                              const warnKey = `${stu.id}::${t.id}`;
                              const warnMsg = invalidCellWarning[warnKey];
                              return (
                                <td
                                  key={t.id}
                                  className="py-2 px-2 text-center border-r border-slate-200/70 dark:border-slate-800/70"
                                >
                                  <div className="inline-flex flex-col items-center">
                                    <input
                                      ref={(el) => {
                                        inputRefs.current[warnKey] = el;
                                      }}
                                      type="number"
                                      inputMode="decimal"
                                      min={0}
                                      max={t.maxScore}
                                      disabled={marksLockedForTeacher || rowState !== 'present'}
                                      value={cell?.rawScore ?? ''}
                                      placeholder={`0–${t.maxScore}`}
                                      aria-label={`${t.name} mark out of ${t.maxScore} for ${stu.fullName}`}
                                      onFocus={(e) => e.target.select()}
                                      onKeyDown={(e) => handleCellKeyDown(e, rowIndex, t.id)}
                                      onChange={(e) =>
                                        handleNumericTestChange(stu.id, t, e.target.value)
                                      }
                                      className={`w-20 h-9 px-2 rounded-lg border text-center text-sm font-bold tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-45 ${
                                        warnMsg
                                          ? 'border-amber-500 ring-1 ring-amber-500'
                                          : darkMode
                                          ? 'bg-slate-950 border-slate-700 text-white'
                                          : 'bg-white border-slate-300 text-slate-900'
                                      }`}
                                    />
                                    {warnMsg && (
                                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-600 mt-0.5">
                                        <AlertCircle className="w-2.5 h-2.5" />
                                        {warnMsg}
                                      </span>
                                    )}
                                  </div>
                                </td>
                              );
                            })}

                            <td className="py-2 px-3 text-right font-bold text-base text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                              {rowState === 'absent'
                                ? 'AB'
                                : rowState === 'exempt'
                                ? 'EX'
                                : finalTot !== null
                                ? `${finalTot}%`
                                : '—'}
                            </td>
                            <td
                              className="py-2 px-2.5 text-center font-semibold text-xs text-slate-700 dark:text-slate-200 max-w-[125px] truncate whitespace-nowrap"
                              title={rowState === 'present' ? gr.label : undefined}
                            >
                              {rowState === 'present' ? gr.label : '—'}
                            </td>
                            <td className="py-2 px-2 text-center">
                              <select
                                value={rowState}
                                disabled={marksLockedForTeacher}
                                aria-label={`Attendance status for ${stu.fullName}`}
                                onChange={(e) =>
                                  handleStateChange(
                                    stu.id,
                                    selectedTest ? selectedTest.id : 'ALL',
                                    e.target.value as StudentMark['state']
                                  )
                                }
                                className={`h-8 px-1.5 rounded-lg border-0 bg-transparent text-xs font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 ${
                                  rowState === 'absent'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : rowState === 'exempt'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                <option value="present">Present</option>
                                <option value="absent">Absent</option>
                                <option value="exempt">Excused</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}

                      {visibleStudents.length === 0 && (
                        <tr>
                          <td colSpan={totalDesktopCols} className="py-8 text-center text-slate-500 text-sm">
                            No students match your search or filter.
                          </td>
                        </tr>
                      )}
                    </tbody>

                    {visibleStudents.length > 0 && (
                      <tfoot>
                        <tr
                          className={`border-t text-xs font-semibold tabular-nums ${
                            darkMode
                              ? 'bg-slate-950 border-slate-800 text-slate-300'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <td className="py-2.5 px-2.5" />
                          <td
                            className={`sticky left-0 z-10 py-2.5 px-3 border-r ${
                              darkMode
                                ? 'bg-slate-950 border-slate-800'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            Class Average ({visibleStudents.length})
                          </td>
                          {visibleTestColumns.map((t) => {
                            if (t.kind === 'aoi') {
                              return (
                                <React.Fragment key={t.id}>
                                  {aoiSlots.map((slot) => (
                                    <td
                                      key={slot.shortLabel}
                                      className="py-2.5 px-2 text-center text-slate-500 border-r border-slate-200/70 dark:border-slate-800/70"
                                    >
                                      {summaryStats.aoiSlotAverages[slot.shortLabel] || '—'}
                                    </td>
                                  ))}
                                  <td className="py-2.5 px-2.5 text-right text-sky-700 dark:text-sky-300 border-r border-slate-200/70 dark:border-slate-800/70">
                                    Avg
                                  </td>
                                  {selectedTest?.kind === 'aoi' && (
                                    <>
                                      <td className="py-2.5 px-2.5 text-right border-r border-slate-200/70 dark:border-slate-800/70">
                                        {summaryStats.testAverages[t.id] || '—'}
                                      </td>
                                      <td className="py-2.5 px-2.5 border-r border-slate-200/70 dark:border-slate-800/70" />
                                    </>
                                  )}
                                </React.Fragment>
                              );
                            }
                            return (
                              <td
                                key={t.id}
                                className="py-2.5 px-2 text-center border-r border-slate-200/70 dark:border-slate-800/70"
                              >
                                Avg: {summaryStats.testAverages[t.id] || '—'} / {t.maxScore}
                              </td>
                            );
                          })}
                          <td className="py-2.5 px-3 text-right text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            {summaryStats.classAvg !== null ? `${summaryStats.classAvg}%` : '—'}
                          </td>
                          <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                            {summaryStats.gradedCount > 0
                              ? `${summaryStats.passCount}/${summaryStats.gradedCount} pass`
                              : '—'}
                          </td>
                          <td className="py-2.5 px-2" />
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>

              {/* MOBILE CLEAN INPUT CARDS (< md) */}
              <div className="md:hidden space-y-3">
                {visibleStudents.map((stu, idx) => {
                  const mk = activeExam
                    ? marks.find((m) => m.examId === activeExam.id && m.studentId === stu.id)
                    : undefined;
                  const rowState = selectedTest
                    ? mk?.testStates?.[selectedTest.id] ?? mk?.state ?? 'present'
                    : mk?.state ?? 'present';

                  const { finalScore: finalTot, breakdown } = computeDynamicExamFinalMark({
                    examSet: activeExamSet,
                    mark: mk,
                    aoiAssessments,
                    studentId: stu.id,
                    subjectId: effectiveSubjectId,
                    term: currentTerm,
                  });
                  const gr = calculateGradeByLevel(
                    finalTot,
                    activeClass?.levelGroup,
                    levelRulesMap,
                    activeRules
                  );
                  const subAois = aoiAssessments.filter(
                    (a) =>
                      a.studentId === stu.id &&
                      a.subjectId === effectiveSubjectId &&
                      a.term === currentTerm
                  );

                  return (
                    <div
                      key={stu.id}
                      className={`rounded-xl border p-3.5 space-y-3 ${
                        darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm text-slate-900 dark:text-white">
                            {idx + 1}. {stu.fullName}
                          </div>
                          <div className="text-xs font-mono text-slate-400">
                            {stu.admissionNo} &middot; {stu.stream}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={rowState}
                            disabled={marksLockedForTeacher}
                            aria-label={`Attendance status for ${stu.fullName}`}
                            onChange={(e) =>
                              handleStateChange(
                                stu.id,
                                selectedTest ? selectedTest.id : 'ALL',
                                e.target.value as StudentMark['state']
                              )
                            }
                            className={`h-8 px-2 rounded-lg border text-xs font-semibold ${
                              darkMode
                                ? 'bg-slate-900 border-slate-700 text-slate-200'
                                : 'bg-white border-slate-300 text-slate-700'
                            }`}
                          >
                            <option value="present">Present</option>
                            <option value="absent">Absent</option>
                            <option value="exempt">Excused</option>
                          </select>
                          <div className="text-right tabular-nums">
                            <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                              {rowState === 'absent'
                                ? 'AB'
                                : rowState === 'exempt'
                                ? 'EX'
                                : finalTot !== null
                                ? `${finalTot}%`
                                : '—'}
                            </div>
                            <div className="text-[11px] font-semibold text-slate-500">
                              {rowState === 'present' ? gr.label : '—'}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        {visibleTestColumns.map((t) => {
                          const cell = breakdown.find((b) => b.test.id === t.id);
                          if (t.kind === 'aoi') {
                            return (
                              <div key={t.id} className="space-y-1.5 pt-1">
                                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                                  <span>{t.name} (0–3 each)</span>
                                  <span className="text-sky-600 dark:text-sky-400 tabular-nums">
                                    {cell?.weightedScore ?? '—'} / {t.weightPct}
                                  </span>
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                  {aoiSlots.map((slot) => {
                                    const existingAoi = subAois.find(
                                      (a) =>
                                        a.topicTitle.toLowerCase() ===
                                        slot.topicTitle.toLowerCase()
                                    );
                                    const colKey = `aoi-${slot.slotIndex}`;
                                    return (
                                      <div key={slot.shortLabel}>
                                        <label className="block text-[11px] text-slate-500 mb-1">
                                          {slot.shortLabel}
                                        </label>
                                        <input
                                          type="number"
                                          inputMode="decimal"
                                          step="0.1"
                                          min={0}
                                          max={3}
                                          disabled={marksLockedForTeacher || rowState !== 'present'}
                                          value={existingAoi ? existingAoi.score : ''}
                                          placeholder="0–3"
                                          aria-label={`${slot.shortLabel} out of 3 for ${stu.fullName}`}
                                          onFocus={(e) => e.target.select()}
                                          onChange={(e) =>
                                            handleAoiCellChange(
                                              stu.id,
                                              slot.topicTitle,
                                              colKey,
                                              e.target.value
                                            )
                                          }
                                          className={`w-full h-11 px-2 rounded-xl border text-center text-sm font-bold tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                                            darkMode
                                              ? 'bg-slate-900 border-slate-700 text-white'
                                              : 'bg-white border-slate-300 text-slate-900'
                                          }`}
                                        />
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div key={t.id} className="flex items-center justify-between gap-2">
                              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t.name} (out of {t.maxScore})
                              </label>
                              <input
                                type="number"
                                inputMode="decimal"
                                min={0}
                                max={t.maxScore}
                                disabled={marksLockedForTeacher || rowState !== 'present'}
                                value={cell?.rawScore ?? ''}
                                placeholder={`0–${t.maxScore}`}
                                aria-label={`${t.name} mark out of ${t.maxScore} for ${stu.fullName}`}
                                onFocus={(e) => e.target.select()}
                                onChange={(e) =>
                                  handleNumericTestChange(stu.id, t, e.target.value)
                                }
                                className={`w-24 h-11 px-3 rounded-xl border text-center text-sm font-bold tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                                  darkMode
                                    ? 'bg-slate-900 border-slate-700 text-white'
                                    : 'bg-white border-slate-300 text-slate-900'
                                }`}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};
