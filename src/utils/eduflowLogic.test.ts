import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRADING_PRESETS,
  aggregateClassExamAverages,
  aggregateMonthlyCashflow,
  buildClassMarkSheet,
  calculateBursarFinancialProjection,
  calculateFeeStructureTotal,
  calculateGradeByLevel,
  calculateGradeForScore,
  calculatePayrollBreakdown,
  calculateSchoolFinancialReport,
  calculateTermPlanTotals,
  canRoleManageTermSettings,
  canRoleManageTimetable,
  canRoleViewFinancialReports,
  canRoleViewStudentFees,
  computeDynamicExamFinalMark,
  computeMarkTotal,
  computeNcdcCaScore,
  computeStudentPromotionPlan,
  computeTestComponentScore,
  DEFAULT_EXAM_TESTS,
  DEFAULT_LEVEL_GRADING_RULES,
  detectTimetableClashes,
  exportUnebCandidateCsv,
  exportUnebRegistrationCsv,
  filterClassesBySchoolMode,
  filterStudentsBySchoolMode,
  filterSubjectsBySchoolMode,
  findAllTimetableClashes,
  formatDateDMY,
  formatUGX,
  formatUnebIndexNumber,
  generateAllClassTimetables,
  generateBatchUnebIndexNumbers,
  generateClashFreeTimetable,
  generateQrMatrix,
  generateSchoolPayCode,
  getActiveLevelGroupsForMode,
  getActiveReportCardExamSet,
  getApprovalQueueForRole,
  getAttendanceClassesForRole,
  getClassTeacherClasses,
  getDefaultClassRoom,
  getNextClassId,
  getUnebCandidateClasses,
  getVisibleReportCardClassesForRole,
  getVisibleReportCardStudentsForRole,
  parseAndMatchBankStatementCsv,
  parseAoiCellScore,
  resolveExamTests,
  resolveSubjectAoiSlots,
  validateUnebCandidateRecord,
} from './eduflowLogic';
import { AoiAssessment, ExamSet, SchoolClass, Staff, Student, StudentMark, Subject, TimetableEntry } from '../types';
import {
  initialClasses,
  initialExams,
  initialStaff,
  initialStudents,
  initialSubjectAssignments,
  initialSubjects,
} from '../data/initialData';

test('formatUGX and formatDateDMY format Ugandan currency and dates accurately', () => {
  assert.equal(formatUGX(1170000), 'UGX 1,170,000');
  assert.equal(formatDateDMY('2026-12-09'), '09/12/2026');
});

test('computeMarkTotal and grading scale presets compute totals and grades properly', () => {
  const total = computeMarkTotal({ classwork: 24, midTerm: 16, endTerm: 42, state: 'present' });
  assert.equal(total, 82);
  const absentTotal = computeMarkTotal({ classwork: 24, midTerm: 16, endTerm: 42, state: 'absent' });
  assert.equal(absentTotal, null);

  const pleGrade = calculateGradeForScore(86, GRADING_PRESETS['primary-ple'].rules);
  assert.equal(pleGrade.label, 'D1');
  const ncdcGrade = calculateGradeForScore(72, GRADING_PRESETS['lower-secondary'].rules);
  assert.equal(ncdcGrade.label, 'B (Outstanding)');
});

test('calculatePayrollBreakdown computes 5% NSSF, PAYE, and positive net pay', () => {
  const pay = calculatePayrollBreakdown(2000000, 300000);
  assert.equal(pay.nssfDeduction, 100000);
  assert.ok(pay.payeeTax > 0);
  assert.equal(pay.netSalary, 2300000 - pay.nssfDeduction - pay.payeeTax);
});

test('detectTimetableClashes flags teacher, class, and room conflicts and auto-generator produces 0 clashes', () => {
  const existing: TimetableEntry[] = [
    {
      id: 't1',
      classId: 'c1',
      stream: 'East',
      day: 'Monday',
      period: 1,
      subjectId: 'sub1',
      teacherId: 'st1',
      room: 'S.1 East',
      timeSlot: '08:00 - 08:40',
    },
  ];
  const clashes = detectTimetableClashes(existing, {
    classId: 'c2',
    stream: 'West',
    day: 'Monday',
    period: 1,
    subjectId: 'sub2',
    teacherId: 'st1',
    room: 'S.1 East',
    timeSlot: '08:00 - 08:40',
  });
  assert.equal(clashes.length, 2);

  const cls: SchoolClass = { id: 'c2', name: 'Senior Two', levelGroup: 'O-Level', streams: ['West'], classTeacherId: 'st2' };
  const subjects: Subject[] = [
    { id: 'sub1', name: 'Math', code: 'MTH', category: 'Mandatory' },
    { id: 'sub2', name: 'English', code: 'ENG', category: 'Mandatory' },
  ];
  const staff: Staff[] = [
    {
      id: 'st1',
      staffNo: 'EMP/1',
      fullName: 'Teacher 1',
      role: 'Teacher',
      assignedRoles: ['teacher'],
      department: 'Math',
      phone: '0700',
      email: 't1@school.ug',
      basicSalary: 1500000,
      contractType: 'Permanent',
      status: 'Active',
    },
    {
      id: 'st2',
      staffNo: 'EMP/2',
      fullName: 'Teacher 2',
      role: 'Teacher',
      assignedRoles: ['teacher'],
      department: 'Eng',
      phone: '0701',
      email: 't2@school.ug',
      basicSalary: 1500000,
      contractType: 'Permanent',
      status: 'Active',
    },
  ];
  const generated = generateClashFreeTimetable(existing, cls, 'West', subjects, staff, []);
  const generatedForC2 = generated.filter((g) => g.classId === 'c2');
  assert.equal(generatedForC2.length, 30);
  const monP1 = generatedForC2.find((g) => g.day === 'Monday' && g.period === 1);
  assert.ok(monP1);
  assert.notEqual(monP1.teacherId, 'st1');
});

