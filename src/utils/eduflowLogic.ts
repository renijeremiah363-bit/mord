import {
  ALevelCombination,
  AoiAssessment,
  ExamSet,
  ExamTestComponent,
  FeeStructure,
  GradingPresetKey,
  GradingRule,
  ReconciliationItem,
  SchoolClass,
  SchoolLevelGroup,
  SchoolMode,
  Staff,
  Student,
  StudentMark,
  StudentPromotionItem,
  Subject,
  SubjectAssignment,
  TermPlanDraft,
  TimetableEntry,
  UserRole,
} from '../types';

export const TT_DAYS: TimetableEntry['day'][] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
];

export const TT_PERIODS: { period: number; timeSlot: string }[] = [
  { period: 1, timeSlot: '08:00 - 08:40' },
  { period: 2, timeSlot: '08:40 - 09:20' },
  { period: 3, timeSlot: '09:40 - 10:20' },
  { period: 4, timeSlot: '10:20 - 11:00' },
  { period: 5, timeSlot: '11:20 - 12:00' },
  { period: 6, timeSlot: '12:00 - 12:40' },
  { period: 7, timeSlot: '14:00 - 14:40' },
  { period: 8, timeSlot: '14:40 - 15:20' },
];

export const GRADING_PRESETS: Record<GradingPresetKey, { name: string; rules: GradingRule[] }> = {
  'primary-ple': {
    name: 'Primary PLE (D1 – F9)',
    rules: [
      { id: 'ple-d1', label: 'D1', minimum: 85, remark: 'Distinction 1' },
      { id: 'ple-d2', label: 'D2', minimum: 75, remark: 'Distinction 2' },
      { id: 'ple-c3', label: 'C3', minimum: 65, remark: 'Credit 3' },
      { id: 'ple-c4', label: 'C4', minimum: 55, remark: 'Credit 4' },
      { id: 'ple-c5', label: 'C5', minimum: 50, remark: 'Credit 5' },
      { id: 'ple-c6', label: 'C6', minimum: 45, remark: 'Credit 6' },
      { id: 'ple-p7', label: 'P7', minimum: 35, remark: 'Pass 7' },
      { id: 'ple-p8', label: 'P8', minimum: 25, remark: 'Pass 8' },
      { id: 'ple-f9', label: 'F9', minimum: 0, remark: 'Fail' },
    ],
  },
  'lower-secondary': {
    name: 'Lower Secondary (NCDC Competency)',
    rules: [
      { id: 'ncdc-a', label: 'A (Exceptional)', minimum: 85, remark: 'Outstanding achievement' },
      { id: 'ncdc-b', label: 'B (Outstanding)', minimum: 70, remark: 'Above expected standard' },
      { id: 'ncdc-c', label: 'C (Satisfactory)', minimum: 55, remark: 'Meets expected standard' },
      { id: 'ncdc-d', label: 'D (Basic)', minimum: 40, remark: 'Basic competency' },
      { id: 'ncdc-e', label: 'E (Elementary)', minimum: 0, remark: 'Needs extra support' },
    ],
  },
  'upper-secondary': {
    name: 'Upper Secondary UACE (A – F)',
    rules: [
      { id: 'uace-a', label: 'A', minimum: 80, remark: 'Principal Pass A' },
      { id: 'uace-b', label: 'B', minimum: 70, remark: 'Principal Pass B' },
      { id: 'uace-c', label: 'C', minimum: 60, remark: 'Principal Pass C' },
      { id: 'uace-d', label: 'D', minimum: 50, remark: 'Principal Pass D' },
      { id: 'uace-e', label: 'E', minimum: 40, remark: 'Principal Pass E' },
      { id: 'uace-o', label: 'O', minimum: 30, remark: 'Subsidiary Pass' },
      { id: 'uace-f', label: 'F', minimum: 0, remark: 'Fail' },
    ],
  },
  custom: {
    name: 'Simple A – F Scale',
    rules: [
      { id: 'cust-a', label: 'A', minimum: 80, remark: 'Excellent' },
      { id: 'cust-b', label: 'B', minimum: 70, remark: 'Very Good' },
      { id: 'cust-c', label: 'C', minimum: 60, remark: 'Good' },
      { id: 'cust-d', label: 'D', minimum: 50, remark: 'Fair Pass' },
      { id: 'cust-f', label: 'F', minimum: 0, remark: 'Below Pass' },
    ],
  },
};

export function formatUGX(amount: number): string {
  const num = Math.round(Number(amount) || 0);
  return `UGX ${new Intl.NumberFormat('en-UG').format(num)}`;
}

export function formatDateDMY(isoOrDate: string | undefined): string {
  if (!isoOrDate) return '—';
  const clean = isoOrDate.split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoOrDate;
}

export const DEFAULT_EXAM_TESTS: ExamTestComponent[] = [
  { id: 't-classwork', name: 'Classwork', kind: 'score', maxScore: 30, weightPct: 30, legacyField: 'classwork' },
  { id: 't-midterm', name: 'Mid-Term', kind: 'score', maxScore: 20, weightPct: 20, legacyField: 'midTerm' },
  { id: 't-endterm', name: 'End of Term', kind: 'score', maxScore: 50, weightPct: 50, legacyField: 'endTerm' },
];

export function resolveExamTests(examSet?: Pick<ExamSet, 'tests'> | null): ExamTestComponent[] {
  if (examSet?.tests && examSet.tests.length > 0) {
    return examSet.tests;
  }
  return DEFAULT_EXAM_TESTS;
}

export function getActiveReportCardExamSet(
  examSets: ExamSet[],
  term?: string
): ExamSet | undefined {
  if (!examSets.length) return undefined;
  return (
    examSets.find((s) => s.isReportCardExam && (!term || s.term === term)) ||
    examSets.find((s) => s.isReportCardExam) ||
    examSets.find((s) => !term || s.term === term) ||
    examSets[0]
  );
}

export interface ComputedTestBreakdown {
  test: ExamTestComponent;
  rawScore: number | null;
  weightedScore: number | null;
  displayValue: string;
  state: 'present' | 'absent' | 'missing' | 'exempt';
  isComplete: boolean;
  aoiCount?: number;
}

export function computeTestComponentScore(params: {
  test: ExamTestComponent;
  mark?: Partial<StudentMark> | null;
  aoiAssessments?: AoiAssessment[];
  studentId?: string;
  subjectId?: string;
  term?: string;
  examSetId?: string;
}): ComputedTestBreakdown {
  const { test, mark, aoiAssessments = [], studentId, subjectId, term, examSetId } = params;
  const testState = mark?.testStates?.[test.id] ?? mark?.state ?? 'present';

  if (testState === 'exempt') {
    return {
      test,
      rawScore: null,
      weightedScore: null,
      displayValue: 'Excused',
      state: 'exempt',
      isComplete: true,
    };
  }
  if (testState === 'absent') {
    return {
      test,
      rawScore: 0,
      weightedScore: 0,
      displayValue: 'Absent',
      state: 'absent',
      isComplete: true,
    };
  }

  if (test.kind === 'aoi') {
    const matchingAois =
      studentId && subjectId
        ? aoiAssessments.filter(
            (a) =>
              a.studentId === studentId &&
              a.subjectId === subjectId &&
              (!term || a.term === term) &&
              (!examSetId || !a.examSetId || a.examSetId === examSetId)
          )
        : [];

    if (matchingAois.length > 0) {
      const ca = computeNcdcCaScore(matchingAois.map((a) => a.score));
      const weighted = Math.round(((ca.meanScore / 3) * test.weightPct) * 10) / 10;
      return {
        test,
        rawScore: ca.meanScore,
        weightedScore: weighted,
        displayValue: `${weighted}/${test.weightPct}`,
        state: 'present',
        isComplete: true,
        aoiCount: matchingAois.length,
      };
    }

    // Legacy numeric fallback if testScores or legacyField was explicitly stored
    const fallbackRaw =
      mark?.testScores && test.id in mark.testScores
        ? mark.testScores[test.id]
        : test.legacyField && mark
        ? mark[test.legacyField]
        : null;
    if (fallbackRaw !== null && fallbackRaw !== undefined && Number.isFinite(Number(fallbackRaw))) {
      const denom = test.maxScore > 0 ? test.maxScore : 100;
      const cleanRaw = Math.max(0, Math.min(denom, Number(fallbackRaw)));
      const weighted = Math.round(((cleanRaw / denom) * test.weightPct) * 10) / 10;
      return {
        test,
        rawScore: cleanRaw,
        weightedScore: weighted,
        displayValue: `${weighted}/${test.weightPct}`,
        state: 'present',
        isComplete: true,
      };
    }

    return {
      test,
      rawScore: null,
      weightedScore: null,
      displayValue: '—',
      state: 'present',
      isComplete: false,
      aoiCount: 0,
    };
  }

  // Standard numeric score test
  const raw =
    mark?.testScores && test.id in mark.testScores
      ? mark.testScores[test.id]
      : test.legacyField && mark
      ? mark[test.legacyField]
      : null;

  if (raw === null || raw === undefined || !Number.isFinite(Number(raw))) {
    return {
      test,
      rawScore: null,
      weightedScore: null,
      displayValue: '—',
      state: 'present',
      isComplete: false,
    };
  }

  const maxScore = Math.max(1, Number(test.maxScore) || 100);
  const cleanRaw = Math.max(0, Math.min(maxScore, Number(raw)));
  const weighted = Math.round(((cleanRaw / maxScore) * test.weightPct) * 10) / 10;
  return {
    test,
    rawScore: cleanRaw,
    weightedScore: weighted,
    displayValue: String(cleanRaw),
    state: 'present',
    isComplete: true,
  };
}

