import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  Eye,
  Lock,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  AoiAssessment,
  AppSettings,
  AuditEntry,
  Exam,
  ExamSet,
  ExamTestComponent,
  GradingRule,
  ReportCommentRecord,
  SchoolClass,
  SchoolLevelGroup,
  Staff,
  Student,
  StudentAttendanceRow,
  StudentMark,
  Subject,
  SubjectAssignment,
  UserRole,
} from '../types';
import {
  DEFAULT_LEVEL_GRADING_RULES,
  GRADING_PRESETS,
  calculateGradeByLevel,
  computeDynamicExamFinalMark,
  computeMarkTotal,
  computeTestComponentScore,
  exportUnebCandidateCsv,
  formatDateDMY,
  getActiveLevelGroupsForMode,
  getActiveReportCardExamSet,
  getApprovalQueueForRole,
  getClassTeacherClasses,
  getVisibleReportCardClassesForRole,
  getVisibleReportCardStudentsForRole,
  resolveExamTests,
} from '../utils/eduflowLogic';
import { DosExamManager } from './DosExamManager';
import { ReportCardView } from './ReportCardView';
import { TeacherMarksGradebook } from './TeacherMarksGradebook';
import { UnebRegistrationPanel } from './UnebRegistrationPanel';

interface ExamsModuleProps {
  userRole: UserRole;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  classes: SchoolClass[];
  subjects: Subject[];
  staff: Staff[];
  assignments: SubjectAssignment[];
  attendance: StudentAttendanceRow[];
  exams: Exam[];
  setExams: React.Dispatch<React.SetStateAction<Exam[]>>;
  examSets: ExamSet[];
  setExamSets: React.Dispatch<React.SetStateAction<ExamSet[]>>;
  marks: StudentMark[];
  setMarks: React.Dispatch<React.SetStateAction<StudentMark[]>>;
  aoiAssessments: AoiAssessment[];
  setAoiAssessments: React.Dispatch<React.SetStateAction<AoiAssessment[]>>;
  gradingRules: GradingRule[];
  setGradingRules: React.Dispatch<React.SetStateAction<GradingRule[]>>;
  reportComments: ReportCommentRecord[];
  onSaveReportComment: (record: ReportCommentRecord) => void;
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  onAddAudit: (action: string, details: string, category?: AuditEntry['category']) => void;
  onToast: (msg: string) => void;
  initialSubTab?: 'entry' | 'aoi' | 'approval' | 'report' | 'grading' | 'uneb_reg' | 'uneb';
  subTabTrigger?: number;
  darkMode: boolean;
}