test('calculateTermPlanTotals computes projected income, outflow, and balance', () => {
  const totals = calculateTermPlanTotals({
    id: 'plan1',
    termLabel: 'Term 1, 2027',
    academicYear: 2027,
    startDate: '2027-02-01',
    endDate: '2027-04-30',
    classTargets: [
      { classId: 'c1', name: 'S.1 East', isSecondary: true, dayStudents: 10, boardingStudents: 10 },
    ],
    feePlan: { priDay: 850000, priBoarding: 1320000, secDay: 1170000, secBoarding: 1750000 },
    plannedBudgets: [{ category: 'Utilities', amount: 4000000 }],
    plannedSalaries: [{ staffId: 'st1', name: 'Staff 1', department: 'Admin', monthlySalary: 1000000 }],
  });
  assert.equal(totals.expectedIncome, 29200000);
  assert.equal(totals.termSalaries, 3000000);
  assert.equal(totals.totalOutflow, 7000000);
  assert.equal(totals.balance, 22200000);
});

test('generateQrMatrix produces deterministic 25x25 matrix', () => {
  const m1 = generateQrMatrix('EDUFLOW|GH-001|GH-STU-0001|VER-1');
  const m2 = generateQrMatrix('EDUFLOW|GH-001|GH-STU-0001|VER-1');
  assert.equal(m1.length, 25);
  assert.equal(m1[0].length, 25);
  assert.deepEqual(m1, m2);
});

test('aggregateClassExamAverages computes averages directly from live marks without fake fallbacks', () => {
  const classes: SchoolClass[] = [
    { id: 'c1', name: 'Senior One (S.1)', levelGroup: 'O-Level', streams: ['East'], classTeacherId: 'st1' },
    { id: 'c2', name: 'Senior Two (S.2)', levelGroup: 'O-Level', streams: ['East'], classTeacherId: 'st1' },
  ];
  const exams = [{ id: 'ex1', classId: 'c1' }];
  const marks = [
    { examId: 'ex1', classwork: 20, midTerm: 15, endTerm: 40, state: 'present' as const },
    { examId: 'ex1', classwork: 30, midTerm: 20, endTerm: 45, state: 'present' as const },
    { examId: 'ex1', classwork: 10, midTerm: 10, endTerm: 10, state: 'absent' as const },
  ];
  const res = aggregateClassExamAverages(classes, exams, marks);
  assert.equal(res[0].shortLabel, 'S.1');
  assert.equal(res[0].average, 85);
  assert.equal(res[0].entriesCount, 2);
  assert.equal(res[1].average, 0);
  assert.equal(res[1].entriesCount, 0);
});

test('aggregateMonthlyCashflow sums posted fees and expenses chronologically by month', () => {
  const fees = [
    { amount: 500000, date: '2026-10-05', status: 'Posted' },
    { amount: 250000, date: '2026-10-12', status: 'Pending' },
    { amount: 1200000, date: '2026-11-03', status: 'Posted' },
  ];
  const expenses = [
    { amount: 300000, date: '2026-10-15' },
    { amount: 400000, date: '2026-12-01' },
  ];
  const res = aggregateMonthlyCashflow(fees, expenses);
  assert.equal(res.length, 3);
  assert.deepEqual(res[0], {
    monthKey: '2026-10',
    label: 'Oct 2026',
    collected: 500000,
    spent: 300000,
    net: 200000,
  });
  assert.deepEqual(res[1], {
    monthKey: '2026-11',
    label: 'Nov 2026',
    collected: 1200000,
    spent: 0,
    net: 1200000,
  });
  assert.deepEqual(res[2], {
    monthKey: '2026-12',
    label: 'Dec 2026',
    collected: 0,
    spent: 400000,
    net: -400000,
  });
});

test('buildClassMarkSheet ranks students and computes subject averages and pass rate', () => {
  const classes: SchoolClass[] = [
    { id: 'c1', name: 'Senior 1 (S.1)', levelGroup: 'O-Level', streams: ['East'], classTeacherId: 'st1' },
  ];
  const subjects: Subject[] = [
    { id: 'sub1', name: 'Mathematics', code: 'MTH', category: 'Mandatory' },
    { id: 'sub2', name: 'Physics', code: 'PHY', category: 'Science' },
  ];
  const students = [
    { id: 's1', fullName: 'Amina', admissionNo: 'GH-1', classId: 'c1', stream: 'East' },
    { id: 's2', fullName: 'Brian', admissionNo: 'GH-2', classId: 'c1', stream: 'East' },
  ];
  const exams = [
    { id: 'e1', classId: 'c1', subjectId: 'sub1', status: 'Published' },
    { id: 'e2', classId: 'c1', subjectId: 'sub2', status: 'Published' },
  ];
  const marks = [
    { examId: 'e1', studentId: 's1', classwork: 26, midTerm: 18, endTerm: 44, state: 'present' as const }, // 88
    { examId: 'e2', studentId: 's1', classwork: 24, midTerm: 16, endTerm: 40, state: 'present' as const }, // 80 -> avg 84
    { examId: 'e1', studentId: 's2', classwork: 12, midTerm: 8, endTerm: 20, state: 'present' as const },  // 40
    { examId: 'e2', studentId: 's2', classwork: 14, midTerm: 10, endTerm: 22, state: 'present' as const }, // 46 -> avg 43
  ];
  const sheet = buildClassMarkSheet({
    students,
    classes,
    subjects,
    exams,
    marks,
    gradingRules: GRADING_PRESETS.custom.rules,
    classId: 'c1',
    passMark: 50,
  });
  assert.equal(sheet.rows.length, 2);
  assert.equal(sheet.rows[0].studentName, 'Amina');
  assert.equal(sheet.rows[0].rank, 1);
  assert.equal(sheet.rows[0].average, 84);
  assert.equal(sheet.rows[0].passed, true);
  assert.equal(sheet.rows[1].rank, 2);
  assert.equal(sheet.rows[1].passed, false);
  assert.equal(sheet.passRate, 50);
  assert.equal(sheet.subjectAverages[0].average, 64); // (88 + 40) / 2
});