export function computeDynamicExamFinalMark(params: {
  examSet?: Pick<ExamSet, 'id' | 'tests'> | null;
  mark?: Partial<StudentMark> | null;
  aoiAssessments?: AoiAssessment[];
  studentId?: string;
  subjectId?: string;
  term?: string;
}): {
  finalScore: number | null;
  breakdown: ComputedTestBreakdown[];
  isComplete: boolean;
} {
  const { examSet, mark, aoiAssessments = [], studentId, subjectId, term } = params;
  const tests = resolveExamTests(examSet);

  const breakdown = tests.map((test) =>
    computeTestComponentScore({
      test,
      mark,
      aoiAssessments,
      studentId: studentId || mark?.studentId,
      subjectId,
      term,
      examSetId: examSet?.id,
    })
  );

  // If overall exam row is marked absent/exempt and no per-test present overrides exist
  if (
    mark?.state &&
    mark.state !== 'present' &&
    !tests.some((t) => mark.testStates?.[t.id] === 'present')
  ) {
    return { finalScore: null, breakdown, isComplete: true };
  }

  const activeTests = breakdown.filter((b) => b.state !== 'exempt');
  if (activeTests.length === 0) {
    return { finalScore: null, breakdown, isComplete: true };
  }

  const isComplete = activeTests.every((b) => b.isComplete);
  if (!isComplete) {
    return { finalScore: null, breakdown, isComplete: false };
  }

  const totalWeight = activeTests.reduce((s, b) => s + Math.max(0, Number(b.test.weightPct) || 0), 0);
  const sumWeighted = activeTests.reduce((s, b) => s + (b.weightedScore ?? 0), 0);
  const finalScore = totalWeight > 0 ? Math.min(100, Math.max(0, Math.round((sumWeighted / totalWeight) * 100))) : 0;
  return { finalScore, breakdown, isComplete: true };
}

export function computeMarkTotal(
  mark: Pick<StudentMark, 'classwork' | 'midTerm' | 'endTerm' | 'state'> &
    Partial<Pick<StudentMark, 'testScores' | 'testStates' | 'studentId'>>,
  context?: {
    examSet?: Pick<ExamSet, 'id' | 'tests'> | null;
    aoiAssessments?: AoiAssessment[];
    studentId?: string;
    subjectId?: string;
    term?: string;
  }
): number | null {
  if (context?.examSet?.tests && context.examSet.tests.length > 0) {
    return computeDynamicExamFinalMark({
      examSet: context.examSet,
      mark,
      aoiAssessments: context.aoiAssessments,
      studentId: context.studentId || mark.studentId,
      subjectId: context.subjectId,
      term: context.term,
    }).finalScore;
  }
  if (mark.state !== 'present') return null;
  if (mark.classwork === null || mark.midTerm === null || mark.endTerm === null) return null;
  return Number(mark.classwork) + Number(mark.midTerm) + Number(mark.endTerm);
}

export function calculateGradeForScore(
  score: number | null,
  rules: GradingRule[]
): { label: string; remark: string } {
  if (score === null || !Number.isFinite(score)) {
    return { label: '—', remark: 'Pending' };
  }
  const sorted = [...rules].sort((a, b) => b.minimum - a.minimum);
  const matched = sorted.find((r) => score >= r.minimum) || sorted[sorted.length - 1];
  return matched ? { label: matched.label, remark: matched.remark } : { label: '—', remark: '—' };
}

export function calculatePayrollBreakdown(basicSalary: number, allowances = 300000) {
  const basic = Math.max(0, Math.round(basicSalary));
  const allow = Math.max(0, Math.round(allowances));
  const gross = basic + allow;
  const nssfDeduction = Math.round(basic * 0.05);
  // Uganda PAYE progressive monthly brackets on gross pay
  let payeeTax = 0;
  if (gross > 410000) {
    payeeTax = Math.round(25000 + (gross - 410000) * 0.2);
  } else if (gross > 335000) {
    payeeTax = Math.round(10000 + (gross - 335000) * 0.2);
  } else if (gross > 235000) {
    payeeTax = Math.round((gross - 235000) * 0.1);
  }
  const netSalary = Math.max(0, gross - nssfDeduction - payeeTax);
  return { basicSalary: basic, allowances: allow, nssfDeduction, payeeTax, netSalary };
}

export function detectTimetableClashes(
  existing: TimetableEntry[],
  candidate: Omit<TimetableEntry, 'id'>,
  ignoreId?: string
): string[] {
  const clashes: string[] = [];
  for (const slot of existing) {
    if (ignoreId && slot.id === ignoreId) continue;
    if (slot.day !== candidate.day || slot.period !== candidate.period) continue;
    if (slot.classId === candidate.classId && slot.stream === candidate.stream) {
      clashes.push(`Class ${candidate.stream} already has a lesson on ${candidate.day} Period ${candidate.period}.`);
    }
    if (candidate.teacherId && slot.teacherId === candidate.teacherId) {
      clashes.push(`Selected teacher is already booked on ${candidate.day} Period ${candidate.period}.`);
    }
    if (candidate.room && slot.room && slot.room.toLowerCase() === candidate.room.toLowerCase()) {
      clashes.push(`Room ${candidate.room} is already booked on ${candidate.day} Period ${candidate.period}.`);
    }
  }
  return [...new Set(clashes)];
}

export function findAllTimetableClashes(entries: TimetableEntry[]): { ids: [string, string]; message: string }[] {
  const issues: { ids: [string, string]; message: string }[] = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i];
      const b = entries[j];
      if (a.day !== b.day || a.period !== b.period) continue;
      if (a.classId === b.classId && a.stream === b.stream) {
        issues.push({ ids: [a.id, b.id], message: `Class double-booked on ${a.day} P${a.period}` });
      }
      if (a.teacherId && a.teacherId === b.teacherId) {
        issues.push({ ids: [a.id, b.id], message: `Teacher double-booked on ${a.day} P${a.period}` });
      }
      if (a.room && b.room && a.room.toLowerCase() === b.room.toLowerCase()) {
        issues.push({ ids: [a.id, b.id], message: `Room ${a.room} clash on ${a.day} P${a.period}` });
      }
    }
  }
  return issues;
}

export function getDefaultClassRoom(classObj: SchoolClass, stream: string): string {
  const paren = classObj.name.match(/\(([^)]+)\)/);
  const shortClass = paren ? paren[1].trim() : classObj.name.trim();
  return `${shortClass} ${stream}`.trim();
}