export const ExamsModule: React.FC<ExamsModuleProps> = ({
  userRole,
  students,
  setStudents,
  classes,
  subjects,
  staff,
  assignments,
  attendance,
  exams,
  setExams,
  examSets,
  setExamSets,
  marks,
  setMarks,
  aoiAssessments,
  setAoiAssessments,
  gradingRules,
  setGradingRules,
  reportComments,
  onSaveReportComment,
  settings,
  setSettings,
  onAddAudit,
  onToast,
  initialSubTab,
  subTabTrigger,
  darkMode,
}) => {
  const isStudentOrParent = userRole === 'student' || userRole === 'parent';
  const isDOS = userRole === 'dos' || userRole === 'admin';
  const canApproveFinal = isDOS || userRole === 'head_teacher';
  const canManageUnebReg = isDOS || userRole === 'head_teacher' || userRole === 'deputy_head';
  const canEnterMarks = userRole === 'teacher' || isDOS;
  const canEditGrading = isDOS;
  const activeLevelGroups = useMemo(
    () => getActiveLevelGroupsForMode(settings.schoolMode),
    [settings.schoolMode]
  );

  const [subTab, setSubTab] = useState<'entry' | 'aoi' | 'approval' | 'report' | 'grading' | 'uneb_reg' | 'uneb'>(
    initialSubTab === 'aoi'
      ? 'entry'
      : initialSubTab || (isStudentOrParent ? 'report' : canEnterMarks ? 'entry' : 'approval')
  );

  const activeTeacherId = settings.activeTeacherId || 'st-04';
  const activeTeacherObj = staff.find((s) => s.id === activeTeacherId);
  const teacherAssignments = useMemo(
    () => assignments.filter((a) => a.teacherId === activeTeacherId),
    [assignments, activeTeacherId]
  );

  // Allowed classes & subjects for Teacher vs DOS
  const allowedClasses = useMemo(() => {
    if (userRole !== 'teacher') return classes;
    const clsIds = new Set(teacherAssignments.map((a) => a.classId));
    return classes.filter((c) => clsIds.has(c.id));
  }, [userRole, classes, teacherAssignments]);

  const [selectedSetId, setSelectedSetId] = useState<string>(
    () => getActiveReportCardExamSet(examSets, settings.currentTerm)?.id || examSets[0]?.id || 'set-eot-t3'
  );
  const activeExamSet = useMemo(
    () => examSets.find((s) => s.id === selectedSetId) || examSets[0],
    [examSets, selectedSetId]
  );
  const activeExamTests = useMemo(() => resolveExamTests(activeExamSet), [activeExamSet]);
  const [selectedTestId, setSelectedTestId] = useState<string>(() => {
    if (initialSubTab === 'aoi') {
      return activeExamTests.find((t) => t.kind === 'aoi')?.id || '__ALL__';
    }
    return '__ALL__';
  });

  useEffect(() => {
    if (initialSubTab) {
      if ((initialSubTab === 'entry' || initialSubTab === 'aoi') && !canEnterMarks) return;
      if (initialSubTab === 'grading' && !canEditGrading) return;
      if (initialSubTab === 'uneb_reg' && !canManageUnebReg) return;
      if (initialSubTab === 'uneb' && !isDOS) return;
      if (initialSubTab === 'aoi') {
        setSubTab('entry');
        const firstAoi = activeExamTests.find((t) => t.kind === 'aoi');
        setSelectedTestId(firstAoi ? firstAoi.id : '__ALL__');
      } else {
        setSubTab(initialSubTab);
      }
    }
  }, [initialSubTab, subTabTrigger, canEnterMarks, canEditGrading, canManageUnebReg, isDOS, activeExamTests]);

  useEffect(() => {
    if (
      selectedTestId !== '__ALL__' &&
      activeExamTests.length > 0 &&
      !activeExamTests.some((t) => t.id === selectedTestId)
    ) {
      setSelectedTestId('__ALL__');
    }
  }, [activeExamTests, selectedTestId]);

  const selectedTest = useMemo(
    () =>
      selectedTestId === '__ALL__'
        ? null
        : activeExamTests.find((t) => t.id === selectedTestId) || null,
    [activeExamTests, selectedTestId]
  );

  const [selectedClassId, setSelectedClassId] = useState<string>(
    allowedClasses.find((c) => c.levelGroup === 'O-Level')?.id ||
      allowedClasses[0]?.id ||
      classes[0]?.id ||
      'c-s1'
  );

  useEffect(() => {
    if (allowedClasses.length > 0 && !allowedClasses.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(allowedClasses[0].id);
    }
  }, [allowedClasses, selectedClassId]);

  const allowedSubjectsForClass = useMemo(() => {
    if (userRole !== 'teacher') return subjects;
    const subIds = new Set(
      teacherAssignments.filter((a) => a.classId === selectedClassId).map((a) => a.subjectId)
    );
    return subjects.filter((s) => subIds.has(s.id));
  }, [userRole, subjects, teacherAssignments, selectedClassId]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    allowedSubjectsForClass[0]?.id || subjects[0]?.id || 'sub-math'
  );

  useEffect(() => {
    if (
      allowedSubjectsForClass.length > 0 &&
      !allowedSubjectsForClass.some((s) => s.id === selectedSubjectId)
    ) {
      setSelectedSubjectId(allowedSubjectsForClass[0].id);
    }
  }, [allowedSubjectsForClass, selectedSubjectId]);

  const matchingExams = useMemo(() => {
    return exams.filter((e) => {
      if (e.classId !== selectedClassId || e.subjectId !== selectedSubjectId) return false;
      if (selectedSetId && e.examSetId && e.examSetId !== selectedSetId) return false;
      return true;
    });
  }, [exams, selectedClassId, selectedSubjectId, selectedSetId]);

  const [selectedExamId, setSelectedExamId] = useState(exams[0]?.id || 'ex-s1-math');
  const activeExam = matchingExams.find((e) => e.id === selectedExamId) || matchingExams[0] || null;

  // Approval / Verification Drawer & Return Reason
  const [returnReason, setReturnReason] = useState('');
  const [reviewingExamId, setReviewingExamId] = useState<string | null>(null);

  // Report Card Student & Batch Class Print (strictly scoped for teachers to their Class Teacher class(es))
  const reportVisibleClasses = useMemo(
    () => getVisibleReportCardClassesForRole(classes, userRole, activeTeacherId),
    [classes, userRole, activeTeacherId]
  );
  const reportVisibleStudents = useMemo(
    () => getVisibleReportCardStudentsForRole(students, classes, userRole, activeTeacherId),
    [students, classes, userRole, activeTeacherId]
  );
  const [reportStudentId, setReportStudentId] = useState(
    settings.activeStudentId || reportVisibleStudents[0]?.id || students[0]?.id
  );
  useEffect(() => {
    if (userRole === 'teacher') {
      if (
        reportVisibleStudents.length > 0 &&
        !reportVisibleStudents.some((s) => s.id === reportStudentId)
      ) {
        setReportStudentId(reportVisibleStudents[0].id);
      }
    } else if (
      reportVisibleStudents.length > 0 &&
      !reportVisibleStudents.some((s) => s.id === reportStudentId)
    ) {
      setReportStudentId(reportVisibleStudents[0].id);
    }
  }, [userRole, reportVisibleStudents, reportStudentId]);

  const activeReportStudentId =
    userRole === 'student' || userRole === 'parent' ? settings.activeStudentId : reportStudentId;
  const reportStudent =
    userRole === 'student' || userRole === 'parent'
      ? students.find((s) => s.id === activeReportStudentId) || students[0]
      : reportVisibleStudents.find((s) => s.id === activeReportStudentId) ||
        reportVisibleStudents[0] ||
        null;

  const [batchPrintClassId, setBatchPrintClassId] = useState<string>(
    reportVisibleClasses[0]?.id || classes[0]?.id || 'c-s1'
  );
  useEffect(() => {
    if (
      reportVisibleClasses.length > 0 &&
      !reportVisibleClasses.some((c) => c.id === batchPrintClassId)
    ) {
      setBatchPrintClassId(reportVisibleClasses[0].id);
    }
  }, [reportVisibleClasses, batchPrintClassId]);

  const [showBatchPrintModal, setShowBatchPrintModal] = useState(false);

  // NCDC Lower Secondary AOI (1-3) state
  const [aoiTopic, setAoiTopic] = useState('Activity 1');
  const [aoiActivityType, setAoiActivityType] = useState<AoiAssessment['activityType']>('AOI');

  // UNEB Level Selector
  const [unebLevel, setUnebLevel] = useState<SchoolLevelGroup>(
    activeLevelGroups.includes('O-Level') ? 'O-Level' : activeLevelGroups[0]
  );

  // DOS Manual Per-Level Grading Editor State
  const [gradingLevelTab, setGradingLevelTab] = useState<SchoolLevelGroup>(activeLevelGroups[0]);
  const [newBandLabel, setNewBandLabel] = useState('');
  const [newBandMin, setNewBandMin] = useState('50');
  const [newBandRemark, setNewBandRemark] = useState('');

  useEffect(() => {
    if (!activeLevelGroups.includes(unebLevel)) {
      setUnebLevel(activeLevelGroups[0]);
    }
    if (!activeLevelGroups.includes(gradingLevelTab)) {
      setGradingLevelTab(activeLevelGroups[0]);
    }
  }, [activeLevelGroups, unebLevel, gradingLevelTab]);

  const levelRulesMap = settings.levelGradingRules || DEFAULT_LEVEL_GRADING_RULES;

  const classStudents = useMemo(
    () =>
      students.filter(
        (s) => s.status === 'Active' && s.classId === (activeExam?.classId || selectedClassId)
      ),
    [students, activeExam, selectedClassId]
  );

  const myClassTeacherClasses = useMemo(
    () => getClassTeacherClasses(classes, activeTeacherId),
    [classes, activeTeacherId]
  );
  const myClassTeacherClassIds = useMemo(
    () => new Set(myClassTeacherClasses.map((c) => c.id)),
    [myClassTeacherClasses]
  );
  const approvalExams = useMemo(
    () => getApprovalQueueForRole(exams, classes, userRole, activeTeacherId),
    [exams, classes, userRole, activeTeacherId]
  );

  const marksLockedForTeacher = userRole === 'teacher' && !settings.marksEntryOpen;

  const formatExamStatusSimple = (status: Exam['status']) => {
    switch (status) {
      case 'Draft':
        return 'Not Sent Yet';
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
        return status;
    }
  };

  const ensureActiveExam = (): Exam | null => {
    if (activeExam) return activeExam;
    const activeSet = examSets.find((s) => s.id === selectedSetId) || examSets[0];
    const cls = classes.find((c) => c.id === selectedClassId);
    const sub = subjects.find((s) => s.id === selectedSubjectId);
    if (!cls || !sub) return null;
    const created: Exam = {
      id: `ex-${Date.now()}-${cls.id}-${sub.id}`,
      name: `${activeSet?.name || 'Assessment'} — ${sub.code}`,
      examSetId: activeSet?.id,
      examSetName: activeSet?.name,
      term: activeSet?.term || settings.currentTerm,
      academicYear: settings.academicYear,
      classId: cls.id,
      subjectId: sub.id,
      date: activeSet?.date || new Date().toISOString().split('T')[0],
      status: 'Draft',
      teacherId: activeTeacherId,
    };
    setExams((prev) => {
      const alreadyExists = prev.some(
        (e) =>
          e.classId === cls.id &&
          e.subjectId === sub.id &&
          (!activeSet?.id || !e.examSetId || e.examSetId === activeSet.id)
      );
      return alreadyExists ? prev : [created, ...prev];
    });
    setSelectedExamId(created.id);
    return created;
  };

  const upsertTestScore = (
    studentId: string,
    test: ExamTestComponent,
    value: number | null,
    explicitExamId?: string
  ) => {
    if (marksLockedForTeacher) return;
    const targetExamId = explicitExamId || activeExam?.id || ensureActiveExam()?.id;
    if (!targetExamId) return;
    setMarks((prev) => {
      const idx = prev.findIndex((m) => m.examId === targetExamId && m.studentId === studentId);
      if (idx >= 0) {
        const current = prev[idx];
        const nextScores = { ...(current.testScores || {}), [test.id]: value };
        const nextRow: StudentMark = {
          ...current,
          testScores: nextScores,
          ...(test.legacyField ? { [test.legacyField]: value } : {}),
        };
        const next = [...prev];
        next[idx] = nextRow;
        return next;
      }
      return [
        ...prev,
        {
          id: `mk-${Date.now()}-${studentId}`,
          examId: targetExamId,
          studentId,
          classwork: test.legacyField === 'classwork' ? value : null,
          midTerm: test.legacyField === 'midTerm' ? value : null,
          endTerm: test.legacyField === 'endTerm' ? value : null,
          testScores: { [test.id]: value },
          state: 'present',
        },
      ];
    });
  };

  const upsertTestState = (
    studentId: string,
    testId: string | 'ALL',
    nextState: StudentMark['state'],
    explicitExamId?: string
  ) => {
    if (marksLockedForTeacher) return;
    const targetExamId = explicitExamId || activeExam?.id || ensureActiveExam()?.id;
    if (!targetExamId) return;
    setMarks((prev) => {
      const idx = prev.findIndex((m) => m.examId === targetExamId && m.studentId === studentId);
      if (idx >= 0) {
        const current = prev[idx];
        const next = [...prev];
        if (testId === 'ALL') {
          next[idx] = { ...current, state: nextState };
        } else {
          next[idx] = {
            ...current,
            state: nextState === 'present' ? 'present' : current.state,
            testStates: { ...(current.testStates || {}), [testId]: nextState },
          };
        }
        return next;
      }
      return [
        ...prev,
        {
          id: `mk-${Date.now()}-${studentId}`,
          examId: targetExamId,
          studentId,
          classwork: null,
          midTerm: null,
          endTerm: null,
          testScores: {},
          ...(testId === 'ALL'
            ? { state: nextState }
            : { state: 'present', testStates: { [testId]: nextState } }),
        },
      ];
    });
  };

  const handleRateAoiScore = (stuId: string, rating: 1 | 2 | 3) => {
    if (marksLockedForTeacher) return;
    const targetClassId = activeExam?.classId || selectedClassId;
    const targetSubjectId = activeExam?.subjectId || selectedSubjectId;
    const termMatch = activeExam?.term || activeExamSet?.term || settings.currentTerm;
    const cleanTopicName = aoiTopic.trim() || 'Activity 1: Class Topic';
    const existing = aoiAssessments.find(
      (a) =>
        a.studentId === stuId &&
        a.subjectId === targetSubjectId &&
        a.term === termMatch &&
        a.topicTitle.toLowerCase() === cleanTopicName.toLowerCase()
    );
    if (existing) {
      setAoiAssessments((prev) =>
        prev.map((a) =>
          a.id === existing.id ? { ...a, score: rating, activityType: aoiActivityType } : a
        )
      );
    } else {
      setAoiAssessments((prev) => [
        {
          id: `aoi-${Date.now()}-${stuId}`,
          studentId: stuId,
          subjectId: targetSubjectId,
          classId: targetClassId,
          term: termMatch,
          academicYear: settings.academicYear,
          topicTitle: cleanTopicName,
          activityType: aoiActivityType,
          score: rating,
          assessedBy: activeTeacherObj?.fullName || 'Subject Teacher',
          date: new Date().toISOString().split('T')[0],
        },
        ...prev,
      ]);
    }
    const stuName = classStudents.find((s) => s.id === stuId)?.fullName || 'Student';
    const label = rating === 3 ? '3 (Very Good)' : rating === 2 ? '2 (Good)' : '1 (Needs Help)';
    onToast(`Saved AOI ${label} for ${stuName}`);
  };

  const handleRemoveAoiScore = (aoiId: string, stuName: string) => {
    if (marksLockedForTeacher) return;
    setAoiAssessments((prev) => prev.filter((x) => x.id !== aoiId));
    onToast(`Removed activity score for ${stuName}`);
  };

  const handleUpsertAoiCell = (
    stuId: string,
    topicTitle: string,
    score: number | null
  ) => {
    if (marksLockedForTeacher) return;
    const targetClassId = activeExam?.classId || selectedClassId;
    const targetSubjectId = activeExam?.subjectId || selectedSubjectId;
    const termMatch = activeExam?.term || activeExamSet?.term || settings.currentTerm;
    const cleanTopic = topicTitle.trim() || 'Activity 1';

    setAoiAssessments((prev) => {
      const existingIdx = prev.findIndex(
        (a) =>
          a.studentId === stuId &&
          a.subjectId === targetSubjectId &&
          a.term === termMatch &&
          a.topicTitle.toLowerCase() === cleanTopic.toLowerCase()
      );
      if (score === null) {
        if (existingIdx < 0) return prev;
        return prev.filter((_, i) => i !== existingIdx);
      }
      const cleanScore = Math.max(0, Math.min(3, Math.round(score * 10) / 10));
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = { ...next[existingIdx], score: cleanScore };
        return next;
      }
      return [
        ...prev,
        {
          id: `aoi-${Date.now()}-${stuId}-${Math.random().toString(36).slice(2, 5)}`,
          studentId: stuId,
          subjectId: targetSubjectId,
          classId: targetClassId,
          term: termMatch,
          academicYear: settings.academicYear,
          topicTitle: cleanTopic,
          activityType: aoiActivityType,
          score: cleanScore,
          assessedBy: activeTeacherObj?.fullName || 'Subject Teacher',
          date: new Date().toISOString().split('T')[0],
        },
      ];
    });
  };

  const handleFillAoiRemainingGood = (unscoredStudents: Student[]) => {
    if (marksLockedForTeacher || unscoredStudents.length === 0) return;
    const targetClassId = activeExam?.classId || selectedClassId;
    const targetSubjectId = activeExam?.subjectId || selectedSubjectId;
    const termMatch = activeExam?.term || activeExamSet?.term || settings.currentTerm;
    const cleanTopicName = aoiTopic.trim() || 'Activity 1: Class Topic';
    const todayIso = new Date().toISOString().split('T')[0];
    const rowsToAdd: AoiAssessment[] = unscoredStudents.map((stu, idx) => ({
      id: `aoi-${Date.now()}-${idx}-${stu.id}`,
      studentId: stu.id,
      subjectId: targetSubjectId,
      classId: targetClassId,
      term: termMatch,
      academicYear: settings.academicYear,
      topicTitle: cleanTopicName,
      activityType: aoiActivityType,
      score: 2,
      assessedBy: activeTeacherObj?.fullName || 'Subject Teacher',
      date: todayIso,
    }));
    setAoiAssessments((prev) => [...rowsToAdd, ...prev]);
    onAddAudit(
      'AOI quick score applied',
      `Marked ${rowsToAdd.length} remaining student(s) as 2 (Good) for ${cleanTopicName}`,
      'Academics'
    );
    onToast(`Marked ${rowsToAdd.length} missing student(s) as 2 (Good)`);
  };

  const handleSubmitExamToClassTeacher = () => {
    if (marksLockedForTeacher) return;
    const targetExam = activeExam || ensureActiveExam();
    if (!targetExam) return;
    const cls = classes.find((c) => c.id === targetExam.classId);
    const classTeacherName =
      staff.find((s) => s.id === cls?.classTeacherId)?.fullName || 'Class Teacher';
    const requireApproval = settings.requireExamApproval ?? true;
    const nextStatus = requireApproval ? 'Submitted' : 'Published';

    setExams((prev) =>
      prev.map((e) =>
        e.id === targetExam.id
          ? {
              ...e,
              status: nextStatus,
              returnReason: undefined,
              classTeacherVerified: !requireApproval,
            }
          : e
      )
    );
    if (requireApproval) {
      onAddAudit(
        'Marks submitted for approval',
        `${targetExam.name} (${cls?.name || targetExam.classId}) submitted to ${classTeacherName} and DOS`,
        'Academics'
      );
      onToast(`Saved & submitted ${targetExam.name} to Class Teacher (${classTeacherName}) and DOS for approval`);
    } else {
      onAddAudit(
        'Marks saved and published',
        `${targetExam.name} (${cls?.name || targetExam.classId}) saved and published directly`,
        'Academics'
      );
      onToast(`Saved & published ${targetExam.name} directly (Approval is disabled in settings)`);
    }
  };

  const handleClassTeacherVerify = (exam: Exam) => {
    const cls = classes.find((c) => c.id === exam.classId);
    const verifierName = activeTeacherObj?.fullName || staff.find((s) => s.id === cls?.classTeacherId)?.fullName || 'Class Teacher';
    const today = new Date().toISOString().split('T')[0];
    setExams((prev) =>
      prev.map((e) =>
        e.id === exam.id
          ? {
              ...e,
              status: 'ClassTeacherVerified',
              classTeacherVerified: true,
              classTeacherVerifiedBy: verifierName,
              classTeacherVerifiedDate: today,
            }
          : e
      )
    );
    onAddAudit(
      'Class Teacher verified marks ✓',
      `${verifierName} verified & tagged tick on ${exam.name}`,
      'Academics'
    );
    onToast(`Verified & tagged ✓ on ${exam.name} — sent to DOS for approval`);
  };

  const handleApprovalAction = (exam: Exam, nextStatus: 'Approved' | 'Published' | 'Returned') => {
    setExams((prev) =>
      prev.map((e) =>
        e.id === exam.id
          ? {
              ...e,
              status: nextStatus,
              returnReason: nextStatus === 'Returned' ? returnReason || 'Please verify missing scores' : undefined,
            }
          : e
      )
    );
    onAddAudit(`Exam ${nextStatus.toLowerCase()}`, exam.name, 'Academics');
    onToast(`${exam.name} marked as ${nextStatus}`);
    setReturnReason('');
  };

  const handleSetReportCardExam = (setId: string) => {
    const target = examSets.find((s) => s.id === setId);
    if (!target) return;
    setExamSets((prev) =>
      prev.map((s) =>
        s.term === target.term ? { ...s, isReportCardExam: s.id === setId } : s
      )
    );
    onAddAudit(
      'Term Report Card Exam updated',
      `DOS selected "${target.name}" as the Term Report Card exam for ${target.term}`,
      'Academics'
    );
    onToast(`"${target.name}" is now set for Term Report Cards`);
  };

  const handleUpdateExamTests = (setId: string, tests: ExamTestComponent[]) => {
    setExamSets((prev) => prev.map((s) => (s.id === setId ? { ...s, tests } : s)));
  };

  const handleCreateExamSet = (payload: {
    name: string;
    targetLevel: 'All' | SchoolLevelGroup;
    targetClassIds: string[];
    date: string;
    isReportCardExam: boolean;
    tests: ExamTestComponent[];
  }) => {
    if (!payload.name.trim()) return;
    const targetClasses =
      payload.targetClassIds.length > 0
        ? classes.filter((c) => payload.targetClassIds.includes(c.id))
        : payload.targetLevel === 'All'
        ? classes
        : classes.filter((c) => c.levelGroup === payload.targetLevel);

    const setId = `set-${Date.now()}`;
    const createdSet: ExamSet = {
      id: setId,
      name: payload.name.trim(),
      term: settings.currentTerm,
      academicYear: settings.academicYear,
      targetLevel: payload.targetLevel,
      targetClassIds: targetClasses.map((c) => c.id),
      date: payload.date,
      createdBy: 'Dr. Josephine Namukasa (DOS)',
      isReportCardExam: payload.isReportCardExam,
      tests: payload.tests,
    };
    setExamSets((prev) => {
      const updated = payload.isReportCardExam
        ? prev.map((s) => (s.term === settings.currentTerm ? { ...s, isReportCardExam: false } : s))
        : prev;
      return [createdSet, ...updated];
    });

    // Seed draft exam sheets matching assigned subjects for target classes (falling back to all level subjects if none assigned)
    const newSheets: Exam[] = [];
    targetClasses.forEach((cls) => {
      const clsAssigns = assignments.filter((a) => a.classId === cls.id);
      const uniqueSubIds =
        clsAssigns.length > 0
          ? [...new Set(clsAssigns.map((a) => a.subjectId))]
          : subjects
              .filter((sb) => !sb.levels || sb.levels.includes(cls.levelGroup))
              .slice(0, 6)
              .map((sb) => sb.id);
      uniqueSubIds.forEach((subId) => {
        const sub = subjects.find((s) => s.id === subId);
        const assign = clsAssigns.find((a) => a.subjectId === subId);
        newSheets.push({
          id: `ex-${Date.now()}-${cls.id}-${subId}`,
          name: `${createdSet.name} — ${sub?.code || subId}`,
          examSetId: setId,
          examSetName: createdSet.name,
          term: settings.currentTerm,
          academicYear: settings.academicYear,
          classId: cls.id,
          subjectId: subId,
          date: payload.date,
          status: 'Draft',
          teacherId: assign?.teacherId || cls.classTeacherId || activeTeacherId,
        });
      });
    });

    if (newSheets.length > 0) {
      setExams((prev) => [...newSheets, ...prev]);
    }
    setSelectedSetId(setId);
    if (payload.tests.length > 0) {
      setSelectedTestId(payload.tests[0].id);
    }
    onAddAudit(
      'Exam created by DOS',
      `${createdSet.name} with ${payload.tests.length} test(s) for ${targetClasses.length} classes`,
      'Academics'
    );
    onToast(`Created "${createdSet.name}" with ${payload.tests.length} tests for teachers`);
  };

  const updateLevelRule = (level: SchoolLevelGroup, ruleId: string, field: keyof GradingRule, value: string | number) => {
    setSettings((prev) => {
      const currentMap = prev.levelGradingRules || DEFAULT_LEVEL_GRADING_RULES;
      const updatedList = currentMap[level].map((r) => (r.id === ruleId ? { ...r, [field]: value } : r));
      return {
        ...prev,
        levelGradingRules: { ...currentMap, [level]: updatedList },
      };
    });
    if (level === 'O-Level') {
      setGradingRules((prev) => prev.map((r) => (r.id === ruleId ? { ...r, [field]: value } : r)));
    }
  };

  const addLevelRule = (level: SchoolLevelGroup) => {
    if (!newBandLabel.trim()) return;
    const created: GradingRule = {
      id: `gr-${level}-${Date.now()}`,
      label: newBandLabel.trim(),
      minimum: Math.min(100, Math.max(0, Number(newBandMin) || 0)),
      remark: newBandRemark.trim() || 'Custom Grade',
    };
    setSettings((prev) => {
      const currentMap = prev.levelGradingRules || DEFAULT_LEVEL_GRADING_RULES;
      const updatedList = [...currentMap[level], created].sort((a, b) => b.minimum - a.minimum);
      return {
        ...prev,
        levelGradingRules: { ...currentMap, [level]: updatedList },
      };
    });
    onAddAudit('Grading band added', `DOS added ${created.label} (${created.minimum}%+) to ${level}`, 'Academics');
    onToast(`Added ${created.label} band to ${level}`);
    setNewBandLabel('');
    setNewBandRemark('');
  };

  const removeLevelRule = (level: SchoolLevelGroup, ruleId: string) => {
    setSettings((prev) => {
      const currentMap = prev.levelGradingRules || DEFAULT_LEVEL_GRADING_RULES;
      if (currentMap[level].length <= 2) return prev;
      return {
        ...prev,
        levelGradingRules: {
          ...currentMap,
          [level]: currentMap[level].filter((r) => r.id !== ruleId),
        },
      };
    });
  };

  const downloadMarksCsvTemplate = () => {
    const targetSubjectId = activeExam?.subjectId || selectedSubjectId;
    const targetTerm = activeExam?.term || activeExamSet?.term || settings.currentTerm;
    const subCode = subjects.find((s) => s.id === targetSubjectId)?.code || targetSubjectId;
    const clsName = classes.find((c) => c.id === selectedClassId)?.name || selectedClassId;
    const sheetLabel = activeExam?.name || `${activeExamSet?.name || 'Exam'}_${clsName}_${subCode}`;

    const scoreTests = activeExamTests.filter((t) => t.kind === 'score');
    const testsForCsv =
      selectedTest && selectedTest.kind === 'score'
        ? [selectedTest]
        : scoreTests.length > 0
        ? scoreTests
        : activeExamTests;
    const headers = [
      'AdmissionNo',
      'StudentName',
      ...testsForCsv.map((t) => `${t.name} (Out of ${t.kind === 'aoi' ? 3 : t.maxScore})`),
    ];
    const rows = classStudents.map((s) => {
      const mk = activeExam
        ? marks.find((m) => m.examId === activeExam.id && m.studentId === s.id)
        : undefined;
      return [
        s.admissionNo,
        s.fullName,
        ...testsForCsv.map((t) => {
          const val = computeTestComponentScore({
            test: t,
            mark: mk,
            aoiAssessments,
            studentId: s.id,
            subjectId: targetSubjectId,
            term: targetTerm,
            examSetId: activeExamSet?.id,
          }).rawScore;
          return val !== null ? String(val) : '';
        }),
      ];
    });
    const csv = [headers.join(','), ...rows.map((r) => r.map((x) => `"${x}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `${sheetLabel.replace(/\s+/g, '_')}_${selectedTest ? selectedTest.name.replace(/\s+/g, '_') : 'all_tests'}.csv`;
    a.click();
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || marksLockedForTeacher) return;
    const targetExam = activeExam || ensureActiveExam();
    if (!targetExam) return;
    const scoreTests = activeExamTests.filter((t) => t.kind === 'score');
    const testsForCsv =
      selectedTest && selectedTest.kind === 'score' ? [selectedTest] : scoreTests;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).slice(1).filter(Boolean);
      let imported = 0;
      lines.forEach((line) => {
        const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        const adm = cols[0];
        const stu = students.find((s) => s.admissionNo === adm);
        if (stu) {
          setMarks((prev) => {
            const idx = prev.findIndex((m) => m.examId === targetExam.id && m.studentId === stu.id);
            const existing = idx >= 0 ? prev[idx] : null;
            const nextScores: Record<string, number | null> = { ...(existing?.testScores || {}) };
            const legacyPatch: Partial<StudentMark> = {};
            testsForCsv.forEach((t, tIdx) => {
              const rawCell = cols[2 + tIdx];
              if (rawCell !== undefined && rawCell !== '') {
                const parsed = Math.min(t.maxScore, Math.max(0, Number(rawCell) || 0));
                nextScores[t.id] = parsed;
                if (t.legacyField) {
                  legacyPatch[t.legacyField] = parsed;
                }
              }
            });
            const row: StudentMark = {
              id: existing?.id || `mk-imp-${Date.now()}-${stu.id}`,
              examId: targetExam.id,
              studentId: stu.id,
              classwork: legacyPatch.classwork ?? existing?.classwork ?? null,
              midTerm: legacyPatch.midTerm ?? existing?.midTerm ?? null,
              endTerm: legacyPatch.endTerm ?? existing?.endTerm ?? null,
              testScores: nextScores,
              testStates: existing?.testStates,
              state: 'present',
            };
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = row;
              return next;
            }
            return [...prev, row];
          });
          imported++;
        }
      });
      onToast(`Imported marks for ${imported} student(s)`);
    };
    reader.readAsText(file);
  };

  const pendingVerificationCount = useMemo(() => {
    if (userRole === 'teacher') {
      return approvalExams.filter((e) => e.status === 'Submitted').length;
    }
    return approvalExams.filter(
      (e) => e.status === 'Submitted' || e.status === 'ClassTeacherVerified'
    ).length;
  }, [approvalExams, userRole]);

  const unebTargetClasses = useMemo(
    () => classes.filter((c) => c.levelGroup === unebLevel),
    [classes, unebLevel]
  );
  const unebCandidates = useMemo(() => {
    const ids = new Set(unebTargetClasses.map((c) => c.id));
    return students.filter((s) => s.status === 'Active' && ids.has(s.classId));
  }, [students, unebTargetClasses]);
  const unebLevelExams = useMemo(() => {
    const ids = new Set(unebTargetClasses.map((c) => c.id));
    return exams.filter((e) => ids.has(e.classId) && (e.status === 'Approved' || e.status === 'Published'));
  }, [exams, unebTargetClasses]);

  const reviewingExam = exams.find((e) => e.id === reviewingExamId) || null;

  return (
    <div className="space-y-6">
      {/* Sub-navigation & DOS Marks Entry Gate Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {canEnterMarks && (
            <button
              type="button"
              onClick={() => setSubTab('entry')}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                subTab === 'entry'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700'
              }`}
            >
              {isDOS ? 'Exams Setup & Marks' : 'Enter Marks'}
            </button>
          )}
          {!isStudentOrParent && (
            <button
              type="button"
              onClick={() => setSubTab('approval')}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                subTab === 'approval'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700'
              }`}
            >
              Check &amp; Approve Marks ({pendingVerificationCount} Waiting)
            </button>
          )}
          <button
            type="button"
            onClick={() => setSubTab('report')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'report'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700'
            }`}
          >
            {isStudentOrParent ? 'Published Report Card' : 'Report Cards'}
          </button>
          {canEditGrading && (
            <button
              type="button"
              onClick={() => setSubTab('grading')}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                subTab === 'grading'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700'
              }`}
            >
              Grading Rules
            </button>
          )}
          {canManageUnebReg && (
            <button
              type="button"
              onClick={() => setSubTab('uneb_reg')}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                subTab === 'uneb_reg'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700'
              }`}
            >
              UNEB Registration
            </button>
          )}
          {isDOS && (
            <button
              type="button"
              onClick={() => setSubTab('uneb')}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                subTab === 'uneb'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700'
              }`}
            >
              Send Marks to UNEB
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDOS && (
            <button
              type="button"
              onClick={() => {
                const next = !settings.marksEntryOpen;
                setSettings((prev) => ({ ...prev, marksEntryOpen: next }));
                onAddAudit(
                  next ? 'Marks entry opened by DOS' : 'Marks entry closed by DOS',
                  `Teacher marks submission portal ${next ? 'opened' : 'locked'} for ${settings.currentTerm}`,
                  'Academics'
                );
                onToast(next ? 'Marks entry OPENED for teachers' : 'Marks entry LOCKED by DOS');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 ${
                settings.marksEntryOpen
                  ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {settings.marksEntryOpen ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {settings.marksEntryOpen ? 'Marks Entry is Open (Click to Lock)' : 'Marks Entry is Locked (Click to Open)'}
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      {/* DOS EXAM BUILDER + TEST-BY-TEST TEACHER MARKS ENTRY */}
      {subTab === 'entry' && canEnterMarks && (
        <div className="space-y-5">
          {isDOS && (
            <DosExamManager
              examSets={examSets}
              selectedSetId={selectedSetId}
              onSelectSet={(setId) => setSelectedSetId(setId)}
              onSetReportCardExam={handleSetReportCardExam}
              onUpdateExamTests={handleUpdateExamTests}
              onCreateExamSet={handleCreateExamSet}
              classes={classes}
              activeLevelGroups={activeLevelGroups}
              darkMode={darkMode}
            />
          )}

          <TeacherMarksGradebook
            userRole={userRole}
            isDOS={isDOS}
            activeTeacherId={activeTeacherId}
            onSwitchTeacher={(teacherId) =>
              setSettings((prev) => ({ ...prev, activeTeacherId: teacherId }))
            }
            staff={staff}
            assignments={assignments}
            classes={classes}
            myClassTeacherClasses={myClassTeacherClasses}
            subjects={subjects}
            students={students}
            examSets={examSets}
            selectedSetId={selectedSetId}
            onSelectSet={(setId) => setSelectedSetId(setId)}
            activeExamSet={activeExamSet}
            activeExamTests={activeExamTests}
            selectedTestId={selectedTestId}
            onSelectTest={(testId) => setSelectedTestId(testId)}
            selectedClassId={selectedClassId}
            onSelectClass={(classId) => setSelectedClassId(classId)}
            selectedSubjectId={selectedSubjectId}
            onSelectSubject={(subjectId) => setSelectedSubjectId(subjectId)}
            allowedClasses={allowedClasses}
            allowedSubjectsForClass={allowedSubjectsForClass}
            matchingExams={matchingExams}
            exams={exams}
            activeExam={activeExam}
            onSelectExamId={(examId) => setSelectedExamId(examId)}
            onEnsureExam={ensureActiveExam}
            marks={marks}
            onUpsertScore={upsertTestScore}
            onUpsertState={upsertTestState}
            aoiAssessments={aoiAssessments}
            onUpsertAoiCell={handleUpsertAoiCell}
            onRateAoi={handleRateAoiScore}
            onRemoveAoi={handleRemoveAoiScore}
            onFillAoiRemainingGood={handleFillAoiRemainingGood}
            aoiTopic={aoiTopic}
            setAoiTopic={setAoiTopic}
            aoiActivityType={aoiActivityType}
            setAoiActivityType={setAoiActivityType}
            marksLockedForTeacher={marksLockedForTeacher}
            onSubmitToClassTeacher={handleSubmitExamToClassTeacher}
            onDownloadCsv={downloadMarksCsvTemplate}
            onImportCsv={handleImportCsv}
            gradingRules={gradingRules}
            settings={settings}
            onToast={onToast}
            darkMode={darkMode}
          />
        </div>
      )}

      {/* CLASS TEACHER TICK VERIFICATION & DOS APPROVAL */}
      {subTab === 'approval' && !isStudentOrParent && (
        <div className="space-y-5">
          {userRole === 'teacher' && myClassTeacherClasses.length === 0 ? (
            <div
              className={`rounded-2xl border p-6 space-y-2 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-base text-amber-600 dark:text-amber-400">
                <Lock className="w-5 h-5" />
                Marks Approval Reserved for Class Teachers &amp; DOS
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {activeTeacherObj?.fullName || 'This teacher'} is not assigned as the Class Teacher of any class. Only Class Teachers approve mark sheets submitted by subject teachers in their class.
              </p>
            </div>
          ) : (
            <div
              className={`rounded-2xl border p-5 space-y-4 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-base">
                    {userRole === 'teacher'
                      ? `Submitted Marks for Approval — ${myClassTeacherClasses.map((c) => c.name).join(', ')}`
                      : 'Check & Approve Marks'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    1. Subject Teacher posts marks &rarr; 2. Class Teacher opens the mark sheet, checks scores &amp; approves (✓) &rarr; 3. DOS publishes report cards
                  </p>
                </div>
                {(canApproveFinal || myClassTeacherClasses.length > 0) && (
                  <input
                    type="text"
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value)}
                    placeholder="Optional note if sending marks back..."
                    aria-label="Optional note if sending marks back"
                    className={`px-3 py-1.5 rounded-xl border text-xs w-64 ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 pr-3">Mark Sheet Title</th>
                      <th className="py-2 pr-3">Exam Set</th>
                      <th className="py-2 pr-3">Subject &amp; Class</th>
                      <th className="py-2 pr-3">Entered By (Teacher)</th>
                      <th className="py-2 pr-3">Class Teacher Check</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {approvalExams.map((ex) => {
                      const cls = classes.find((c) => c.id === ex.classId);
                      const sub = subjects.find((s) => s.id === ex.subjectId);
                      const setObj = ex.examSetId ? examSets.find((es) => es.id === ex.examSetId) : undefined;
                      const setName = setObj?.name || ex.examSetName || 'Term Exam';
                      const enteredByTeacher =
                        staff.find((s) => s.id === ex.teacherId)?.fullName || 'Subject Teacher';
                      const classTeacherName =
                        staff.find((s) => s.id === cls?.classTeacherId)?.fullName || 'Class Teacher';
                      const isClassTeacherForRow =
                        userRole === 'teacher' && myClassTeacherClassIds.has(ex.classId);
                      const canVerifyThisRow =
                        (isClassTeacherForRow || isDOS) && ex.status === 'Submitted';
                      const isOpen = reviewingExamId === ex.id;

                      return (
                        <tr
                          key={ex.id}
                          className={
                            isOpen
                              ? darkMode
                                ? 'bg-emerald-950/25'
                                : 'bg-emerald-50/70'
                              : undefined
                          }
                        >
                          <td className="py-2.5 pr-3">
                            <div className="font-semibold text-slate-900 dark:text-white">{ex.name}</div>
                            <div className="text-[11px] text-slate-500">{formatDateDMY(ex.date)}</div>
                          </td>
                          <td className="py-2.5 pr-3 font-medium text-slate-700 dark:text-slate-200">
                            {setName}
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="font-semibold">{sub?.name || ex.subjectId}</div>
                            <div className="text-[11px] text-slate-500">{cls?.name || ex.classId}</div>
                          </td>
                          <td className="py-2.5 pr-3 font-medium text-slate-700 dark:text-slate-300">
                            {enteredByTeacher}
                          </td>
                          <td className="py-2.5 pr-3">
                            {ex.classTeacherVerified ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold whitespace-nowrap">
                                <Check className="w-3.5 h-3.5" />
                                Approved ({ex.classTeacherVerifiedBy || classTeacherName})
                              </span>
                            ) : (
                              <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                                Waiting for {classTeacherName}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`px-2 py-0.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                                ex.status === 'Published' || ex.status === 'Approved'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : ex.status === 'ClassTeacherVerified'
                                  ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                  : ex.status === 'Submitted'
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {formatExamStatusSimple(ex.status)}
                            </span>
                          </td>
                          <td className="py-2.5 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setReviewingExamId(isOpen ? null : ex.id)}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap ${
                                  isOpen
                                    ? 'bg-slate-800 text-white border-slate-800 dark:bg-slate-200 dark:text-slate-900'
                                    : 'border-emerald-600/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                                }`}
                              >
                                <Eye className="w-4 h-4" />
                                {isOpen ? 'Hide Marks' : 'Open & Approve Marks'}
                              </button>
                              {canVerifyThisRow && (
                                <button
                                  type="button"
                                  onClick={() => handleClassTeacherVerify(ex)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
                                >
                                  <Check className="w-4 h-4" />
                                  Approve &amp; Tick ✓
                                </button>
                              )}
                              {canApproveFinal && ex.status !== 'Published' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApprovalAction(ex, 'Published')}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
                                  >
                                    <CheckCircle2 className="w-4 h-4" />
                                    Approve &amp; Publish
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleApprovalAction(ex, 'Returned')}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
                                  >
                                    <RotateCcw className="w-4 h-4" />
                                    Send Back
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {approvalExams.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-xs text-slate-500">
                          No mark sheets have been submitted for your assigned class yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {reviewingExam && (userRole !== 'teacher' || myClassTeacherClassIds.has(reviewingExam.classId)) && (() => {
            const revCls = classes.find((c) => c.id === reviewingExam.classId);
            const revSub = subjects.find((s) => s.id === reviewingExam.subjectId);
            const revTeacher = staff.find((s) => s.id === reviewingExam.teacherId)?.fullName || 'Subject Teacher';
            const revStu = students.filter((s) => s.classId === reviewingExam.classId && s.status === 'Active');
            const revRules = levelRulesMap[revCls?.levelGroup || 'O-Level'] || gradingRules;
            const revSet = examSets.find((s) => s.id === reviewingExam.examSetId);
            const revTests = resolveExamTests(revSet);
            const isCT = userRole === 'teacher' && myClassTeacherClassIds.has(reviewingExam.classId);
            return (
              <div
                className={`rounded-2xl border p-5 space-y-4 ${
                  darkMode ? 'bg-slate-900 border-emerald-700/50' : 'bg-white border-emerald-300 shadow-sm'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-base">
                      {reviewingExam.name} &mdash; {revSub?.name} ({revCls?.name})
                    </h4>
                    <p className="text-xs text-slate-500">
                      Exam Set: <strong>{revSet?.name || reviewingExam.examSetName || 'Term Exam'}</strong> &bull; Entered by{' '}
                      <strong>{revTeacher}</strong> &bull; Inspect scores below and click Approve &amp; Tick ✓
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(isCT || isDOS) && reviewingExam.status === 'Submitted' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleClassTeacherVerify(reviewingExam)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                        >
                          <Check className="w-4 h-4" />
                          Approve &amp; Tick ✓
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApprovalAction(reviewingExam, 'Returned')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                        >
                          <RotateCcw className="w-4 h-4" />
                          Send Back
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setReviewingExamId(null)}
                      className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs"
                    >
                      Close Preview
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-2 pr-3">Student</th>
                        {revTests.map((t) => (
                          <th key={t.id} className="py-2 pr-3 text-right whitespace-nowrap">
                            {t.name} ({t.kind === 'aoi' ? `${t.weightPct}%` : t.maxScore})
                          </th>
                        ))}
                        <th className="py-2 pr-3 text-right">Final (%)</th>
                        <th className="py-2">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                      {revStu.map((stu) => {
                        const mk = marks.find((m) => m.examId === reviewingExam.id && m.studentId === stu.id);
                        const { finalScore: tot, breakdown } = computeDynamicExamFinalMark({
                          examSet: revSet,
                          mark: mk,
                          aoiAssessments,
                          studentId: stu.id,
                          subjectId: reviewingExam.subjectId,
                          term: reviewingExam.term,
                        });
                        const gr = calculateGradeByLevel(tot, revCls?.levelGroup, levelRulesMap, revRules);
                        return (
                          <tr key={stu.id}>
                            <td className="py-2 pr-3 font-medium">
                              {stu.fullName}{' '}
                              <span className="text-[11px] text-slate-400">({stu.stream})</span>
                            </td>
                            {revTests.map((t) => {
                              const item = breakdown.find((b) => b.test.id === t.id);
                              return (
                                <td key={t.id} className="py-2 pr-3 text-right">
                                  {item ? item.displayValue : '—'}
                                </td>
                              );
                            })}
                            <td className="py-2 pr-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                              {tot !== null ? `${tot}%` : 'Pending'}
                            </td>
                            <td className="py-2 font-semibold">{gr.label}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* STANDARD PRINTABLE REPORT CARD WITH AI COMMENTS + BATCH CLASS PRINT */}
      {subTab === 'report' && userRole === 'teacher' && reportVisibleStudents.length === 0 && (
        <div
          className={`rounded-2xl border p-6 space-y-2 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-base text-amber-600 dark:text-amber-400">
            <Lock className="w-5 h-5" />
            Report Cards Limited to Assigned Class Teachers
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {activeTeacherObj?.fullName || 'This teacher account'} is not currently assigned as Class Teacher of a class. A Class Teacher only views report cards for learners in their own assigned class.
          </p>
        </div>
      )}

      {subTab === 'report' && reportStudent && (() => {
        const batchClassAllowed = reportVisibleClasses.some((c) => c.id === batchPrintClassId);
        const safeBatchClassId = batchClassAllowed
          ? batchPrintClassId
          : reportVisibleClasses[0]?.id || batchPrintClassId;
        const batchClassLearners = reportVisibleStudents.filter(
          (s) => s.status === 'Active' && s.classId === safeBatchClassId
        );
        const batchClassName = classes.find((c) => c.id === safeBatchClassId)?.name || safeBatchClassId;

        return (
          <div className="space-y-4">
            {!isStudentOrParent && (
              <div
                className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                  darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {userRole === 'teacher' ? 'My Class Learner Report:' : 'Learner Report:'}
                  </span>
                  <select
                    value={reportStudent.id}
                    onChange={(e) => setReportStudentId(e.target.value)}
                    aria-label="Select student report card"
                    className={`px-3 py-2 rounded-xl border text-xs min-w-[240px] ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    {reportVisibleStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.admissionNo} &bull; {classes.find((c) => c.id === s.classId)?.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={safeBatchClassId}
                    onChange={(e) => setBatchPrintClassId(e.target.value)}
                    aria-label="Select class for batch report printing"
                    className={`px-3 py-2 rounded-xl border text-xs ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    {reportVisibleClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        Batch: {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowBatchPrintModal(true)}
                    disabled={batchClassLearners.length === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Entire Class ({batchClassLearners.length})
                  </button>
                </div>
              </div>
            )}

            <ReportCardView
              student={reportStudent}
              students={reportVisibleStudents.length > 0 ? reportVisibleStudents : students}
              classes={classes}
              subjects={subjects}
              exams={exams}
              examSets={examSets}
              marks={marks}
              aoiAssessments={aoiAssessments}
              staff={staff}
              attendance={attendance}
              gradingRules={gradingRules}
              settings={settings}
              userRole={userRole}
              reportComments={reportComments}
              onSaveReportComment={onSaveReportComment}
              onToast={onToast}
              darkMode={darkMode}
            />

            {/* Batch Class Print Modal */}
            {showBatchPrintModal && (
              <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
                <div
                  className={`w-full max-w-5xl max-h-[90vh] rounded-2xl border flex flex-col overflow-hidden ${
                    darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 no-print">
                    <div>
                      <h3 className="font-bold text-base">
                        Batch Print Preview &mdash; {batchClassName} ({batchClassLearners.length} Learners)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Each learner report card starts cleanly on a new page when printed.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print All {batchClassLearners.length} Cards
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBatchPrintModal(false)}
                        aria-label="Close batch print preview"
                        className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-5 space-y-8 bg-slate-100 dark:bg-slate-950">
                    {batchClassLearners.map((stu, idx) => (
                      <div
                        key={stu.id}
                        className={idx < batchClassLearners.length - 1 ? 'print:break-after-page' : ''}
                      >
                        <ReportCardView
                          student={stu}
                          students={students}
                          classes={classes}
                          subjects={subjects}
                          exams={exams}
                          examSets={examSets}
                          marks={marks}
                          aoiAssessments={aoiAssessments}
                          staff={staff}
                          attendance={attendance}
                          gradingRules={gradingRules}
                          settings={settings}
                          userRole={userRole}
                          reportComments={reportComments}
                          onSaveReportComment={onSaveReportComment}
                          onToast={onToast}
                          compactPrint
                          darkMode={darkMode}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* DOS MANUAL PER-LEVEL GRADING SYSTEM */}
      {subTab === 'grading' && canEditGrading && (
        <div
          className={`rounded-2xl border p-5 space-y-5 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-base">
                DOS Manual Grading System by School Level
              </h3>
              <p className="text-xs text-slate-500">
                Configure exact grade boundaries and remarks manually for Primary (PLE), O-Level (NCDC/UCE), and A-Level (UACE)
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeLevelGroups.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setGradingLevelTab(lvl)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                    gradingLevelTab === lvl
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Quick Reset {gradingLevelTab} to UNEB Preset:
            </span>
            <div className="flex flex-wrap gap-2">
              {(['primary-ple', 'lower-secondary', 'upper-secondary', 'custom'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setSettings((prev) => ({
                      ...prev,
                      levelGradingRules: {
                        ...(prev.levelGradingRules || DEFAULT_LEVEL_GRADING_RULES),
                        [gradingLevelTab]: GRADING_PRESETS[k].rules,
                      },
                    }));
                    onAddAudit('Grading preset applied', `DOS loaded ${GRADING_PRESETS[k].name} for ${gradingLevelTab}`, 'Academics');
                    onToast(`Applied ${GRADING_PRESETS[k].name} to ${gradingLevelTab}`);
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {GRADING_PRESETS[k].name}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3">Grade Label</th>
                  <th className="py-2 pr-3">Minimum Score (%)</th>
                  <th className="py-2 pr-3">Report Card Remark</th>
                  <th className="py-2 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(levelRulesMap[gradingLevelTab] || []).map((rule) => (
                  <tr key={rule.id}>
                    <td className="py-2 pr-3">
                      <input
                        type="text"
                        value={rule.label}
                        onChange={(e) => updateLevelRule(gradingLevelTab, rule.id, 'label', e.target.value)}
                        className={`w-36 px-2.5 py-1.5 rounded-lg border font-bold text-xs ${
                          darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                        }`}
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={rule.minimum}
                        onChange={(e) =>
                          updateLevelRule(
                            gradingLevelTab,
                            rule.id,
                            'minimum',
                            Math.min(100, Math.max(0, Number(e.target.value) || 0))
                          )
                        }
                        className={`w-24 px-2.5 py-1.5 rounded-lg border tabular-nums text-xs ${
                          darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                        }`}
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="text"
                        value={rule.remark}
                        onChange={(e) => updateLevelRule(gradingLevelTab, rule.id, 'remark', e.target.value)}
                        className={`w-full min-w-[200px] px-2.5 py-1.5 rounded-lg border text-xs ${
                          darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                        }`}
                      />
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeLevelRule(gradingLevelTab, rule.id)}
                        className="text-rose-500 hover:text-rose-600 p-1"
                        aria-label="Remove grade band"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add New Grade Band */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
            <input
              type="text"
              value={newBandLabel}
              onChange={(e) => setNewBandLabel(e.target.value)}
              placeholder="Grade (e.g. D1, A, C3)"
              className={`px-3 py-2 rounded-xl border ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <input
              type="number"
              min={0}
              max={100}
              value={newBandMin}
              onChange={(e) => setNewBandMin(e.target.value)}
              placeholder="Min %"
              className={`px-3 py-2 rounded-xl border tabular-nums ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <input
              type="text"
              value={newBandRemark}
              onChange={(e) => setNewBandRemark(e.target.value)}
              placeholder="Remark (e.g. Distinction 1)"
              className={`px-3 py-2 rounded-xl border ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <button
              type="button"
              onClick={() => addLevelRule(gradingLevelTab)}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold"
            >
              + Add Grade Band
            </button>
          </div>
        </div>
      )}

      {/* DOS UNEB MARKS SUBMISSION PORTAL */}
      {subTab === 'uneb' && isDOS && (
        <div
          className={`rounded-2xl border p-5 space-y-5 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-base flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
                UNEB Marks Submission Portal (PLE / UCE / UACE)
              </h3>
              <p className="text-xs text-slate-500">
                Centre {settings.schoolCode} &bull; Submit verified candidate coursework &amp; mock marks directly to UNEB records
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeLevelGroups.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setUnebLevel(lvl)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    unebLevel === lvl
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {lvl === 'Primary' ? 'PLE (Primary)' : lvl === 'O-Level' ? 'UCE (O-Level)' : 'UACE (A-Level)'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <strong>{unebCandidates.length}</strong> Active Candidate(s) &bull;{' '}
              <strong>{unebLevelExams.length}</strong> Approved/Published Exam Sheet(s) &bull;{' '}
              <strong>{unebLevelExams.filter((e) => e.unebSubmitted).length}</strong> Submitted to UNEB
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const csv = exportUnebCandidateCsv({
                    students,
                    classes,
                    subjects,
                    exams,
                    marks,
                    levelGroup: unebLevel,
                    levelGradingRules: settings.levelGradingRules,
                    schoolCode: settings.schoolCode,
                    examSets,
                    aoiAssessments,
                  });
                  const a = document.createElement('a');
                  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
                  a.download = `UNEB_${unebLevel}_Submission_${settings.schoolCode}.csv`;
                  a.click();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Export UNEB CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetIds = new Set(unebLevelExams.map((e) => e.id));
                  if (targetIds.size === 0) {
                    onToast(`No Approved/Published exams ready in ${unebLevel}`);
                    return;
                  }
                  const today = new Date().toISOString().split('T')[0];
                  setExams((prev) =>
                    prev.map((ex) =>
                      targetIds.has(ex.id)
                        ? { ...ex, unebSubmitted: true, unebSubmittedDate: today }
                        : ex
                    )
                  );
                  onAddAudit(
                    'Marks submitted to UNEB',
                    `DOS submitted ${targetIds.size} ${unebLevel} mark sheet(s) for ${unebCandidates.length} candidates to UNEB`,
                    'Academics'
                  );
                  onToast(`Submitted ${unebLevel} marks for ${unebCandidates.length} candidate(s) to UNEB`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                <Send className="w-3.5 h-3.5" />
                Submit {unebLevel} Marks to UNEB
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3">LIN Number</th>
                  <th className="py-2 pr-3">Candidate Name</th>
                  <th className="py-2 pr-3">Class</th>
                  <th className="py-2 pr-3">Combination / Track</th>
                  <th className="py-2 pr-3 text-right">Mean Score</th>
                  <th className="py-2 pr-3">Grade</th>
                  <th className="py-2">UNEB Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {unebCandidates.map((stu) => {
                  const cls = classes.find((c) => c.id === stu.classId);
                  const stuMarks = marks.filter((m) => {
                    if (m.studentId !== stu.id) return false;
                    return unebLevelExams.some((e) => e.id === m.examId);
                  });
                  const scores = stuMarks
                    .map((m) => {
                      const ex = unebLevelExams.find((e) => e.id === m.examId);
                      const set = examSets.find((s) => s.id === ex?.examSetId);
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
                  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
                  const gr = calculateGradeByLevel(avg, unebLevel, settings.levelGradingRules);
                  const submitted = stuMarks.some((m) => unebLevelExams.find((e) => e.id === m.examId)?.unebSubmitted);
                  return (
                    <tr key={stu.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs">{stu.linNumber || stu.studentIdCode}</td>
                      <td className="py-2.5 pr-3 font-semibold">{stu.fullName}</td>
                      <td className="py-2.5 pr-3">{cls?.name}</td>
                      <td className="py-2.5 pr-3 text-slate-500">{stu.combination || unebLevel}</td>
                      <td className="py-2.5 pr-3 text-right font-bold">{avg !== null ? `${avg}%` : '—'}</td>
                      <td className="py-2.5 pr-3 font-bold">{gr.label}</td>
                      <td className="py-2.5">
                        <span
                          className={`text-xs font-semibold ${
                            submitted ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'
                          }`}
                        >
                          {submitted ? '✓ Submitted to UNEB' : 'Ready for Upload'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* UNEB REGISTRATION & INDEX NUMBER GENERATION */}
      {subTab === 'uneb_reg' && canManageUnebReg && (
        <UnebRegistrationPanel
          userRole={userRole}
          students={students}
          setStudents={setStudents}
          classes={classes}
          settings={settings}
          setSettings={setSettings}
          onAddAudit={onAddAudit}
          onToast={onToast}
          darkMode={darkMode}
        />
      )}
    </div>
  );
};