test('calculateSchoolFinancialReport aggregates billing, cashflow, payroll, bills, and net balance', () => {
  const report = calculateSchoolFinancialReport({
    students: [
      { id: 's1', classId: 'c1', feesBilled: 1000000, feesBalance: 200000 },
      { id: 's2', classId: 'c1', feesBilled: 1000000, feesBalance: 0 },
    ],
    classes: [{ id: 'c1', name: 'Senior 1 (S.1)', levelGroup: 'O-Level', streams: ['East'], classTeacherId: 'st1' }],
    fees: [
      { amount: 800000, paymentMethod: 'Bank Deposit', status: 'Posted', classId: 'c1' },
      { amount: 1000000, paymentMethod: 'MTN MoMo', status: 'Posted', classId: 'c1' },
      { amount: 500000, paymentMethod: 'Cash', status: 'Voided', classId: 'c1' },
    ],
    expenses: [{ amount: 600000, category: 'Food & Catering' }],
    budgets: [{ category: 'Food & Catering', plannedAmount: 1000000 }],
    payslips: [{ basicSalary: 800000, allowances: 100000, nssfDeduction: 40000, payeeTax: 60000, netSalary: 800000 }],
    vendorBills: [{ amount: 300000, paidAmount: 100000, status: 'Unpaid' }],
    loans: [{ balance: 500000, status: 'Active' }],
  });
  assert.equal(report.totalBilled, 2000000);
  assert.equal(report.totalCollected, 1800000);
  assert.equal(report.totalOwed, 200000);
  assert.equal(report.collectionRate, 90);
  assert.equal(report.netOperatingCashflow, 1200000);
  assert.equal(report.grossPayroll, 900000);
  assert.equal(report.unpaidBillsTotal, 200000);
  assert.equal(report.activeLoansBalance, 500000);
  assert.equal(report.netPositionAfterPayrollAndBills, 100000); // 1.8M - (0.6M + 0.9M) - 0.2M
});

test('calculateGradeByLevel applies separate manual grading scales per Primary, O-Level, and A-Level', () => {
  const customRules = {
    ...DEFAULT_LEVEL_GRADING_RULES,
    Primary: [{ id: 'p-1', label: 'D1-Custom', minimum: 80, remark: 'Excellent Primary' }],
  };
  const pri = calculateGradeByLevel(82, 'Primary', customRules);
  assert.equal(pri.label, 'D1-Custom');
  const aLevel = calculateGradeByLevel(72, 'A-Level', customRules);
  assert.equal(aLevel.label, 'B');
});

test('calculateBursarFinancialProjection computes expected collections, shortfall risk, and net profit/loss', () => {
  const proj = calculateBursarFinancialProjection({
    students: [
      { id: 's1', classId: 'c1', feesBilled: 1000000, feesBalance: 0, status: 'Active' },
      { id: 's2', classId: 'c1', feesBilled: 1000000, feesBalance: 600000, status: 'Active' },
    ],
    expenses: [{ amount: 500000 }],
    payslips: [{ basicSalary: 600000, allowances: 100000 }],
    vendorBills: [{ amount: 200000, paidAmount: 0, status: 'Unpaid' }],
  });
  assert.equal(proj.totalExpectedToCollect, 2000000);
  assert.equal(proj.totalCollectedSoFar, 1400000);
  assert.equal(proj.totalBalanceOwed, 600000);
  assert.equal(proj.highRiskArrears, 600000);
  assert.equal(proj.predictedCollectionLoss, 210000); // 35% of 600,000
  assert.equal(proj.totalProjectedOutflow, 1400000); // 500k + 700k + 200k
  assert.equal(proj.expectedNetProfitOrLoss, 390000); // 2M - 210k - 1.4M
});

test('exportUnebCandidateCsv formats PLE/UCE/UACE candidate mark records accurately', () => {
  const csv = exportUnebCandidateCsv({
    students: [
      {
        id: 's1',
        admissionNo: 'GH-01',
        studentIdCode: 'ST-01',
        verificationCode: 'V1',
        linNumber: 'LIN-UG-001',
        fullName: 'Sharon Nantume',
        gender: 'Female',
        dateOfBirth: '2008-03-01',
        levelGroup: 'A-Level',
        classId: 'c-s5',
        stream: 'Science',
        combination: 'PCM/ICT',
        boardingStatus: 'Boarding',
        parentName: 'Parent',
        parentPhone: '0700',
        address: 'Kampala',
        feesBilled: 1950000,
        feesBalance: 0,
        status: 'Active',
        admissionDate: '2026-02-01',
      } as Student,
    ],
    classes: [{ id: 'c-s5', name: 'Senior 5 (S.5)', levelGroup: 'A-Level', streams: ['Science'], classTeacherId: 'st1' }],
    subjects: [{ id: 'sub-phy', name: 'Physics', code: 'PHY', category: 'Science' }],
    exams: [{ id: 'ex1', classId: 'c-s5', subjectId: 'sub-phy', status: 'Published' }],
    marks: [{ id: 'm1', examId: 'ex1', studentId: 's1', classwork: 26, midTerm: 17, endTerm: 40, state: 'present' }],
    levelGroup: 'A-Level',
    schoolCode: 'GH-001',
  });
  assert.ok(csv.includes('UACE'));
  assert.ok(csv.includes('LIN-UG-001'));
  assert.ok(csv.includes('PCM/ICT'));
  assert.ok(csv.includes('PHY:83'));
});

test('getDefaultClassRoom produces unique rooms across classes sharing Primary or Senior prefix', () => {
  const p6: SchoolClass = { id: 'c-p6', name: 'Primary 6 (P.6)', levelGroup: 'Primary', streams: ['East'], classTeacherId: 'st1' };
  const p7: SchoolClass = { id: 'c-p7', name: 'Primary 7 (P.7)', levelGroup: 'Primary', streams: ['East'], classTeacherId: 'st1' };
  const s1: SchoolClass = { id: 'c-s1', name: 'Senior 1 (S.1)', levelGroup: 'O-Level', streams: ['East'], classTeacherId: 'st1' };
  const s2: SchoolClass = { id: 'c-s2', name: 'Senior 2 (S.2)', levelGroup: 'O-Level', streams: ['East'], classTeacherId: 'st1' };
  assert.notEqual(getDefaultClassRoom(p6, 'East'), getDefaultClassRoom(p7, 'East'));
  assert.notEqual(getDefaultClassRoom(s1, 'East'), getDefaultClassRoom(s2, 'East'));
});