function createSeededRng(seed: number): () => number {
  let s = (Math.floor(seed) || 1) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function generateClashFreeTimetable(
  existingAll: TimetableEntry[],
  classObj: SchoolClass,
  stream: string,
  subjects: Subject[],
  staff: Staff[],
  assignments: SubjectAssignment[],
  seed = 1
): TimetableEntry[] {
  const rng = createSeededRng(seed);
  const teachers = staff.filter((s) => s.role === 'Teacher' || s.assignedRoles.includes('teacher'));
  const poolTeachers = teachers.length ? teachers : staff;
  const classAssignments = assignments.filter(
    (a) => a.classId === classObj.id && a.stream === stream
  );

  // Keep slots from OTHER classes/streams intact to guarantee zero teacher/room clashes
  const otherSlots = existingAll.filter(
    (t) => !(t.classId === classObj.id && t.stream === stream)
  );
  const baseRoom = getDefaultClassRoom(classObj, stream);
  const periodsPerDay = 6;
  const targetTotal = TT_DAYS.length * periodsPerDay; // 30 periods

  // Track external teacher & room bookings across all other classes/streams
  const externalTeacherBusy = new Set<string>();
  const externalRoomBusy = new Set<string>();
  const externalTeacherLoad = new Map<string, number>();

  for (const s of otherSlots) {
    if (s.teacherId) {
      externalTeacherBusy.add(`${s.teacherId}|${s.day}|${s.period}`);
      externalTeacherLoad.set(s.teacherId, (externalTeacherLoad.get(s.teacherId) || 0) + 1);
    }
    if (s.room) {
      externalRoomBusy.add(`${s.room.toLowerCase()}|${s.day}|${s.period}`);
    }
  }

  // Build weekly lesson pool up to 30 slots
  interface LessonDemand {
    subjectId: string;
    teacherId: string;
    allowFallbackTeacher: boolean;
  }
  const pool: LessonDemand[] = [];

  if (classAssignments.length > 0) {
    // Expand each explicit assignment by periodsPerWeek, capped fairly if > 30
    const ordered = shuffleArray(classAssignments, rng);
    const expanded: LessonDemand[] = [];
    const maxCount = Math.max(...ordered.map((a) => Math.max(1, a.periodsPerWeek || 4)));
    for (let round = 0; round < maxCount; round++) {
      for (const a of ordered) {
        if (round < Math.max(1, a.periodsPerWeek || 4)) {
          expanded.push({
            subjectId: a.subjectId,
            teacherId: a.teacherId,
            allowFallbackTeacher: false,
          });
        }
      }
    }
    if (expanded.length >= targetTotal) {
      pool.push(...expanded.slice(0, targetTotal));
    } else {
      pool.push(...expanded);
      const assignedSubIds = new Set(ordered.map((a) => a.subjectId));
      const levelSubjects = subjects.filter(
        (s) => !s.levels || s.levels.length === 0 || s.levels.includes(classObj.levelGroup)
      );
      const unassignedSubs = levelSubjects.filter((s) => !assignedSubIds.has(s.id));
      const padSubs = shuffleArray(
        unassignedSubs.length > 0 ? unassignedSubs : levelSubjects.length > 0 ? levelSubjects : subjects,
        rng
      );
      const localLoad = new Map<string, number>();
      expanded.forEach((e) => {
        if (e.teacherId) localLoad.set(e.teacherId, (localLoad.get(e.teacherId) || 0) + 1);
      });
      const sortedTeachers = shuffleArray(poolTeachers, rng);
      let padIdx = 0;
      while (pool.length < targetTotal) {
        const sub = padSubs.length > 0 ? padSubs[padIdx % padSubs.length] : expanded[padIdx % expanded.length];
        const pickedTeacher = sortedTeachers.length
          ? [...sortedTeachers].sort(
              (a, b) =>
                (externalTeacherLoad.get(a.id) || 0) +
                (localLoad.get(a.id) || 0) -
                ((externalTeacherLoad.get(b.id) || 0) + (localLoad.get(b.id) || 0))
            )[0]
          : null;
        if (pickedTeacher) {
          localLoad.set(pickedTeacher.id, (localLoad.get(pickedTeacher.id) || 0) + 1);
        }
        pool.push({
          subjectId: 'subjectId' in sub ? sub.subjectId : sub.id,
          teacherId: pickedTeacher?.id || '',
          allowFallbackTeacher: true,
        });
        padIdx++;
      }
    }
  } else {
    const levelSubjects = subjects.filter(
      (s) => !s.levels || s.levels.length === 0 || s.levels.includes(classObj.levelGroup)
    );
    const activeSubjects = levelSubjects.length > 0 ? levelSubjects : subjects;
    const shuffledSubs = shuffleArray(activeSubjects, rng);
    const sortedByLoad = shuffleArray(poolTeachers, rng).sort(
      (a, b) => (externalTeacherLoad.get(a.id) || 0) - (externalTeacherLoad.get(b.id) || 0)
    );
    const localLoad = new Map<string, number>();
    if (shuffledSubs.length > 0 && sortedByLoad.length > 0) {
      for (let i = 0; i < targetTotal; i++) {
        const sub = shuffledSubs[i % shuffledSubs.length];
        const pickedTeacher = [...sortedByLoad].sort(
          (a, b) =>
            (externalTeacherLoad.get(a.id) || 0) +
            (localLoad.get(a.id) || 0) -
            ((externalTeacherLoad.get(b.id) || 0) + (localLoad.get(b.id) || 0))
        )[0];
        if (pickedTeacher) {
          localLoad.set(pickedTeacher.id, (localLoad.get(pickedTeacher.id) || 0) + 1);
        }
        pool.push({
          subjectId: sub.id,
          teacherId: pickedTeacher?.id || '',
          allowFallbackTeacher: true,
        });
      }
    }
  }

  // Sort busiest teachers first (with randomized tie-breaking via seed) so scarce teacher slots resolve cleanly
  const poolTeacherCount = new Map<string, number>();
  for (const item of pool) {
    poolTeacherCount.set(item.teacherId, (poolTeacherCount.get(item.teacherId) || 0) + 1);
  }
  const weightedPool = pool
    .map((item) => ({
      item,
      weight:
        (externalTeacherLoad.get(item.teacherId) || 0) * 3 +
        (poolTeacherCount.get(item.teacherId) || 0) +
        rng() * 1.5,
    }))
    .sort((a, b) => b.weight - a.weight)
    .map((x) => x.item);

  const allCells: { day: TimetableEntry['day']; period: number; timeSlot: string }[] = [];
  for (const day of TT_DAYS) {
    for (let pIdx = 0; pIdx < periodsPerDay; pIdx++) {
      const pInfo = TT_PERIODS[pIdx];
      allCells.push({ day, period: pInfo.period, timeSlot: pInfo.timeSlot });
    }
  }

  const placed: TimetableEntry[] = [];
  const usedCellKeys = new Set<string>();
  const usedTeacherKeys = new Set<string>();
  let seq = 1;

  const isCellAvailableForTeacher = (
    teacherId: string,
    day: TimetableEntry['day'],
    period: number
  ): boolean => {
    if (externalRoomBusy.has(`${baseRoom.toLowerCase()}|${day}|${period}`)) return false;
    if (teacherId) {
      if (externalTeacherBusy.has(`${teacherId}|${day}|${period}`)) return false;
      if (usedTeacherKeys.has(`${teacherId}|${day}|${period}`)) return false;
    }
    return true;
  };

  const scoreCellForSubject = (
    subjectId: string,
    day: TimetableEntry['day'],
    _period: number
  ): number => {
    const sameSubjectOnDay = placed.filter(
      (p) => p.day === day && p.subjectId === subjectId
    ).length;
    const totalOnDay = placed.filter((p) => p.day === day).length;
    return -sameSubjectOnDay * 100 - totalOnDay * 12 + rng() * 8;
  };

  const placeEntry = (
    cell: { day: TimetableEntry['day']; period: number; timeSlot: string },
    subjectId: string,
    teacherId: string
  ) => {
    usedCellKeys.add(`${cell.day}|${cell.period}`);
    if (teacherId) usedTeacherKeys.add(`${teacherId}|${cell.day}|${cell.period}`);
    placed.push({
      id: `tt_auto_${classObj.id}_${stream}_${cell.day}_${cell.period}_${seed}_${seq++}`,
      classId: classObj.id,
      stream,
      day: cell.day,
      period: cell.period,
      subjectId,
      teacherId,
      room: baseRoom,
      timeSlot: cell.timeSlot,
    });
  };

  for (const lesson of weightedPool) {
    if (placed.length >= targetTotal) break;

    const emptyCells = allCells.filter((c) => !usedCellKeys.has(`${c.day}|${c.period}`));
    const validCells = emptyCells.filter((c) =>
      isCellAvailableForTeacher(lesson.teacherId, c.day, c.period)
    );

    if (validCells.length > 0) {
      validCells.sort(
        (a, b) =>
          scoreCellForSubject(lesson.subjectId, b.day, b.period) -
          scoreCellForSubject(lesson.subjectId, a.day, a.period)
      );
      placeEntry(validCells[0], lesson.subjectId, lesson.teacherId);
      continue;
    }

    // Attempt 1-step swap recovery: move an already placed lesson A -> empty cell B so L can take A's slot
    let swapped = false;
    for (let i = 0; i < placed.length && !swapped; i++) {
      const existing = placed[i];
      if (!isCellAvailableForTeacher(lesson.teacherId, existing.day, existing.period)) {
        continue;
      }
      // Temporarily free existing.teacherId at existing slot to test moving existing -> emptyCell
      const destCell = emptyCells.find((ec) =>
        isCellAvailableForTeacher(existing.teacherId, ec.day, ec.period)
      );
      if (destCell) {
        if (existing.teacherId) {
          usedTeacherKeys.delete(`${existing.teacherId}|${existing.day}|${existing.period}`);
          usedTeacherKeys.add(`${existing.teacherId}|${destCell.day}|${destCell.period}`);
        }
        usedCellKeys.add(`${destCell.day}|${destCell.period}`);
        const freedCell = { day: existing.day, period: existing.period, timeSlot: existing.timeSlot };
        existing.day = destCell.day;
        existing.period = destCell.period;
        existing.timeSlot = destCell.timeSlot;

        if (lesson.teacherId) {
          usedTeacherKeys.add(`${lesson.teacherId}|${freedCell.day}|${freedCell.period}`);
        }
        placed.push({
          id: `tt_auto_${classObj.id}_${stream}_${freedCell.day}_${freedCell.period}_${seed}_${seq++}`,
          classId: classObj.id,
          stream,
          day: freedCell.day,
          period: freedCell.period,
          subjectId: lesson.subjectId,
          teacherId: lesson.teacherId,
          room: baseRoom,
          timeSlot: freedCell.timeSlot,
        });
        swapped = true;
      }
    }

    if (swapped) continue;

    // For unassigned fallback subjects only, try another free teacher in poolTeachers so no slot clashes
    if (lesson.allowFallbackTeacher && emptyCells.length > 0) {
      const altTeachers = shuffleArray(poolTeachers, rng);
      let filledFallback = false;
      for (const altT of altTeachers) {
        const cell = emptyCells.find((c) => isCellAvailableForTeacher(altT.id, c.day, c.period));
        if (cell) {
          placeEntry(cell, lesson.subjectId, altT.id);
          filledFallback = true;
          break;
        }
      }
      if (filledFallback) continue;
    }
  }

  return [...otherSlots, ...placed];
}

export function generateAllClassTimetables(
  classes: SchoolClass[],
  subjects: Subject[],
  staff: Staff[],
  assignments: SubjectAssignment[],
  seed = 1
): TimetableEntry[] {
  const rng = createSeededRng(seed);
  const classStreamPairs: { cls: SchoolClass; stream: string; hasAssign: boolean }[] = [];
  for (const cls of classes) {
    for (const stream of cls.streams.length ? cls.streams : ['East']) {
      const hasAssign = assignments.some((a) => a.classId === cls.id && a.stream === stream);
      classStreamPairs.push({ cls, stream, hasAssign });
    }
  }
  // Schedule explicitly assigned streams first (shuffled within priority tier)
  const prioritized = [
    ...shuffleArray(classStreamPairs.filter((p) => p.hasAssign), rng),
    ...shuffleArray(classStreamPairs.filter((p) => !p.hasAssign), rng),
  ];

  let nextTimetable: TimetableEntry[] = [];
  prioritized.forEach((pair, idx) => {
    nextTimetable = generateClashFreeTimetable(
      nextTimetable,
      pair.cls,
      pair.stream,
      subjects,
      staff,
      assignments,
      seed + idx * 97 + 13
    );
  });
  return nextTimetable;
}

export function calculateTermPlanTotals(draft: TermPlanDraft) {
  const expectedIncome = draft.classTargets.reduce((sum, ct) => {
    const dayFee = ct.isSecondary ? draft.feePlan.secDay : draft.feePlan.priDay;
    const brdFee = ct.isSecondary ? draft.feePlan.secBoarding : draft.feePlan.priBoarding;
    return sum + ct.dayStudents * dayFee + ct.boardingStudents * brdFee;
  }, 0);
  const totalStudents = draft.classTargets.reduce(
    (s, c) => s + c.dayStudents + c.boardingStudents,
    0
  );
  const totalBudgets = draft.plannedBudgets.reduce((s, b) => s + b.amount, 0);
  const monthlySalaries = draft.plannedSalaries.reduce((s, p) => s + p.monthlySalary, 0);
  const termSalaries = monthlySalaries * 3;
  const totalOutflow = totalBudgets + termSalaries;
  return {
    expectedIncome,
    totalStudents,
    totalBudgets,
    monthlySalaries,
    termSalaries,
    totalOutflow,
    balance: expectedIncome - totalOutflow,
  };
}

export function generateQrMatrix(payload: string): boolean[][] {
  const size = 25;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isInner;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing strips
  for (let i = 8; i < size - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic FNV-1a payload hash modules
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft || r === 6 || c === 6) continue;
      hash ^= (r * 31 + c * 17) >>> 0;
      hash = Math.imul(hash, 16777619) >>> 0;
      grid[r][c] = (hash & 1) === 1;
    }
  }
  return grid;
}