test('generateClashFreeTimetable produces a different layout per seed and zero teacher clashes across shared teachers', () => {
  const classes: SchoolClass[] = [
    { id: 'c-p6', name: 'Primary 6 (P.6)', levelGroup: 'Primary', streams: ['East'], classTeacherId: 'st-05' },
    { id: 'c-p7', name: 'Primary 7 (P.7)', levelGroup: 'Primary', streams: ['East'], classTeacherId: 'st-04' },
    { id: 'c-s1', name: 'Senior 1 (S.1)', levelGroup: 'O-Level', streams: ['East', 'West'], classTeacherId: 'st-04' },
    { id: 'c-s2', name: 'Senior 2 (S.2)', levelGroup: 'O-Level', streams: ['East'], classTeacherId: 'st-06' },
  ];
  const subjects: Subject[] = [
    { id: 'sub-math', name: 'Math', code: 'MTH', category: 'Mandatory', levels: ['Primary', 'O-Level'] },
    { id: 'sub-eng', name: 'English', code: 'ENG', category: 'Mandatory', levels: ['Primary', 'O-Level'] },
    { id: 'sub-phy', name: 'Physics', code: 'PHY', category: 'Science', levels: ['O-Level'] },
    { id: 'sub-sci', name: 'Science', code: 'SCI', category: 'Science', levels: ['Primary'] },
  ];
  const makeTeacher = (id: string, name: string): Staff => ({
    id,
    staffNo: id,
    fullName: name,
    role: 'Teacher',
    assignedRoles: ['teacher'],
    department: 'Academics',
    phone: '0700',
    email: `${id}@school.ug`,
    basicSalary: 1400000,
    contractType: 'Permanent',
    status: 'Active',
  });
  const staff: Staff[] = [
    makeTeacher('st-04', 'Teacher A'),
    makeTeacher('st-05', 'Teacher B'),
    makeTeacher('st-06', 'Teacher C'),
    makeTeacher('st-07', 'Teacher D'),
    makeTeacher('st-08', 'Teacher E'),
  ];
  const assignments = [
    { id: 'a1', classId: 'c-s1', stream: 'East', subjectId: 'sub-math', teacherId: 'st-04', periodsPerWeek: 6 },
    { id: 'a2', classId: 'c-s1', stream: 'East', subjectId: 'sub-eng', teacherId: 'st-05', periodsPerWeek: 6 },
    { id: 'a3', classId: 'c-s1', stream: 'East', subjectId: 'sub-phy', teacherId: 'st-06', periodsPerWeek: 6 },
    { id: 'a4', classId: 'c-s1', stream: 'East', subjectId: 'sub-sci', teacherId: 'st-07', periodsPerWeek: 6 },
    { id: 'a5', classId: 'c-p6', stream: 'East', subjectId: 'sub-math', teacherId: 'st-04', periodsPerWeek: 6 },
    { id: 'a6', classId: 'c-p6', stream: 'East', subjectId: 'sub-eng', teacherId: 'st-05', periodsPerWeek: 6 },
    { id: 'a7', classId: 'c-p6', stream: 'East', subjectId: 'sub-sci', teacherId: 'st-08', periodsPerWeek: 6 },
  ];

  // Whole-school generation must fill every stream with zero clashes
  const schoolTT1 = generateAllClassTimetables(classes, subjects, staff, assignments, 101);
  assert.equal(findAllTimetableClashes(schoolTT1).length, 0);
  // Every class & stream must have lessons scheduled (none blank due to room collision!)
  for (const cls of classes) {
    for (const stream of cls.streams) {
      const count = schoolTT1.filter((t) => t.classId === cls.id && t.stream === stream).length;
      assert.ok(count >= 12, `Expected lessons for ${cls.name} ${stream}, got ${count}`);
    }
  }

  // Pressing Auto-Generate again with a new seed produces a NEW arrangement with 0 clashes
  const s1Run1 = generateClashFreeTimetable(schoolTT1, classes[2], 'East', subjects, staff, assignments, 101);
  const s1Run2 = generateClashFreeTimetable(s1Run1, classes[2], 'East', subjects, staff, assignments, 202605);
  assert.equal(findAllTimetableClashes(s1Run1).length, 0);
  assert.equal(findAllTimetableClashes(s1Run2).length, 0);

  const signature = (tt: TimetableEntry[]) =>
    tt
      .filter((t) => t.classId === 'c-s1' && t.stream === 'East')
      .sort((a, b) => a.day.localeCompare(b.day) || a.period - b.period)
      .map((t) => `${t.day}:${t.period}:${t.subjectId}:${t.teacherId}`)
      .join('|');
  assert.notEqual(signature(s1Run1), signature(s1Run2));
});

test('canRoleViewStudentFees and canRoleViewFinancialReports hide fees from DOS and restrict access to Bursar/Head/Deputy/Admin', () => {
  assert.equal(canRoleViewStudentFees('dos'), false);
  assert.equal(canRoleViewStudentFees('teacher'), false);
  assert.equal(canRoleViewStudentFees('student'), false);
  assert.equal(canRoleViewStudentFees('bursar'), true);
  assert.equal(canRoleViewStudentFees('head_teacher'), true);
  assert.equal(canRoleViewStudentFees('deputy_head'), true);
  assert.equal(canRoleViewStudentFees('admin'), true);

  assert.equal(canRoleViewFinancialReports('dos'), false);
  assert.equal(canRoleViewFinancialReports('teacher'), false);
  assert.equal(canRoleViewFinancialReports('bursar'), true);
  assert.equal(canRoleViewFinancialReports('head_teacher'), true);
  assert.equal(canRoleViewFinancialReports('deputy_head'), true);
  assert.equal(canRoleViewFinancialReports('admin'), true);
});

test('school mode helpers filter levels, classes, students, and subjects without data loss', () => {
  assert.deepEqual(getActiveLevelGroupsForMode('primary'), ['Primary']);
  assert.deepEqual(getActiveLevelGroupsForMode('secondary'), ['O-Level', 'A-Level']);
  assert.deepEqual(getActiveLevelGroupsForMode('both'), ['Primary', 'O-Level', 'A-Level']);

  const classes: SchoolClass[] = [
    { id: 'c-p7', name: 'Primary 7 (P.7)', levelGroup: 'Primary', streams: ['East'], classTeacherId: 'st1' },
    { id: 'c-s1', name: 'Senior 1 (S.1)', levelGroup: 'O-Level', streams: ['East'], classTeacherId: 'st2' },
    { id: 'c-s5', name: 'Senior 5 (S.5)', levelGroup: 'A-Level', streams: ['Science'], classTeacherId: 'st3' },
  ];
  const students = [
    { id: 's1', classId: 'c-p7', levelGroup: 'Primary' },
    { id: 's2', classId: 'c-s1', levelGroup: 'O-Level' },
    { id: 's3', classId: 'c-s5', levelGroup: 'A-Level' },
  ] as Student[];
  const subjects: Subject[] = [
    { id: 'sub-sst', name: 'Social Studies', code: 'SST', category: 'Arts', levels: ['Primary'] },
    { id: 'sub-math', name: 'Mathematics', code: 'MTH', category: 'Mandatory', levels: ['Primary', 'O-Level', 'A-Level'] },
    { id: 'sub-phy', name: 'Physics', code: 'PHY', category: 'Science', levels: ['O-Level', 'A-Level'] },
  ];

  assert.deepEqual(filterClassesBySchoolMode(classes, 'primary').map((c) => c.id), ['c-p7']);
  assert.deepEqual(filterClassesBySchoolMode(classes, 'secondary').map((c) => c.id), ['c-s1', 'c-s5']);
  assert.deepEqual(filterClassesBySchoolMode(classes, 'both').map((c) => c.id), ['c-p7', 'c-s1', 'c-s5']);

  assert.deepEqual(filterStudentsBySchoolMode(students, classes, 'primary').map((s) => s.id), ['s1']);
  assert.deepEqual(filterStudentsBySchoolMode(students, classes, 'secondary').map((s) => s.id), ['s2', 's3']);
  assert.deepEqual(filterStudentsBySchoolMode(students, classes, 'both').map((s) => s.id), ['s1', 's2', 's3']);

  assert.deepEqual(filterSubjectsBySchoolMode(subjects, 'primary').map((s) => s.id), ['sub-sst', 'sub-math']);
  assert.deepEqual(filterSubjectsBySchoolMode(subjects, 'secondary').map((s) => s.id), ['sub-math', 'sub-phy']);
  assert.deepEqual(filterSubjectsBySchoolMode(subjects, 'both').map((s) => s.id), ['sub-sst', 'sub-math', 'sub-phy']);
});

test('generateAllClassTimetables fills all 9 default class streams with 30 lessons each, 0 clashes, and varies per seed', () => {
  const ttA = generateAllClassTimetables(
    initialClasses,
    initialSubjects,
    initialStaff,
    initialSubjectAssignments,
    501
  );
  const ttB = generateAllClassTimetables(
    initialClasses,
    initialSubjects,
    initialStaff,
    initialSubjectAssignments,
    709
  );
  assert.equal(findAllTimetableClashes(ttA).length, 0);
  assert.equal(findAllTimetableClashes(ttB).length, 0);
  for (const cls of initialClasses) {
    for (const stream of cls.streams) {
      assert.equal(
        ttA.filter((t) => t.classId === cls.id && t.stream === stream).length,
        30,
        `Expected 30 lessons for ${cls.name} ${stream}`
      );
      assert.equal(
        ttB.filter((t) => t.classId === cls.id && t.stream === stream).length,
        30,
        `Expected 30 lessons for ${cls.name} ${stream}`
      );
    }
  }
  const sig = (entries: TimetableEntry[]) =>
    entries
      .filter((e) => e.classId === 'c-s1' && e.stream === 'East')
      .sort((a, b) => a.day.localeCompare(b.day) || a.period - b.period)
      .map((e) => `${e.day}:${e.period}:${e.subjectId}:${e.teacherId}`)
      .join('|');
  assert.notEqual(sig(ttA), sig(ttB));
});

test('generateSchoolPayCode and calculateFeeStructureTotal produce deterministic PRNs and votehead totals', () => {
  const code1 = generateSchoolPayCode('GH-001', 'GH-2026-001');
  const code2 = generateSchoolPayCode('GH-001', 'GH-2026-001');
  const codeOther = generateSchoolPayCode('GH-001', 'GH-2026-002');
  assert.equal(code1, code2);
  assert.notEqual(code1, codeOther);
  assert.ok(code1.startsWith('SP-GH0-'));

  const total = calculateFeeStructureTotal({
    tuition: 880000,
    boardingFee: 550000,
    developmentFee: 160000,
    unebFee: 40000,
    uniformFee: 60000,
    medicalFee: 60000,
  });
  assert.equal(total, 1750000);
});

test('computeNcdcCaScore converts 1-3 AOI ratings into 20% NCDC continuous assessment', () => {
  assert.deepEqual(computeNcdcCaScore([]), { meanScore: 0, outOf20: 0, descriptor: 'Not Assessed' });
  const full = computeNcdcCaScore([3, 3]);
  assert.equal(full.meanScore, 3);
  assert.equal(full.outOf20, 20);
  assert.equal(full.descriptor, 'Outstanding');

  const mid = computeNcdcCaScore([2, 3, 1]);
  assert.equal(mid.meanScore, 2);
  assert.equal(mid.outOf20, 13.3);
  assert.equal(mid.descriptor, 'Moderate');
});