export function aggregateClassExamAverages(
  classes: SchoolClass[],
  exams: { id: string; classId: string; subjectId?: string; term?: string; examSetId?: string }[],
  marks: (Pick<StudentMark, 'classwork' | 'midTerm' | 'endTerm' | 'state'> &
    Partial<Pick<StudentMark, 'testScores' | 'testStates' | 'studentId'>> & { examId: string })[],
  examSets?: ExamSet[],
  aoiAssessments?: AoiAssessment[]
): { classId: string; shortLabel: string; className: string; average: number; entriesCount: number }[] {
  const examById = new Map(exams.map((e) => [e.id, e]));
  const examSetById = new Map((examSets || []).map((s) => [s.id, s]));
  return classes.map((cls) => {
    const examIds = new Set(exams.filter((e) => e.classId === cls.id).map((e) => e.id));
    const totals = marks
      .filter((m) => examIds.has(m.examId))
      .map((m) => {
        const ex = examById.get(m.examId);
        const set = ex?.examSetId ? examSetById.get(ex.examSetId) : undefined;
        return computeMarkTotal(m, set ? { examSet: set, aoiAssessments, studentId: m.studentId, subjectId: ex?.subjectId, term: ex?.term } : undefined);
      })
      .filter((v): v is number => v !== null);
    const average = totals.length
      ? Math.round(totals.reduce((sum, v) => sum + v, 0) / totals.length)
      : 0;
    const shortLabel = cls.name.match(/\(([^)]+)\)/)?.[1] || cls.name;
    return {
      classId: cls.id,
      shortLabel,
      className: cls.name,
      average,
      entriesCount: totals.length,
    };
  });
}

export function aggregateMonthlyCashflow(
  fees: { amount: number; date: string; status: string }[],
  expenses: { amount: number; date: string }[]
): { monthKey: string; label: string; collected: number; spent: number; net: number }[] {
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const keys = new Set<string>();
  fees.forEach((f) => {
    if (f.status === 'Posted' && f.date.length >= 7) keys.add(f.date.slice(0, 7));
  });
  expenses.forEach((e) => {
    if (e.date.length >= 7) keys.add(e.date.slice(0, 7));
  });
  const sortedKeys = [...keys].sort();
  return sortedKeys.map((k) => {
    const [yr, mo] = k.split('-');
    const monthLabel = `${monthNames[Math.max(0, Number(mo) - 1)] || mo} ${yr}`;
    const collected = fees
      .filter((f) => f.status === 'Posted' && f.date.startsWith(k))
      .reduce((s, f) => s + f.amount, 0);
    const spent = expenses
      .filter((e) => e.date.startsWith(k))
      .reduce((s, e) => s + e.amount, 0);
    return {
      monthKey: k,
      label: monthLabel,
      collected,
      spent,
      net: collected - spent,
    };
  });
}

export interface MarkSheetCell {
  subjectId: string;
  total: number | null;
  grade: string;
  status: string;
}

export interface ClassMarkSheetRow {
  studentId: string;
  studentName: string;
  admissionNo: string;
  classId: string;
  className: string;
  stream: string;
  cells: Record<string, MarkSheetCell>;
  subjectsCount: number;
  totalMarks: number;
  average: number;
  grade: string;
  remark: string;
  rank: number;
  passed: boolean;
}

export function buildClassMarkSheet(params: {
  students: { id: string; fullName: string; admissionNo: string; classId: string; stream: string }[];
  classes: SchoolClass[];
  subjects: Subject[];
  exams: { id: string; classId: string; subjectId: string; status: string; examSetId?: string; term?: string }[];
  marks: (Pick<StudentMark, 'classwork' | 'midTerm' | 'endTerm' | 'state'> &
    Partial<Pick<StudentMark, 'testScores' | 'testStates'>> & { examId: string; studentId: string })[];
  gradingRules: GradingRule[];
  classId: string;
  stream?: string;
  statusFilter?: string;
  passMark?: number;
  examSets?: ExamSet[];
  aoiAssessments?: AoiAssessment[];
  examSetId?: string;
}) {
  const {
    students,
    classes,
    subjects,
    exams,
    marks,
    gradingRules,
    classId,
    stream = 'all',
    statusFilter = 'all',
    passMark = 50,
    examSets = [],
    aoiAssessments = [],
    examSetId,
  } = params;

  const targetStudents = students.filter((s) => {
    if (classId !== 'all' && s.classId !== classId) return false;
    if (stream !== 'all' && s.stream !== stream) return false;
    return true;
  });

  const relevantExams = exams.filter((e) => {
    if (classId !== 'all' && e.classId !== classId) return false;
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (examSetId && e.examSetId && e.examSetId !== examSetId) return false;
    return true;
  });

  const subjectIdsPresent = new Set<string>(relevantExams.map((e) => e.subjectId));
  const sheetSubjects = subjects.filter((sub) => subjectIdsPresent.has(sub.id));

  const examById = new Map(relevantExams.map((e) => [e.id, e]));
  const examSetById = new Map(examSets.map((s) => [s.id, s]));

  const rawRows = targetStudents.map((stu) => {
    const cells: Record<string, MarkSheetCell> = {};
    let sum = 0;
    let count = 0;

    marks
      .filter((m) => m.studentId === stu.id && examById.has(m.examId))
      .forEach((m) => {
        const ex = examById.get(m.examId)!;
        const set = ex.examSetId ? examSetById.get(ex.examSetId) : undefined;
        const tot = computeMarkTotal(
          m,
          set
            ? {
                examSet: set,
                aoiAssessments,
                studentId: stu.id,
                subjectId: ex.subjectId,
                term: ex.term,
              }
            : undefined
        );
        const gr = calculateGradeForScore(tot, gradingRules);
        cells[ex.subjectId] = {
          subjectId: ex.subjectId,
          total: tot,
          grade: gr.label,
          status: ex.status,
        };
        if (tot !== null) {
          sum += tot;
          count += 1;
        }
      });

    const avg = count > 0 ? Math.round(sum / count) : 0;
    const overallGrade = calculateGradeForScore(count > 0 ? avg : null, gradingRules);
    const cls = classes.find((c) => c.id === stu.classId);

    return {
      studentId: stu.id,
      studentName: stu.fullName,
      admissionNo: stu.admissionNo,
      classId: stu.classId,
      className: cls?.name || stu.classId,
      stream: stu.stream,
      cells,
      subjectsCount: count,
      totalMarks: sum,
      average: avg,
      grade: overallGrade.label,
      remark: overallGrade.remark,
      rank: 0,
      passed: count > 0 && avg >= passMark,
    };
  });

  const sorted = [...rawRows].sort((a, b) => b.average - a.average || b.totalMarks - a.totalMarks);
  const rows: ClassMarkSheetRow[] = sorted.map((row, idx) => ({
    ...row,
    rank: row.subjectsCount > 0 ? idx + 1 : 0,
  }));

  const subjectAverages = sheetSubjects.map((sub) => {
    const vals = rows
      .map((r) => r.cells[sub.id]?.total)
      .filter((v): v is number => typeof v === 'number');
    const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
    return {
      subjectId: sub.id,
      subjectName: sub.name,
      shortCode: sub.code,
      average: avg,
      highest: vals.length ? Math.max(...vals) : 0,
      lowest: vals.length ? Math.min(...vals) : 0,
      entries: vals.length,
    };
  });

  const gradedRows = rows.filter((r) => r.subjectsCount > 0);
  const classAverage = gradedRows.length
    ? Math.round(gradedRows.reduce((s, r) => s + r.average, 0) / gradedRows.length)
    : 0;
  const passCount = gradedRows.filter((r) => r.passed).length;
  const passRate = gradedRows.length ? Math.round((passCount / gradedRows.length) * 100) : 0;

  const gradeCounts: Record<string, number> = {};
  gradedRows.forEach((r) => {
    gradeCounts[r.grade] = (gradeCounts[r.grade] || 0) + 1;
  });

  return {
    subjects: sheetSubjects,
    rows,
    subjectAverages,
    gradeCounts,
    classAverage,
    passRate,
    gradedStudentsCount: gradedRows.length,
  };
}