test('computeStudentPromotionPlan recommends Promote, Repeat, and Graduate correctly', () => {
  const classes: SchoolClass[] = [
    { id: 'c-p6', name: 'Primary 6 (P.6)', levelGroup: 'Primary', streams: ['East'], classTeacherId: 'st1' },
    { id: 'c-p7', name: 'Primary 7 (P.7)', levelGroup: 'Primary', streams: ['East'], classTeacherId: 'st1' },
    { id: 'c-s1', name: 'Senior 1 (S.1)', levelGroup: 'O-Level', streams: ['East'], classTeacherId: 'st2' },
    { id: 'c-s2', name: 'Senior 2 (S.2)', levelGroup: 'O-Level', streams: ['East'], classTeacherId: 'st2' },
  ];
  assert.equal(getNextClassId('c-s1', classes).nextClassId, 'c-s2');
  assert.equal(getNextClassId('c-p7', classes).isTerminal, true);

  const students = [
    { id: 's-pass', fullName: 'Amina', admissionNo: 'GH-1', classId: 'c-s1', status: 'Active' },
    { id: 's-fail', fullName: 'Isaac', admissionNo: 'GH-2', classId: 'c-s1', status: 'Active' },
    { id: 's-cand', fullName: 'Doreen', admissionNo: 'GH-3', classId: 'c-p7', status: 'Active' },
  ] as Student[];
  const exams = [
    { id: 'ex1', classId: 'c-s1', status: 'Published' },
    { id: 'ex2', classId: 'c-p7', status: 'Published' },
  ];
  const marks = [
    { examId: 'ex1', studentId: 's-pass', classwork: 25, midTerm: 15, endTerm: 40, state: 'present' as const },
    { examId: 'ex1', studentId: 's-fail', classwork: 10, midTerm: 8, endTerm: 20, state: 'present' as const },
    { examId: 'ex2', studentId: 's-cand', classwork: 20, midTerm: 15, endTerm: 35, state: 'present' as const },
  ];
  const plan = computeStudentPromotionPlan({ students, classes, exams, marks, passMark: 50 });
  assert.equal(plan.find((p) => p.studentId === 's-pass')?.decision, 'Promote');
  assert.equal(plan.find((p) => p.studentId === 's-pass')?.toClassId, 'c-s2');
  assert.equal(plan.find((p) => p.studentId === 's-fail')?.decision, 'Repeat');
  assert.equal(plan.find((p) => p.studentId === 's-cand')?.decision, 'Graduate');
});

test('parseAndMatchBankStatementCsv auto-matches Bank/MoMo CSV rows by admission number or SchoolPay PRN', () => {
  const spCode = generateSchoolPayCode('GH-001', 'GH-2026-001');
  const students = [
    {
      id: 'stu-01',
      admissionNo: 'GH-2026-001',
      studentIdCode: 'GH-STU-0001',
      schoolPayCode: spCode,
      fullName: 'Amina Nakato',
    },
    {
      id: 'stu-03',
      admissionNo: 'GH-2026-003',
      studentIdCode: 'GH-STU-0003',
      fullName: 'Chloe Achieng',
    },
  ] as Student[];

  const csv = [
    'Date,Channel,Reference,Payer,StudentRef,Amount',
    `2026-12-10,MTN MoMo,MOMO-99100,Grace Nakato,${spCode},250000`,
    '2026-12-10,Stanbic Bank,SB-88011,Rose Achieng,GH-2026-003,300000',
    '2026-12-10,Airtel Money,AIR-11223,Unknown Payer,GH-9999-000,100000',
  ].join('\n');

  const parsed = parseAndMatchBankStatementCsv(csv, students, 'GH-001');
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].matchStatus, 'Auto-Matched');
  assert.equal(parsed[0].matchedStudentId, 'stu-01');
  assert.equal(parsed[1].matchStatus, 'Auto-Matched');
  assert.equal(parsed[1].matchedStudentId, 'stu-03');
  assert.equal(parsed[2].matchStatus, 'Unmatched');
});

test('UNEB registration helpers filter candidate classes, generate sequential clash-free index numbers, validate, and export CSV', () => {
  const pleClasses = getUnebCandidateClasses(initialClasses, 'PLE');
  assert.deepEqual(pleClasses.map((c) => c.id), ['c-p7']);

  const uceClasses = getUnebCandidateClasses(initialClasses, 'UCE');
  assert.deepEqual(uceClasses.map((c) => c.id), ['c-s4']);

  const uaceClasses = getUnebCandidateClasses(initialClasses, 'UACE');
  assert.deepEqual(uaceClasses.map((c) => c.id), ['c-s5']);

  assert.equal(formatUnebIndexNumber('u0451', 7), 'U0451/007');
  assert.equal(formatUnebIndexNumber('000451', 12), '000451/012');

  const candidates = [
    {
      id: 's-b',
      admissionNo: 'GH-02',
      studentIdCode: 'ST-02',
      verificationCode: 'V2',
      fullName: 'Zara Namuli',
      gender: 'Female',
      dateOfBirth: '2009-01-10',
      classId: 'c-s4',
      stream: 'East',
      boardingStatus: 'Day',
      parentName: 'Parent',
      parentPhone: '+256700000001',
      address: 'Kampala',
      feesBilled: 0,
      feesBalance: 0,
      status: 'Active',
      admissionDate: '2023-02-01',
      unebIndexNumber: 'U0451/002',
    },
    {
      id: 's-a',
      admissionNo: 'GH-01',
      studentIdCode: 'ST-01',
      verificationCode: 'V1',
      fullName: 'Alpha Kigozi',
      gender: 'Male',
      dateOfBirth: '2009-04-12',
      classId: 'c-s4',
      stream: 'East',
      linNumber: 'LIN-UG-9991',
      boardingStatus: 'Day',
      parentName: 'Parent 2',
      parentPhone: '+256700000002',
      address: 'Kampala',
      feesBilled: 0,
      feesBalance: 0,
      status: 'Active',
      admissionDate: '2023-02-01',
    },
  ] as Student[];

  const batch = generateBatchUnebIndexNumbers({
    candidates,
    centerNo: 'U0451',
    examLevel: 'UCE',
    sortBy: 'alphabetical',
    preserveExisting: true,
  });
  assert.equal(batch[0].studentId, 's-a');
  assert.equal(batch[0].indexNumber, 'U0451/001');
  assert.equal(batch[1].studentId, 's-b');
  assert.equal(batch[1].indexNumber, 'U0451/002');

  const valBefore = validateUnebCandidateRecord(candidates[0], 'UCE');
  assert.equal(valBefore.ready, false);
  assert.ok(valBefore.missingFields.includes('LIN'));

  const readyStu = { ...candidates[1], unebIndexNumber: 'U0451/001' };
  assert.equal(validateUnebCandidateRecord(readyStu, 'UCE').ready, true);
  assert.equal(validateUnebCandidateRecord(readyStu, 'UACE').ready, false); // Missing Combination for UACE

  const csv = exportUnebRegistrationCsv({
    candidates: [readyStu],
    classes: initialClasses,
    examLevel: 'UCE',
    centerNo: 'U0451',
  });
  assert.ok(csv.includes('U0451/001'));
  assert.ok(csv.includes('LIN-UG-9991'));
  assert.ok(csv.includes('Alpha Kigozi'));
});