export function calculateSchoolFinancialReport(params: {
  students: { id: string; classId: string; feesBilled: number; feesBalance: number }[];
  classes: SchoolClass[];
  fees: { amount: number; paymentMethod: string; status: string; classId: string }[];
  expenses: { amount: number; category: string }[];
  budgets: { category: string; plannedAmount: number }[];
  payslips: { basicSalary: number; allowances: number; nssfDeduction: number; payeeTax: number; netSalary: number }[];
  vendorBills: { amount: number; paidAmount: number; status: string }[];
  loans: { balance: number; status: string }[];
}) {
  const { students, classes, fees, expenses, budgets, payslips, vendorBills, loans } = params;

  const postedFees = fees.filter((f) => f.status === 'Posted');
  const totalCollected = postedFees.reduce((s, f) => s + f.amount, 0);
  const totalBilled = students.reduce((s, st) => s + st.feesBilled, 0);
  const totalOwed = students.reduce((s, st) => s + st.feesBalance, 0);
  const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const totalPlannedBudget = budgets.reduce((s, b) => s + b.plannedAmount, 0);

  const grossPayroll = payslips.reduce((s, p) => s + p.basicSalary + p.allowances, 0);
  const totalNssf = payslips.reduce((s, p) => s + p.nssfDeduction, 0);
  const totalPaye = payslips.reduce((s, p) => s + p.payeeTax, 0);
  const netPayroll = payslips.reduce((s, p) => s + p.netSalary, 0);

  const unpaidBillsTotal = vendorBills
    .filter((b) => b.status !== 'Paid')
    .reduce((s, b) => s + Math.max(0, b.amount - b.paidAmount), 0);
  const activeLoansBalance = loans
    .filter((l) => l.status === 'Active')
    .reduce((s, l) => s + l.balance, 0);

  const netOperatingCashflow = totalCollected - totalExpenses;
  const totalOutflowWithPayroll = totalExpenses + grossPayroll;
  const netPositionAfterPayrollAndBills = totalCollected - totalOutflowWithPayroll - unpaidBillsTotal;

  const channels = ['Bank Deposit', 'MTN MoMo', 'Airtel Money', 'Cash'];
  const byChannel = channels.map((ch) => {
    const amount = postedFees
      .filter((f) => f.paymentMethod === ch)
      .reduce((s, f) => s + f.amount, 0);
    return {
      channel: ch,
      amount,
      sharePct: totalCollected > 0 ? Math.round((amount / totalCollected) * 100) : 0,
    };
  });

  const byExpenseCategory = budgets.map((b) => {
    const spent = expenses
      .filter((e) => e.category === b.category)
      .reduce((s, e) => s + e.amount, 0);
    return {
      category: b.category,
      planned: b.plannedAmount,
      spent,
      variance: b.plannedAmount - spent,
    };
  });

  const byClassFees = classes.map((cls) => {
    const clsStudents = students.filter((s) => s.classId === cls.id);
    const billed = clsStudents.reduce((s, st) => s + st.feesBilled, 0);
    const owed = clsStudents.reduce((s, st) => s + st.feesBalance, 0);
    const collected = Math.max(0, billed - owed);
    return {
      classId: cls.id,
      className: cls.name,
      studentsCount: clsStudents.length,
      billed,
      collected,
      owed,
      collectionPct: billed > 0 ? Math.round((collected / billed) * 100) : 0,
    };
  });

  return {
    totalBilled,
    totalCollected,
    totalOwed,
    collectionRate,
    totalExpenses,
    totalPlannedBudget,
    grossPayroll,
    totalNssf,
    totalPaye,
    netPayroll,
    unpaidBillsTotal,
    activeLoansBalance,
    netOperatingCashflow,
    totalOutflowWithPayroll,
    netPositionAfterPayrollAndBills,
    byChannel,
    byExpenseCategory,
    byClassFees,
  };
}

export const DEFAULT_LEVEL_GRADING_RULES: Record<SchoolLevelGroup, GradingRule[]> = {
  Primary: GRADING_PRESETS['primary-ple'].rules,
  'O-Level': GRADING_PRESETS['lower-secondary'].rules,
  'A-Level': GRADING_PRESETS['upper-secondary'].rules,
};

export const DEFAULT_A_LEVEL_COMBINATIONS: ALevelCombination[] = [
  {
    id: 'comb-pcm',
    code: 'PCM/ICT',
    name: 'Physics, Chemistry, Mathematics + Sub-ICT',
    principalSubjectIds: ['sub-phy', 'sub-chem', 'sub-math'],
    subsidiarySubjectId: 'sub-ict',
  },
  {
    id: 'comb-bcm',
    code: 'BCM/ICT',
    name: 'Biology, Chemistry, Mathematics + Sub-ICT',
    principalSubjectIds: ['sub-bio', 'sub-chem', 'sub-math'],
    subsidiarySubjectId: 'sub-ict',
  },
  {
    id: 'comb-pcb',
    code: 'PCB/ICT',
    name: 'Physics, Chemistry, Biology + Sub-ICT',
    principalSubjectIds: ['sub-phy', 'sub-chem', 'sub-bio'],
    subsidiarySubjectId: 'sub-ict',
  },
  {
    id: 'comb-heg',
    code: 'HEG/ICT',
    name: 'History, Economics, Geography + Sub-ICT',
    principalSubjectIds: ['sub-his', 'sub-econ', 'sub-geo'],
    subsidiarySubjectId: 'sub-ict',
  },
  {
    id: 'comb-meg',
    code: 'MEG/ICT',
    name: 'Mathematics, Economics, Geography + Sub-ICT',
    principalSubjectIds: ['sub-math', 'sub-econ', 'sub-geo'],
    subsidiarySubjectId: 'sub-ict',
  },
  {
    id: 'comb-deg',
    code: 'DEG/ICT',
    name: 'Divinity/CRE, Economics, Geography + Sub-ICT',
    principalSubjectIds: ['sub-cre', 'sub-econ', 'sub-geo'],
    subsidiarySubjectId: 'sub-ict',
  },
];

export function calculateGradeByLevel(
  score: number | null,
  levelGroup: SchoolLevelGroup | undefined,
  levelGradingRules?: Record<SchoolLevelGroup, GradingRule[]>,
  fallbackRules: GradingRule[] = GRADING_PRESETS.custom.rules
): { label: string; remark: string } {
  const rules = (levelGroup && levelGradingRules?.[levelGroup]) || fallbackRules;
  return calculateGradeForScore(score, rules);
}

export function calculateBursarFinancialProjection(params: {
  students: { id: string; classId: string; feesBilled: number; feesBalance: number; status: string }[];
  expenses: { amount: number }[];
  payslips: { basicSalary: number; allowances: number }[];
  vendorBills: { amount: number; paidAmount: number; status: string }[];
}) {
  const activeStudents = params.students.filter((s) => s.status === 'Active');
  const totalExpectedToCollect = activeStudents.reduce((s, st) => s + Math.max(0, st.feesBilled), 0);
  const totalBalanceOwed = activeStudents.reduce((s, st) => s + Math.max(0, st.feesBalance), 0);
  const totalCollectedSoFar = Math.max(0, totalExpectedToCollect - totalBalanceOwed);

  const highRiskArrears = activeStudents
    .filter((st) => st.feesBilled > 0 && st.feesBalance / st.feesBilled > 0.5)
    .reduce((s, st) => s + st.feesBalance, 0);

  // Predicted collection loss risk: 35% of high-risk balances + 10% of moderate arrears
  const moderateArrears = Math.max(0, totalBalanceOwed - highRiskArrears);
  const predictedCollectionLoss = Math.round(highRiskArrears * 0.35 + moderateArrears * 0.1);

  const totalExpenses = params.expenses.reduce((s, e) => s + e.amount, 0);
  const grossPayroll = params.payslips.reduce((s, p) => s + p.basicSalary + p.allowances, 0);
  const unpaidBills = params.vendorBills
    .filter((b) => b.status !== 'Paid')
    .reduce((s, b) => s + Math.max(0, b.amount - b.paidAmount), 0);

  const totalProjectedOutflow = totalExpenses + grossPayroll + unpaidBills;
  const expectedNetProfitOrLoss = totalExpectedToCollect - predictedCollectionLoss - totalProjectedOutflow;
  const currentCashPosition = totalCollectedSoFar - totalExpenses - grossPayroll;
  const collectionRatePct =
    totalExpectedToCollect > 0 ? Math.round((totalCollectedSoFar / totalExpectedToCollect) * 100) : 0;

  return {
    totalExpectedToCollect,
    totalCollectedSoFar,
    totalBalanceOwed,
    highRiskArrears,
    predictedCollectionLoss,
    totalExpenses,
    grossPayroll,
    unpaidBills,
    totalProjectedOutflow,
    expectedNetProfitOrLoss,
    currentCashPosition,
    collectionRatePct,
  };
}