test('DOS custom exam tests + AOI combine cleanly into final marks and report card mark sheets', () => {
  assert.equal(resolveExamTests(undefined).length, DEFAULT_EXAM_TESTS.length);

  const customExamSet: ExamSet = {
    id: 'set-custom-t3',
    name: 'Term 3 Official Exam',
    term: 'Term 3, 2026',
    academicYear: 2026,
    targetLevel: 'O-Level',
    targetClassIds: ['c-s1'],
    date: '2026-11-30',
    createdBy: 'DOS',
    isReportCardExam: true,
    tests: [
      { id: 't-bot', name: 'BOT Quiz', kind: 'score', maxScore: 20, weightPct: 10 },
      { id: 't-mid', name: 'Mid-Term Exam', kind: 'score', maxScore: 50, weightPct: 30 },
      { id: 't-aoi', name: 'AOI Activities', kind: 'aoi', maxScore: 3, weightPct: 20 },
      { id: 't-eot', name: 'End of Term Paper', kind: 'score', maxScore: 100, weightPct: 40 },
    ],
  };

  const otherSet: ExamSet = {
    ...customExamSet,
    id: 'set-other',
    name: 'Practice Quiz',
    isReportCardExam: false,
  };
  assert.equal(getActiveReportCardExamSet([otherSet, customExamSet], 'Term 3, 2026')?.id, 'set-custom-t3');

  const aois: AoiAssessment[] = [
    {
      id: 'a1',
      studentId: 'stu-1',
      classId: 'c-s1',
      subjectId: 'sub-math',
      term: 'Term 3, 2026',
      academicYear: 2026,
      topicTitle: 'Topic 1',
      activityType: 'AOI',
      score: 3,
      assessedBy: 'Teacher',
      date: '2026-10-10',
    },
    {
      id: 'a2',
      studentId: 'stu-1',
      classId: 'c-s1',
      subjectId: 'sub-math',
      term: 'Term 3, 2026',
      academicYear: 2026,
      topicTitle: 'Topic 2',
      activityType: 'Project',
      score: 3,
      assessedBy: 'Teacher',
      date: '2026-11-01',
    },
  ];

  // BOT: 16/20 -> 8/10, Mid: 40/50 -> 24/30, AOI: 3/3 -> 20/20, EOT: 75/100 -> 30/40 => Total = 82%
  const mark: StudentMark = {
    id: 'mk-dyn-1',
    examId: 'ex-dyn-1',
    studentId: 'stu-1',
    classwork: null,
    midTerm: null,
    endTerm: null,
    testScores: {
      't-bot': 16,
      't-mid': 40,
      't-eot': 75,
    },
    state: 'present',
  };

  const aoiBreakdown = computeTestComponentScore({
    test: customExamSet.tests![2],
    mark,
    aoiAssessments: aois,
    studentId: 'stu-1',
    subjectId: 'sub-math',
    term: 'Term 3, 2026',
    examSetId: customExamSet.id,
  });
  assert.equal(aoiBreakdown.weightedScore, 20);
  assert.equal(aoiBreakdown.isComplete, true);

  const dyn = computeDynamicExamFinalMark({
    examSet: customExamSet,
    mark,
    aoiAssessments: aois,
    studentId: 'stu-1',
    subjectId: 'sub-math',
    term: 'Term 3, 2026',
  });
  assert.equal(dyn.isComplete, true);
  assert.equal(dyn.finalScore, 82);
  assert.equal(
    computeMarkTotal(mark, {
      examSet: customExamSet,
      aoiAssessments: aois,
      studentId: 'stu-1',
      subjectId: 'sub-math',
      term: 'Term 3, 2026',
    }),
    82
  );

  // Incomplete test marks should return null finalScore until all active tests have marks
  const incompleteMark: StudentMark = {
    ...mark,
    testScores: { 't-bot': 16, 't-mid': 40 },
  };
  assert.equal(
    computeDynamicExamFinalMark({
      examSet: customExamSet,
      mark: incompleteMark,
      aoiAssessments: aois,
      studentId: 'stu-1',
      subjectId: 'sub-math',
      term: 'Term 3, 2026',
    }).finalScore,
    null
  );

  // Non-100% weights normalize cleanly: only t-bot (10) + t-mid (30) when AOI & EOT are excused
  const excusedMark: StudentMark = {
    ...mark,
    testStates: { 't-aoi': 'exempt', 't-eot': 'exempt' },
  };
  // Weighted: 8 + 24 = 32 out of weight 40 => 32/40 * 100 = 80%
  assert.equal(
    computeDynamicExamFinalMark({
      examSet: customExamSet,
      mark: excusedMark,
      aoiAssessments: aois,
      studentId: 'stu-1',
      subjectId: 'sub-math',
      term: 'Term 3, 2026',
    }).finalScore,
    80
  );

  // buildClassMarkSheet uses examSet + AOI automatically
  const sheet = buildClassMarkSheet({
    students: [{ id: 'stu-1', fullName: 'Amina', admissionNo: 'A1', classId: 'c-s1', stream: 'East' }],
    classes: initialClasses.slice(0, 3),
    subjects: [{ id: 'sub-math', code: 'MTH', name: 'Mathematics', category: 'Mandatory' }],
    exams: [{ id: 'ex-dyn-1', classId: 'c-s1', subjectId: 'sub-math', status: 'Published', examSetId: customExamSet.id, term: 'Term 3, 2026' }],
    marks: [mark],
    gradingRules: GRADING_PRESETS['lower-secondary'].rules,
    classId: 'c-s1',
    examSets: [customExamSet],
    aoiAssessments: aois,
    examSetId: customExamSet.id,
  });
  assert.equal(sheet.rows[0].cells['sub-math'].total, 82);
  assert.equal(sheet.rows[0].average, 82);
});

test('DOS-only timetable, Admin-only term settings, and Class Teacher scoping helpers enforce exact role boundaries', () => {
  assert.equal(canRoleManageTimetable('dos'), true);
  assert.equal(canRoleManageTimetable('head_teacher'), false);
  assert.equal(canRoleManageTimetable('deputy_head'), false);
  assert.equal(canRoleManageTimetable('admin'), false);
  assert.equal(canRoleManageTimetable('teacher'), false);

  assert.equal(canRoleManageTermSettings('admin'), true);
  assert.equal(canRoleManageTermSettings('deputy_head'), false);
  assert.equal(canRoleManageTermSettings('dos'), false);
  assert.equal(canRoleManageTermSettings('head_teacher'), false);

  // st-04 is Class Teacher of c-p7 and c-s1 ONLY (not c-p6 or c-s5)
  const st04Classes = getClassTeacherClasses(initialClasses, 'st-04');
  assert.deepEqual(st04Classes.map((c) => c.id), ['c-p7', 'c-s1']);

  assert.deepEqual(
    getAttendanceClassesForRole(initialClasses, 'teacher', 'st-04').map((c) => c.id),
    ['c-p7', 'c-s1']
  );
  assert.equal(getAttendanceClassesForRole(initialClasses, 'deputy_head').length, initialClasses.length);

  assert.deepEqual(
    getVisibleReportCardClassesForRole(initialClasses, 'teacher', 'st-04').map((c) => c.id),
    ['c-p7', 'c-s1']
  );
  const visibleStudents = getVisibleReportCardStudentsForRole(
    initialStudents,
    initialClasses,
    'teacher',
    'st-04'
  );
  assert.ok(visibleStudents.length > 0);
  assert.ok(visibleStudents.every((s) => s.classId === 'c-p7' || s.classId === 'c-s1'));

  const teacherQueue = getApprovalQueueForRole(initialExams, initialClasses, 'teacher', 'st-04');
  assert.ok(teacherQueue.every((e) => e.classId === 'c-p7' || e.classId === 'c-s1'));
  // Submitted exams are ranked first for the Class Teacher
  assert.equal(teacherQueue[0].status, 'Submitted');
});

test('Excel-style NCDC AOI helpers resolve 3 consistent columns, parse decimal 0-3 scores, and compute AOI /20 accurately', () => {
  // Decimal NCDC AOI scores compute accurate mean and outOf20 values
  const dec = computeNcdcCaScore([2.4, 2.6, 2.5]);
  assert.equal(dec.meanScore, 2.5);
  assert.equal(dec.outOf20, 16.7);
  assert.equal(dec.descriptor, 'Outstanding');

  const zeroBoundary = computeNcdcCaScore([0, 3]);
  assert.equal(zeroBoundary.meanScore, 1.5);
  assert.equal(zeroBoundary.outOf20, 10);
  assert.equal(zeroBoundary.descriptor, 'Moderate');

  assert.deepEqual(computeNcdcCaScore([]), { meanScore: 0, outOf20: 0, descriptor: 'Not Assessed' });

  // parseAoiCellScore validates blanks, decimals, out-of-range clamping, and invalid strings
  assert.deepEqual(parseAoiCellScore(''), { valid: true, value: null });
  assert.deepEqual(parseAoiCellScore('  2.45 '), { valid: true, value: 2.5 });
  assert.deepEqual(parseAoiCellScore('-1'), { valid: true, value: 0, warning: 'Min 0' });
  assert.deepEqual(parseAoiCellScore('3.5'), { valid: true, value: 3, warning: 'Max 3' });
  assert.equal(parseAoiCellScore('abc').valid, false);

  // resolveSubjectAoiSlots extracts existing topics in chronological date order and pads to 3 slots
  const sampleAois: AoiAssessment[] = [
    {
      id: 'a-late',
      studentId: 'stu-3',
      classId: 'c-s1',
      subjectId: 'sub-math',
      term: 'Term 3, 2026',
      academicYear: 2026,
      topicTitle: 'Geometry Mapping Project',
      activityType: 'Project',
      score: 2.5,
      assessedBy: 'Teacher',
      date: '2026-11-04',
    },
    {
      id: 'a-1',
      studentId: 'stu-1',
      classId: 'c-s1',
      subjectId: 'sub-math',
      term: 'Term 3, 2026',
      academicYear: 2026,
      topicTitle: 'Linear Equations & Budget',
      activityType: 'AOI',
      score: 2.5,
      assessedBy: 'Teacher',
      date: '2026-10-12',
    },
    {
      id: 'a-2',
      studentId: 'stu-2',
      classId: 'c-s1',
      subjectId: 'sub-math',
      term: 'Term 3, 2026',
      academicYear: 2026,
      topicTitle: 'linear equations & budget', // case duplicate should dedupe cleanly
      activityType: 'AOI',
      score: 2,
      assessedBy: 'Teacher',
      date: '2026-10-12',
    },
  ];
  const slots = resolveSubjectAoiSlots(sampleAois, 'c-s1', 'sub-math', 'Term 3, 2026');
  assert.equal(slots.length, 3);
  assert.equal(slots[0].shortLabel, 'AOI 1');
  assert.equal(slots[0].topicTitle, 'Linear Equations & Budget');
  assert.equal(slots[1].shortLabel, 'AOI 2');
  assert.equal(slots[1].topicTitle, 'Geometry Mapping Project');
  assert.equal(slots[2].shortLabel, 'AOI 3');
  assert.equal(slots[2].topicTitle, 'Activity 3');
});