export function exportUnebCandidateCsv(params: {
  students: Student[];
  classes: SchoolClass[];
  subjects: Subject[];
  exams: { id: string; classId: string; subjectId: string; status: string; examSetId?: string; term?: string }[];
  marks: (StudentMark & { examId: string })[];
  levelGroup: SchoolLevelGroup;
  levelGradingRules?: Record<SchoolLevelGroup, GradingRule[]>;
  schoolCode: string;
  examSets?: ExamSet[];
  aoiAssessments?: AoiAssessment[];
}): string {
  const {
    students,
    classes,
    subjects,
    exams,
    marks,
    levelGroup,
    levelGradingRules,
    schoolCode,
    examSets = [],
    aoiAssessments = [],
  } = params;
  const targetClassIds = new Set(classes.filter((c) => c.levelGroup === levelGroup).map((c) => c.id));
  const candidates = students.filter((s) => s.status === 'Active' && targetClassIds.has(s.classId));
  const examLevel = levelGroup === 'Primary' ? 'PLE' : levelGroup === 'O-Level' ? 'UCE' : 'UACE';
  const examSetById = new Map(examSets.map((s) => [s.id, s]));

  const headers = [
    'UNEB Exam',
    'Centre Code',
    'LIN Number',
    'Admission No',
    'Candidate Name',
    'Gender',
    'Class',
    'Combination',
    'Subjects Graded',
    'Mean Score (%)',
    'Overall Grade',
  ];

  const rows = candidates.map((stu) => {
    const cls = classes.find((c) => c.id === stu.classId);
    const stuMarks = marks.filter((m) => {
      if (m.studentId !== stu.id) return false;
      const ex = exams.find((e) => e.id === m.examId);
      return ex && ex.classId === stu.classId && (ex.status === 'Approved' || ex.status === 'Published');
    });
    const getTotalForRow = (m: StudentMark & { examId: string }) => {
      const ex = exams.find((e) => e.id === m.examId);
      const set = ex?.examSetId ? examSetById.get(ex.examSetId) : undefined;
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
    };
    const scores = stuMarks.map(getTotalForRow).filter((v): v is number => v !== null);
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const gr = calculateGradeByLevel(scores.length ? avg : null, levelGroup, levelGradingRules);

    const subjectList = stuMarks
      .map((m) => {
        const ex = exams.find((e) => e.id === m.examId);
        const sub = subjects.find((sb) => sb.id === ex?.subjectId);
        const tot = getTotalForRow(m);
        return sub && tot !== null ? `${sub.code}:${tot}` : null;
      })
      .filter(Boolean)
      .join(' | ');

    return [
      examLevel,
      schoolCode,
      stu.linNumber || stu.studentIdCode,
      stu.admissionNo,
      stu.fullName,
      stu.gender,
      cls?.name || stu.classId,
      stu.combination || 'General',
      subjectList || 'Pending Marks',
      String(avg),
      gr.label,
    ];
  });

  return [headers.join(','), ...rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(','))].join('\n');
}

export function canRoleViewStudentFees(role: UserRole): boolean {
  return (
    role === 'bursar' ||
    role === 'head_teacher' ||
    role === 'deputy_head' ||
    role === 'admin'
  );
}

export function canRoleViewFinancialReports(role: UserRole): boolean {
  return (
    role === 'bursar' ||
    role === 'head_teacher' ||
    role === 'deputy_head' ||
    role === 'admin'
  );
}

export function getActiveLevelGroupsForMode(mode: SchoolMode = 'both'): SchoolLevelGroup[] {
  if (mode === 'primary') return ['Primary'];
  if (mode === 'secondary') return ['O-Level', 'A-Level'];
  return ['Primary', 'O-Level', 'A-Level'];
}

export function getSchoolModeLabel(mode: SchoolMode = 'both'): string {
  if (mode === 'primary') return 'Primary School Only (P.1–P.7)';
  if (mode === 'secondary') return 'Secondary School Only (S.1–S.6)';
  return 'Both Primary & Secondary';
}

export function isLevelActiveInSchoolMode(
  levelGroup: SchoolLevelGroup | undefined,
  mode: SchoolMode = 'both'
): boolean {
  if (mode === 'both') return true;
  if (!levelGroup) return true;
  if (mode === 'primary') return levelGroup === 'Primary';
  return levelGroup === 'O-Level' || levelGroup === 'A-Level';
}

export function filterClassesBySchoolMode(
  classes: SchoolClass[],
  mode: SchoolMode = 'both'
): SchoolClass[] {
  if (mode === 'both') return classes;
  return classes.filter((c) => isLevelActiveInSchoolMode(c.levelGroup, mode));
}

export function filterStudentsBySchoolMode(
  students: Student[],
  classes: SchoolClass[],
  mode: SchoolMode = 'both'
): Student[] {
  if (mode === 'both') return students;
  const classLevelMap = new Map(classes.map((c) => [c.id, c.levelGroup]));
  return students.filter((s) =>
    isLevelActiveInSchoolMode(s.levelGroup || classLevelMap.get(s.classId), mode)
  );
}

export function filterSubjectsBySchoolMode(
  subjects: Subject[],
  mode: SchoolMode = 'both'
): Subject[] {
  if (mode === 'both') return subjects;
  const activeLevels = new Set(getActiveLevelGroupsForMode(mode));
  return subjects.filter(
    (s) => !s.levels || s.levels.length === 0 || s.levels.some((lvl) => activeLevels.has(lvl))
  );
}

export function generateSchoolPayCode(schoolCode: string, admissionNo: string): string {
  const schoolAlpha = (schoolCode || 'EDU').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 3) || 'EDU';
  const digits = (admissionNo || '').replace(/\D/g, '');
  if (digits.length >= 4) {
    return `SP-${schoolAlpha}-${digits.slice(-7)}`;
  }
  let hash = 5381;
  const src = `${schoolCode}|${admissionNo}`;
  for (let i = 0; i < src.length; i++) {
    hash = ((hash * 33) ^ src.charCodeAt(i)) >>> 0;
  }
  return `SP-${schoolAlpha}-${String(hash).slice(0, 6).padStart(6, '0')}`;
}

export function calculateFeeStructureTotal(
  fs: Pick<
    FeeStructure,
    'tuition' | 'boardingFee' | 'developmentFee' | 'unebFee' | 'uniformFee' | 'medicalFee'
  >
): number {
  const n = (v?: number) => Math.max(0, Math.round(Number(v) || 0));
  return (
    n(fs.tuition) +
    n(fs.boardingFee) +
    n(fs.developmentFee) +
    n(fs.unebFee) +
    n(fs.uniformFee) +
    n(fs.medicalFee)
  );
}

export function computeNcdcCaScore(aoiScores: number[]): {
  meanScore: number;
  outOf20: number;
  descriptor: string;
} {
  const valid = aoiScores
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v) && v >= 0 && v <= 3);
  if (valid.length === 0) {
    return { meanScore: 0, outOf20: 0, descriptor: 'Not Assessed' };
  }
  const rawMean = valid.reduce((sum, s) => sum + s, 0) / valid.length;
  const meanScore = Math.round(rawMean * 100) / 100;
  const outOf20 = Math.round((rawMean / 3) * 20 * 10) / 10;
  const descriptor =
    meanScore >= 2.5 ? 'Outstanding' : meanScore >= 1.5 ? 'Moderate' : 'Basic';
  return { meanScore, outOf20, descriptor };
}

export interface AoiSlotColumn {
  slotIndex: number;
  shortLabel: string;
  topicTitle: string;
}

export function resolveSubjectAoiSlots(
  aoiAssessments: AoiAssessment[],
  classId: string,
  subjectId: string,
  term: string,
  examSetId?: string,
  minSlots = 3
): AoiSlotColumn[] {
  const seenLower = new Set<string>();
  const existingTopics: string[] = [];

  aoiAssessments
    .filter(
      (a) =>
        a.classId === classId &&
        a.subjectId === subjectId &&
        (!term || a.term === term) &&
        (!examSetId || !a.examSetId || a.examSetId === examSetId)
    )
    .slice()
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    .forEach((a) => {
      const clean = (a.topicTitle || '').trim();
      const lower = clean.toLowerCase();
      if (clean && !seenLower.has(lower)) {
        seenLower.add(lower);
        existingTopics.push(clean);
      }
    });

  const combined = [...existingTopics];
  let n = combined.length + 1;
  while (combined.length < minSlots) {
    const candidate = `Activity ${n}`;
    if (!seenLower.has(candidate.toLowerCase())) {
      seenLower.add(candidate.toLowerCase());
      combined.push(candidate);
    }
    n++;
  }

  return combined.map((topicTitle, idx) => ({
    slotIndex: idx + 1,
    shortLabel: `AOI ${idx + 1}`,
    topicTitle,
  }));
}

export function parseAoiCellScore(rawInput: string): {
  valid: boolean;
  value: number | null;
  warning?: string;
} {
  const trimmed = rawInput.trim();
  if (trimmed === '') {
    return { valid: true, value: null };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return { valid: false, value: null, warning: 'Enter 0–3' };
  }
  if (num < 0) {
    return { valid: true, value: 0, warning: 'Min 0' };
  }
  if (num > 3) {
    return { valid: true, value: 3, warning: 'Max 3' };
  }
  return { valid: true, value: Math.round(num * 10) / 10 };
}

export function getNextClassId(
  currentClassId: string,
  classes: SchoolClass[]
): { nextClassId: string | null; isTerminal: boolean; graduateLabel?: string } {
  const current = classes.find((c) => c.id === currentClassId);
  if (!current) return { nextClassId: null, isTerminal: false };

  const parseRank = (cls: SchoolClass): { stage: 'P' | 'S'; num: number } | null => {
    const m = cls.name.match(/\b([PS])\.?([1-7])\b/i) || cls.id.match(/c-([ps])([1-7])/i);
    if (!m) return null;
    return { stage: m[1].toUpperCase() as 'P' | 'S', num: Number(m[2]) };
  };

  const parsed = parseRank(current);
  if (parsed) {
    if (parsed.stage === 'P' && parsed.num === 7) {
      return { nextClassId: null, isTerminal: true, graduateLabel: 'PLE Graduate' };
    }
    if (parsed.stage === 'S' && parsed.num === 4) {
      return { nextClassId: null, isTerminal: true, graduateLabel: 'UCE Graduate' };
    }
    if (parsed.stage === 'S' && parsed.num === 6) {
      return { nextClassId: null, isTerminal: true, graduateLabel: 'UACE Graduate' };
    }
    const targetNum = parsed.num + 1;
    const nextCls = classes.find((c) => {
      const p = parseRank(c);
      return p?.stage === parsed.stage && p.num === targetNum;
    });
    if (nextCls) {
      return { nextClassId: nextCls.id, isTerminal: false };
    }
    if (parsed.stage === 'S' && parsed.num === 5) {
      return { nextClassId: null, isTerminal: true, graduateLabel: 'UACE Candidate Complete' };
    }
  }

  const sameLevel = classes.filter((c) => c.levelGroup === current.levelGroup);
  const idx = sameLevel.findIndex((c) => c.id === currentClassId);
  if (idx >= 0 && idx < sameLevel.length - 1) {
    return { nextClassId: sameLevel[idx + 1].id, isTerminal: false };
  }
  return { nextClassId: null, isTerminal: true, graduateLabel: 'Level Graduate' };
}

export function computeStudentPromotionPlan(params: {
  students: Student[];
  classes: SchoolClass[];
  exams: { id: string; classId: string; subjectId?: string; term?: string; examSetId?: string; status: string }[];
  marks: (Pick<StudentMark, 'classwork' | 'midTerm' | 'endTerm' | 'state'> &
    Partial<Pick<StudentMark, 'testScores' | 'testStates'>> & {
      examId: string;
      studentId: string;
    })[];
  passMark: number;
  classFilterId?: string;
  examSets?: ExamSet[];
  aoiAssessments?: AoiAssessment[];
}): StudentPromotionItem[] {
  const {
    students,
    classes,
    exams,
    marks,
    passMark,
    classFilterId = 'all',
    examSets = [],
    aoiAssessments = [],
  } = params;
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const examById = new Map(exams.map((e) => [e.id, e]));
  const examSetById = new Map(examSets.map((s) => [s.id, s]));

  return students
    .filter((s) => s.status === 'Active' && (classFilterId === 'all' || s.classId === classFilterId))
    .map((stu) => {
      const fromCls = classMap.get(stu.classId);
      const stuScores = marks
        .filter((m) => m.studentId === stu.id && examById.get(m.examId)?.classId === stu.classId)
        .map((m) => {
          const ex = examById.get(m.examId);
          const set = ex?.examSetId ? examSetById.get(ex.examSetId) : undefined;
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
      const averageScore =
        stuScores.length > 0
          ? Math.round(stuScores.reduce((a, b) => a + b, 0) / stuScores.length)
          : null;

      const prog = getNextClassId(stu.classId, classes);

      if (prog.isTerminal) {
        return {
          studentId: stu.id,
          studentName: stu.fullName,
          admissionNo: stu.admissionNo,
          fromClassId: stu.classId,
          fromClassName: fromCls?.name || stu.classId,
          toClassId: null,
          toClassName: prog.graduateLabel || 'Graduated',
          averageScore,
          decision: 'Graduate',
          reason:
            averageScore !== null
              ? `Candidate class complete (${averageScore}% avg)`
              : 'Candidate class complete',
        };
      }

      const passes = averageScore === null || averageScore >= passMark;
      if (passes && prog.nextClassId) {
        const nextCls = classMap.get(prog.nextClassId);
        return {
          studentId: stu.id,
          studentName: stu.fullName,
          admissionNo: stu.admissionNo,
          fromClassId: stu.classId,
          fromClassName: fromCls?.name || stu.classId,
          toClassId: prog.nextClassId,
          toClassName: nextCls?.name || prog.nextClassId,
          averageScore,
          decision: 'Promote',
          reason:
            averageScore !== null
              ? `Passed (${averageScore}% ≥ ${passMark}% pass mark)`
              : 'No graded scores yet — default promote',
        };
      }

      return {
        studentId: stu.id,
        studentName: stu.fullName,
        admissionNo: stu.admissionNo,
        fromClassId: stu.classId,
        fromClassName: fromCls?.name || stu.classId,
        toClassId: stu.classId,
        toClassName: fromCls?.name || stu.classId,
        averageScore,
        decision: 'Repeat',
        reason: `Below ${passMark}% pass mark (${averageScore ?? 0}% avg)`,
      };
    });
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseAndMatchBankStatementCsv(
  csvText: string,
  students: Student[],
  schoolCode: string
): ReconciliationItem[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const detectChannel = (raw: string): ReconciliationItem['channel'] => {
    const low = raw.toLowerCase();
    if (low.includes('airtel')) return 'Airtel Money';
    if (low.includes('centenary')) return 'Centenary Bank';
    if (low.includes('stanbic') || low.includes('bank')) return 'Stanbic Bank';
    return 'MTN MoMo';
  };

  const results: ReconciliationItem[] = [];
  const today = new Date().toISOString().split('T')[0];

  lines.forEach((line, idx) => {
    const cols = splitCsvLine(line);
    if (cols.length < 4) return;
    const joinedHeader = cols.join(' ').toLowerCase();
    if (
      idx === 0 &&
      (joinedHeader.includes('amount') ||
        joinedHeader.includes('reference') ||
        joinedHeader.includes('channel'))
    ) {
      return;
    }

    // Supported formats:
    // 1) Date,Channel,Reference,Payer,StudentRef,Amount
    // 2) Reference,Channel,StudentRef,Payer,Amount,Date
    const firstIsDate = /^\d{4}-\d{2}-\d{2}$/.test(cols[0]);
    const date = firstIsDate ? cols[0] : (cols[5] && /^\d{4}-\d{2}-\d{2}$/.test(cols[5]) ? cols[5] : today);
    const channel = detectChannel(cols[1] || '');
    const transactionRef = firstIsDate ? cols[2] : cols[0];
    const col2 = cols[2] || '';
    const col3 = cols[3] || '';
    const col2LooksLikeRef = !firstIsDate && /^(SP-|GH-|LIN-|\d{5,})/i.test(col2);
    const payerInfo = firstIsDate ? col3 : col2LooksLikeRef ? col3 : col2;
    const admissionNoHint = firstIsDate ? cols[4] || '' : col2LooksLikeRef ? col2 : col3;
    const amountRaw = firstIsDate ? cols[5] : cols[4];
    const amount = Math.max(0, Math.round(Number(String(amountRaw || '0').replace(/[^0-9.]/g, '')) || 0));
    if (!transactionRef || amount <= 0) return;

    const normHint = admissionNoHint.trim().toLowerCase();
    const normPayer = payerInfo.trim().toLowerCase();
    const matchedStudent = students.find((st) => {
      const spCode = (st.schoolPayCode || generateSchoolPayCode(schoolCode, st.admissionNo)).toLowerCase();
      return (
        (normHint && st.admissionNo.toLowerCase() === normHint) ||
        (normHint && st.studentIdCode.toLowerCase() === normHint) ||
        (normHint && (st.linNumber || '').toLowerCase() === normHint) ||
        (normHint && spCode === normHint) ||
        (normHint && st.fullName.toLowerCase() === normHint) ||
        (normPayer && st.fullName.toLowerCase() === normPayer)
      );
    });

    results.push({
      id: `rec-csv-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      transactionRef,
      channel,
      payerInfo: payerInfo || 'Bank / MoMo Payer',
      admissionNoHint: admissionNoHint || '—',
      amount,
      date,
      matchStatus: matchedStudent ? 'Auto-Matched' : 'Unmatched',
      matchedStudentId: matchedStudent?.id,
    });
  });

  return results;
}

export type UnebExamLevel = 'PLE' | 'UCE' | 'UACE';

export function getUnebCandidateClasses(
  classes: SchoolClass[],
  examLevel: UnebExamLevel,
  includeAllInLevel = false
): SchoolClass[] {
  const levelGroup: SchoolLevelGroup =
    examLevel === 'PLE' ? 'Primary' : examLevel === 'UCE' ? 'O-Level' : 'A-Level';
  const levelClasses = classes.filter((c) => c.levelGroup === levelGroup);
  if (includeAllInLevel) return levelClasses;

  if (examLevel === 'PLE') {
    const p7 = levelClasses.filter(
      (c) => /\bP\.?\s*7\b|Primary\s*7/i.test(c.name) || c.id.toLowerCase() === 'c-p7'
    );
    return p7.length > 0 ? p7 : levelClasses;
  }
  if (examLevel === 'UCE') {
    const s4 = levelClasses.filter(
      (c) => /\bS\.?\s*4\b|Senior\s*4/i.test(c.name) || c.id.toLowerCase() === 'c-s4'
    );
    return s4.length > 0 ? s4 : levelClasses;
  }
  const s6 = levelClasses.filter(
    (c) => /\bS\.?\s*6\b|Senior\s*6/i.test(c.name) || c.id.toLowerCase() === 'c-s6'
  );
  return s6.length > 0 ? s6 : levelClasses;
}

export function formatUnebIndexNumber(centerNo: string, seqNumber: number): string {
  const cleanCenter = (centerNo || 'U0000').trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'U0000';
  const safeSeq = Math.max(1, Math.floor(Number(seqNumber) || 1));
  return `${cleanCenter}/${String(safeSeq).padStart(3, '0')}`;
}

export function generateBatchUnebIndexNumbers(params: {
  candidates: Student[];
  centerNo: string;
  examLevel: UnebExamLevel;
  startSeq?: number;
  sortBy?: 'alphabetical' | 'admissionNo';
  preserveExisting?: boolean;
}): {
  studentId: string;
  indexNumber: string;
  centerNumber: string;
  examLevel: UnebExamLevel;
}[] {
  const {
    candidates,
    centerNo,
    examLevel,
    startSeq = 1,
    sortBy = 'alphabetical',
    preserveExisting = true,
  } = params;
  const cleanCenter = (centerNo || 'U0000').trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'U0000';

  const sorted = [...candidates].sort((a, b) =>
    sortBy === 'admissionNo'
      ? a.admissionNo.localeCompare(b.admissionNo)
      : a.fullName.localeCompare(b.fullName)
  );

  const usedSeqs = new Set<number>();
  const kept = new Map<string, string>();

  if (preserveExisting) {
    sorted.forEach((stu) => {
      const existing = (stu.unebIndexNumber || '').trim().toUpperCase();
      if (existing.startsWith(`${cleanCenter}/`)) {
        const suffix = Number(existing.split('/')[1]);
        if (Number.isFinite(suffix) && suffix > 0 && !usedSeqs.has(suffix)) {
          usedSeqs.add(suffix);
          kept.set(stu.id, formatUnebIndexNumber(cleanCenter, suffix));
        }
      }
    });
  }

  let nextSeq = Math.max(1, Math.floor(Number(startSeq) || 1));

  return sorted.map((stu) => {
    const existingKept = kept.get(stu.id);
    if (existingKept) {
      return {
        studentId: stu.id,
        indexNumber: existingKept,
        centerNumber: cleanCenter,
        examLevel,
      };
    }
    while (usedSeqs.has(nextSeq)) {
      nextSeq++;
    }
    usedSeqs.add(nextSeq);
    const assigned = formatUnebIndexNumber(cleanCenter, nextSeq);
    nextSeq++;
    return {
      studentId: stu.id,
      indexNumber: assigned,
      centerNumber: cleanCenter,
      examLevel,
    };
  });
}

export function validateUnebCandidateRecord(
  student: Student,
  examLevel: UnebExamLevel
): {
  ready: boolean;
  hasLin: boolean;
  hasDob: boolean;
  hasIndex: boolean;
  hasCombo: boolean;
  missingFields: string[];
  warnings: string[];
} {
  const hasLin = Boolean(student.linNumber && student.linNumber.trim().length >= 4);
  const hasDob = Boolean(student.dateOfBirth && student.dateOfBirth.trim());
  const hasIndex = Boolean(student.unebIndexNumber && student.unebIndexNumber.trim());
  const hasCombo = examLevel !== 'UACE' || Boolean(student.combination && student.combination.trim());

  const missingFields: string[] = [];
  if (!hasIndex) missingFields.push('Index No.');
  if (!hasLin) missingFields.push('LIN');
  if (!hasDob) missingFields.push('DOB');
  if (!hasCombo) missingFields.push('Combination');

  const warnings: string[] = [];
  if (!student.parentPhone?.trim()) warnings.push('Guardian Phone');
  if (!student.photoUrl?.trim()) warnings.push('Passport Photo');

  return {
    ready: missingFields.length === 0,
    hasLin,
    hasDob,
    hasIndex,
    hasCombo,
    missingFields,
    warnings,
  };
}

export function exportUnebRegistrationCsv(params: {
  candidates: Student[];
  classes: SchoolClass[];
  examLevel: UnebExamLevel;
  centerNo: string;
}): string {
  const { candidates, classes, examLevel, centerNo } = params;
  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const headers = [
    'UNEB Exam',
    'Centre No',
    'Index Number',
    'LIN Number',
    'Admission No',
    'Candidate Name',
    'Gender',
    'Date of Birth',
    'Class',
    'Stream',
    'Combination',
    'Guardian Phone',
    'Verification Status',
    'Verified By',
    'Verified Date',
  ];

  const rows = candidates.map((stu) => [
    examLevel,
    stu.unebCenterNumber || centerNo,
    stu.unebIndexNumber || 'Unassigned',
    stu.linNumber || 'Missing LIN',
    stu.admissionNo,
    stu.fullName,
    stu.gender,
    stu.dateOfBirth || '',
    classMap.get(stu.classId) || stu.classId,
    stu.stream,
    stu.combination || (examLevel === 'UACE' ? 'Unassigned' : examLevel),
    stu.parentPhone,
    stu.unebVerificationStatus || 'Pending',
    stu.unebVerifiedBy || '',
    stu.unebVerifiedDate || '',
  ]);

  return [
    headers.join(','),
    ...rows.map((r) => r.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')),
  ].join('\n');
}

export function canRoleManageTimetable(role: UserRole): boolean {
  return role === 'dos';
}

export function canRoleManageTermSettings(role: UserRole): boolean {
  return role === 'admin';
}

export function getClassTeacherClasses(
  classes: SchoolClass[],
  teacherId?: string
): SchoolClass[] {
  if (!teacherId) return [];
  return classes.filter((c) => c.classTeacherId === teacherId);
}

export function getAttendanceClassesForRole(
  classes: SchoolClass[],
  role: UserRole,
  teacherId?: string
): SchoolClass[] {
  if (role === 'teacher') {
    return getClassTeacherClasses(classes, teacherId);
  }
  return classes;
}

export function getVisibleReportCardClassesForRole(
  classes: SchoolClass[],
  role: UserRole,
  teacherId?: string
): SchoolClass[] {
  if (role === 'teacher') {
    return getClassTeacherClasses(classes, teacherId);
  }
  return classes;
}

export function getVisibleReportCardStudentsForRole(
  students: Student[],
  classes: SchoolClass[],
  role: UserRole,
  teacherId?: string
): Student[] {
  if (role === 'teacher') {
    const allowedIds = new Set(getClassTeacherClasses(classes, teacherId).map((c) => c.id));
    return students.filter((s) => allowedIds.has(s.classId));
  }
  return students;
}

export function getApprovalQueueForRole<
  T extends { classId: string; status: string; date?: string }
>(
  exams: T[],
  classes: SchoolClass[],
  role: UserRole,
  teacherId?: string
): T[] {
  const scoped =
    role === 'teacher'
      ? (() => {
          const allowedIds = new Set(getClassTeacherClasses(classes, teacherId).map((c) => c.id));
          return exams.filter((e) => allowedIds.has(e.classId));
        })()
      : [...exams];

  const rankStatus = (status: string): number => {
    if (role === 'teacher') {
      if (status === 'Submitted') return 0;
      if (status === 'ClassTeacherVerified') return 1;
      if (status === 'Returned') return 2;
      if (status === 'Published' || status === 'Approved') return 3;
      return 4;
    }
    if (status === 'ClassTeacherVerified') return 0;
    if (status === 'Submitted') return 1;
    if (status === 'Returned') return 2;
    if (status === 'Published' || status === 'Approved') return 3;
    return 4;
  };

  return [...scoped].sort((a, b) => rankStatus(a.status) - rankStatus(b.status));
}

