import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BedDouble,
  Camera,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  HeartPulse,
  MessageSquare,
  Plus,
  ShieldAlert,
  Ticket,
  Trash2,
  TrendingUp,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import {
  AdmissionApplication,
  AoiAssessment,
  AppSettings,
  AuditEntry,
  BoardingStatus,
  DisciplineRecord,
  DormitoryHouse,
  Exam,
  ExamSet,
  ExeatPass,
  FeeStructure,
  FeeTransaction,
  GradingRule,
  PrefectPost,
  PromotionDecision,
  ReportCommentRecord,
  SchoolClass,
  SchoolLevelGroup,
  SickbayVisit,
  SmsLogEntry,
  Staff,
  Student,
  StudentAttendanceRow,
  StudentDocument,
  StudentMark,
  Subject,
  TimetableEntry,
  UserRole,
  WelfareCase,
} from '../types';
import {
  calculateGradeByLevel,
  canRoleViewStudentFees,
  computeDynamicExamFinalMark,
  computeMarkTotal,
  computeStudentPromotionPlan,
  formatDateDMY,
  formatUGX,
  generateSchoolPayCode,
  getActiveLevelGroupsForMode,
  resolveExamTests,
} from '../utils/eduflowLogic';
import { DigitalIdCard } from './DigitalIdCard';
import { ReportCardView } from './ReportCardView';

interface StudentsModuleProps {
  userRole: UserRole;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  classes: SchoolClass[];
  subjects: Subject[];
  staff?: Staff[];
  feeStructures?: FeeStructure[];
  timetable: TimetableEntry[];
  exams: Exam[];
  examSets?: ExamSet[];
  marks: StudentMark[];
  fees: FeeTransaction[];
  onRecordPayment: (
    studentId: string,
    amount: number,
    method: FeeTransaction['paymentMethod'],
    refNo: string
  ) => void;
  studentAttendance: StudentAttendanceRow[];
  admissions: AdmissionApplication[];
  setAdmissions: React.Dispatch<React.SetStateAction<AdmissionApplication[]>>;
  welfareCases: WelfareCase[];
  setWelfareCases: React.Dispatch<React.SetStateAction<WelfareCase[]>>;
  sickbayVisits: SickbayVisit[];
  setSickbayVisits: React.Dispatch<React.SetStateAction<SickbayVisit[]>>;
  dormitories: DormitoryHouse[];
  setDormitories: React.Dispatch<React.SetStateAction<DormitoryHouse[]>>;
  exeatPasses: ExeatPass[];
  setExeatPasses: React.Dispatch<React.SetStateAction<ExeatPass[]>>;
  disciplineRecords: DisciplineRecord[];
  setDisciplineRecords: React.Dispatch<React.SetStateAction<DisciplineRecord[]>>;
  prefects: PrefectPost[];
  setPrefects: React.Dispatch<React.SetStateAction<PrefectPost[]>>;
  aoiAssessments?: AoiAssessment[];
  onQueueSms: (entries: Omit<SmsLogEntry, 'id' | 'date' | 'status' | 'costUgx'>[]) => void;
  documents: StudentDocument[];
  setDocuments: React.Dispatch<React.SetStateAction<StudentDocument[]>>;
  gradingRules: GradingRule[];
  reportComments?: ReportCommentRecord[];
  onSaveReportComment?: (record: ReportCommentRecord) => void;
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  globalSearchQuery: string;
  selectedProfileId: string | null;
  setSelectedProfileId: (id: string | null) => void;
  onAddAudit: (action: string, details: string, category?: AuditEntry['category']) => void;
  onToast: (msg: string) => void;
  initialSubTab?: 'directory' | 'admissions' | 'welfare' | 'boarding' | 'discipline';
  subTabTrigger?: number;
  darkMode: boolean;
}

export const StudentsModule: React.FC<StudentsModuleProps> = ({
  userRole,
  students,
  setStudents,
  classes,
  subjects,
  staff = [],
  feeStructures = [],
  timetable,
  exams,
  examSets = [],
  marks,
  fees,
  onRecordPayment,
  studentAttendance,
  admissions,
  setAdmissions,
  welfareCases,
  setWelfareCases,
  sickbayVisits,
  setSickbayVisits,
  dormitories,
  setDormitories,
  exeatPasses,
  setExeatPasses,
  disciplineRecords,
  setDisciplineRecords,
  prefects,
  setPrefects,
  aoiAssessments = [],
  onQueueSms,
  documents,
  setDocuments,
  gradingRules,
  reportComments = [],
  onSaveReportComment,
  settings,
  setSettings,
  globalSearchQuery,
  selectedProfileId,
  setSelectedProfileId,
  onAddAudit,
  onToast,
  initialSubTab,
  subTabTrigger,
  darkMode,
}) => {
  const [subTab, setSubTab] = useState<'directory' | 'admissions' | 'welfare' | 'boarding' | 'discipline'>(
    initialSubTab || 'directory'
  );
  const [editingProfile, setEditingProfile] = useState(false);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState<'all' | SchoolLevelGroup>('all');
  const [boardingFilter, setBoardingFilter] = useState('all');
  const [feeFilter, setFeeFilter] = useState('all');

  const canDosManage = userRole === 'dos' || userRole === 'admin';
  const canViewStudentFees = canRoleViewStudentFees(userRole) || userRole === 'parent';
  const activeLevelGroups = useMemo(
    () => getActiveLevelGroupsForMode(settings.schoolMode),
    [settings.schoolMode]
  );
  const canManageWelfareOrAdmissions =
    userRole === 'dos' ||
    userRole === 'head_teacher' ||
    userRole === 'deputy_head' ||
    userRole === 'bursar' ||
    userRole === 'admin';
  const canPay = userRole === 'bursar' || userRole === 'admin';

  const resolveFeeForClass = (classId: string, boardingStatus: BoardingStatus) => {
    const cls = classes.find((c) => c.id === classId);
    const matched = feeStructures.find(
      (fs) => fs.levelGroup === cls?.levelGroup && fs.boardingStatus === boardingStatus
    );
    if (matched) return matched.total;
    if (cls?.levelGroup === 'Primary') return boardingStatus === 'Boarding' ? 1320000 : 850000;
    if (cls?.levelGroup === 'A-Level') return boardingStatus === 'Boarding' ? 1950000 : 1350000;
    return boardingStatus === 'Boarding' ? 1750000 : 1170000;
  };

  const getDefaultSubjectsForLevel = (levelGroup: SchoolLevelGroup) => {
    const cfg = settings.levelSubjects?.[levelGroup];
    if (cfg && cfg.compulsoryIds.length > 0) return cfg.compulsoryIds;
    return subjects.filter((s) => s.isCompulsory && (!s.levels || s.levels.includes(levelGroup))).map((s) => s.id);
  };

  const initialClass = classes[0];
  const initialLevel: SchoolLevelGroup = initialClass?.levelGroup || 'O-Level';

  const [showAdmitModal, setShowAdmitModal] = useState(false);
  const [newStu, setNewStu] = useState<{
    fullName: string;
    linNumber: string;
    photoUrl: string;
    gender: 'Male' | 'Female';
    dateOfBirth: string;
    levelGroup: SchoolLevelGroup;
    classId: string;
    stream: string;
    combination: string;
    subjectIds: string[];
    boardingStatus: BoardingStatus;
    house: string;
    parentName: string;
    parentPhone: string;
    address: string;
    feesBilled: number;
  }>({
    fullName: '',
    linNumber: `LIN-UG-2026-${String(students.length + 1).padStart(4, '0')}`,
    photoUrl: '',
    gender: 'Female',
    dateOfBirth: '2012-05-15',
    levelGroup: initialLevel,
    classId: initialClass?.id || 'c-s1',
    stream: initialClass?.streams[0] || 'East',
    combination: '',
    subjectIds: getDefaultSubjectsForLevel(initialLevel),
    boardingStatus: 'Day',
    house: 'Victoria',
    parentName: '',
    parentPhone: '+256 772 ',
    address: 'Kampala',
    feesBilled: resolveFeeForClass(initialClass?.id || 'c-s1', 'Day'),
  });

  // 8-Tab Profile State
  const [profileTab, setProfileTab] = useState<
    'overview' | 'academics' | 'attendance' | 'finance' | 'report' | 'timetable' | 'id' | 'documents'
  >('overview');
  const [payAmount, setPayAmount] = useState('250000');
  const [payMethod, setPayMethod] = useState<FeeTransaction['paymentMethod']>('MTN MoMo');
  const [payRef, setPayRef] = useState('MOMO-NEW-101');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocFile, setNewDocFile] = useState('');

  // Welfare quick form + Sickbay Clinic state
  const [welfareStudentId, setWelfareStudentId] = useState(students[0]?.id || '');
  const [welfareCategory, setWelfareCategory] = useState<WelfareCase['category']>('Health');
  const [welfareSummary, setWelfareSummary] = useState('');

  const [sickStudentId, setSickStudentId] = useState(students[0]?.id || '');
  const [sickSymptoms, setSickSymptoms] = useState('');
  const [sickDiagnosis, setSickDiagnosis] = useState('');
  const [sickMedication, setSickMedication] = useState('');
  const [sickOutcome, setSickOutcome] = useState<SickbayVisit['outcome']>('Rest in Sickbay');
  const [sickNotifyParent, setSickNotifyParent] = useState(true);

  // Boarding & Exeat state
  const [dormStudentId, setDormStudentId] = useState(
    students.find((s) => s.boardingStatus === 'Boarding')?.id || students[0]?.id || ''
  );
  const [dormHouseName, setDormHouseName] = useState(dormitories[0]?.name || 'Victoria');
  const [dormRoomInput, setDormRoomInput] = useState('Room A-10');
  const [dormBedInput, setDormBedInput] = useState('B-15');
  const [exeatStudentId, setExeatStudentId] = useState(
    students.find((s) => s.boardingStatus === 'Boarding')?.id || students[0]?.id || ''
  );
  const [exeatReason, setExeatReason] = useState('');
  const [exeatDestination, setExeatDestination] = useState('Home / Guardian Care');
  const [exeatReturnDate, setExeatReturnDate] = useState(new Date().toISOString().split('T')[0]);
  const [exeatEscort, setExeatEscort] = useState('');

  // Discipline & Prefects state
  const [discStudentId, setDiscStudentId] = useState(students[0]?.id || '');
  const [discCategory, setDiscCategory] = useState<DisciplineRecord['category']>('General Conduct');
  const [discIncident, setDiscIncident] = useState('');
  const [discAction, setDiscAction] = useState<DisciplineRecord['actionTaken']>('Counseling');
  const [discConductGrade, setDiscConductGrade] = useState<'A' | 'B' | 'C' | 'D' | 'E'>('B');
  const [prefStudentId, setPrefStudentId] = useState(students[0]?.id || '');
  const [prefTitle, setPrefTitle] = useState('');

  // Term Promotion Wizard state
  const canPromoteStudents =
    userRole === 'dos' || userRole === 'head_teacher' || userRole === 'deputy_head' || userRole === 'admin';
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [promoSourceClassId, setPromoSourceClassId] = useState(classes[0]?.id || 'c-s1');
  const [promoDecisions, setPromoDecisions] = useState<Record<string, PromotionDecision>>({});

  useEffect(() => {
    if (globalSearchQuery) setSearch(globalSearchQuery);
  }, [globalSearchQuery]);

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab, subTabTrigger]);

  useEffect(() => {
    setEditingProfile(false);
  }, [selectedProfileId]);

  useEffect(() => {
    if (!canViewStudentFees && profileTab === 'finance') {
      setProfileTab('overview');
    }
    if (!canViewStudentFees && feeFilter !== 'all') {
      setFeeFilter('all');
    }
  }, [canViewStudentFees, profileTab, feeFilter]);

  useEffect(() => {
    if (levelFilter !== 'all' && !activeLevelGroups.includes(levelFilter)) {
      setLevelFilter('all');
    }
    if (classFilter !== 'all' && !classes.some((c) => c.id === classFilter)) {
      setClassFilter('all');
    }
    if (classes.length > 0 && !classes.some((c) => c.id === newStu.classId)) {
      const firstCls = classes[0];
      setNewStu((prev) => ({
        ...prev,
        levelGroup: firstCls.levelGroup,
        classId: firstCls.id,
        stream: firstCls.streams[0] || 'East',
        subjectIds: getDefaultSubjectsForLevel(firstCls.levelGroup),
      }));
    }
  }, [activeLevelGroups, classes, levelFilter, classFilter, newStu.classId]);

  const handlePhotoFileUpload = (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('Please upload a valid image file (PNG or JPG)');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const visibleStudents = useMemo(() => {
    let base = students;
    if (userRole === 'parent') {
      base = students.filter((s) => settings.linkedChildIds.includes(s.id));
    }
    return base.filter((s) => {
      const q = search.trim().toLowerCase();
      if (
        q &&
        !s.fullName.toLowerCase().includes(q) &&
        !s.admissionNo.toLowerCase().includes(q) &&
        !(s.linNumber || '').toLowerCase().includes(q) &&
        !s.parentName.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (classFilter !== 'all' && s.classId !== classFilter) return false;
      const sLevel = s.levelGroup || classes.find((c) => c.id === s.classId)?.levelGroup;
      if (levelFilter !== 'all' && sLevel !== levelFilter) return false;
      if (boardingFilter !== 'all' && s.boardingStatus !== boardingFilter) return false;
      if (feeFilter === 'owing' && s.feesBalance <= 0) return false;
      if (feeFilter === 'cleared' && s.feesBalance > 0) return false;
      return true;
    });
  }, [
    students,
    classes,
    userRole,
    settings.linkedChildIds,
    search,
    classFilter,
    levelFilter,
    boardingFilter,
    feeFilter,
  ]);

  const activeProfile = useMemo(
    () => students.find((s) => s.id === selectedProfileId) || null,
    [students, selectedProfileId]
  );

  const handleLevelChangeInAdmit = (lvl: SchoolLevelGroup) => {
    const matchingClass = classes.find((c) => c.levelGroup === lvl) || classes[0];
    const defaultSubs = getDefaultSubjectsForLevel(lvl);
    const firstCombo = lvl === 'A-Level' ? settings.aLevelCombinations?.[0] : undefined;
    const defaultCombo = firstCombo?.code || '';
    const comboSubs = firstCombo
      ? [...firstCombo.principalSubjectIds, firstCombo.subsidiarySubjectId]
      : defaultSubs;
    setNewStu((prev) => ({
      ...prev,
      levelGroup: lvl,
      classId: matchingClass?.id || prev.classId,
      stream: matchingClass?.streams[0] || prev.stream,
      combination: defaultCombo,
      subjectIds: comboSubs,
      feesBilled: resolveFeeForClass(matchingClass?.id || prev.classId, prev.boardingStatus),
    }));
  };

  const handleAdmitStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canDosManage) {
      onToast('Only the Director of Studies (DOS) can register students.');
      return;
    }
    if (!newStu.fullName.trim()) return;
    const nextNum = students.length + 1;
    const padded = String(nextNum).padStart(3, '0');
    const billedAmount =
      Number(newStu.feesBilled) || resolveFeeForClass(newStu.classId, newStu.boardingStatus);
    const admissionNo = `GH-2026-${padded}`;
    const created: Student = {
      id: `stu-${Date.now()}`,
      admissionNo,
      linNumber: newStu.linNumber.trim() || `LIN-UG-2026-${padded.padStart(4, '0')}`,
      photoUrl: newStu.photoUrl || undefined,
      studentIdCode: `GH-STU-0${padded}`,
      verificationCode: `VER-GH-26-${1100 + nextNum * 17}`,
      schoolPayCode: generateSchoolPayCode(settings.schoolCode, admissionNo),
      conductGrade: 'A',
      fullName: newStu.fullName.trim(),
      gender: newStu.gender,
      dateOfBirth: newStu.dateOfBirth,
      levelGroup: newStu.levelGroup,
      classId: newStu.classId,
      stream: newStu.stream,
      combination: newStu.levelGroup === 'A-Level' ? newStu.combination : undefined,
      subjectIds: newStu.subjectIds,
      boardingStatus: newStu.boardingStatus,
      house: newStu.house,
      parentName: newStu.parentName.trim() || 'Guardian',
      parentPhone: newStu.parentPhone.trim(),
      address: newStu.address.trim(),
      feesBilled: billedAmount,
      feesBalance: billedAmount,
      status: 'Active',
      admissionDate: new Date().toISOString().split('T')[0],
    };
    setStudents((prev) => [created, ...prev]);
    onAddAudit(
      'Student registered by DOS',
      `${created.fullName} (${created.admissionNo} · ${created.levelGroup}) enrolled into ${
        classes.find((c) => c.id === created.classId)?.name || created.classId
      }`,
      'Students'
    );
    onToast(`${created.fullName} registered as ${created.admissionNo}`);
    setShowAdmitModal(false);
    setNewStu((prev) => ({
      ...prev,
      fullName: '',
      linNumber: `LIN-UG-2026-${String(nextNum + 1).padStart(4, '0')}`,
      photoUrl: '',
      parentName: '',
    }));
  };

  const handleAdmissionDecision = (app: AdmissionApplication, decision: 'Approved' | 'Declined') => {
    setAdmissions((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: decision } : a)));
    if (decision === 'Approved') {
      const cls = classes.find((c) => c.id === app.requestedClassId);
      const lvl: SchoolLevelGroup = cls?.levelGroup || 'O-Level';
      const billed = resolveFeeForClass(app.requestedClassId, app.boardingStatus);
      const num = students.length + 1;
      const admNo = `GH-2026-${String(num).padStart(3, '0')}`;
      const newStudent: Student = {
        id: `stu-adm-${Date.now()}`,
        admissionNo: admNo,
        linNumber: `LIN-UG-2026-${String(num).padStart(4, '0')}`,
        studentIdCode: `GH-STU-${String(num).padStart(4, '0')}`,
        verificationCode: `VER-GH-26-${1200 + num * 19}`,
        schoolPayCode: generateSchoolPayCode(settings.schoolCode, admNo),
        conductGrade: 'A',
        fullName: app.applicantName,
        gender: app.gender,
        dateOfBirth: '2012-01-15',
        levelGroup: lvl,
        classId: app.requestedClassId,
        stream: cls?.streams[0] || 'East',
        subjectIds: getDefaultSubjectsForLevel(lvl),
        boardingStatus: app.boardingStatus,
        parentName: app.guardianName,
        parentPhone: app.guardianPhone,
        address: 'Kampala',
        feesBilled: billed,
        feesBalance: billed,
        status: 'Active',
        admissionDate: new Date().toISOString().split('T')[0],
      };
      setStudents((prev) => [newStudent, ...prev]);
      onAddAudit('Admission approved', `${app.applicantName} enrolled as ${newStudent.admissionNo}`, 'Students');
      onToast(`Approved & enrolled ${app.applicantName}`);
    } else {
      onAddAudit('Admission declined', `${app.applicantName} (${app.reference})`, 'Students');
      onToast(`Application ${app.reference} declined`);
    }
  };

  const exportCsv = () => {
    const headers = [
      'Admission No',
      'LIN',
      'Name',
      'Level',
      'Class',
      'Stream',
      'Combination',
      'Boarding',
      'Guardian',
      'Phone',
      ...(canViewStudentFees ? ['Balance (UGX)'] : []),
    ];
    const rows = visibleStudents.map((s) => {
      const cls = classes.find((c) => c.id === s.classId);
      return [
        s.admissionNo,
        s.linNumber || '',
        s.fullName,
        s.levelGroup || cls?.levelGroup || '',
        cls?.name || s.classId,
        s.stream,
        s.combination || '',
        s.boardingStatus,
        s.parentName,
        s.parentPhone,
        ...(canViewStudentFees ? [String(s.feesBalance)] : []),
      ];
    });
    const csv = [headers.join(','), ...rows.map((r) => r.map((x) => `"${x}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `EduFlow_Students_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const levelSubjectsForAdmit = useMemo(() => {
    const cfg = settings.levelSubjects?.[newStu.levelGroup];
    return {
      compulsory: new Set(cfg?.compulsoryIds || []),
      optional: new Set(cfg?.optionalIds || []),
      available: subjects.filter((s) => !s.levels || s.levels.includes(newStu.levelGroup)),
    };
  }, [settings.levelSubjects, subjects, newStu.levelGroup]);

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('directory')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
              subTab === 'directory'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {userRole === 'parent' ? 'My Linked Children' : 'Learner Directory'} ({visibleStudents.length})
          </button>
          {canManageWelfareOrAdmissions && (
            <>
              <button
                type="button"
                onClick={() => setSubTab('admissions')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                  subTab === 'admissions'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Admissions ({admissions.filter((a) => a.status === 'Submitted' || a.status === 'Under Review').length})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('welfare')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                  subTab === 'welfare'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Sickbay &amp; Health ({sickbayVisits.filter((v) => v.outcome !== 'Discharged to Class').length})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('boarding')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                  subTab === 'boarding'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Boarding &amp; Exeat ({exeatPasses.filter((e) => e.status === 'Out' || e.status === 'Overdue').length})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('discipline')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                  subTab === 'discipline'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Discipline &amp; Prefects ({prefects.length})
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          {canPromoteStudents && (
            <button
              type="button"
              onClick={() => {
                setPromoDecisions({});
                setShowPromoteModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-600/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Promote Class
            </button>
          )}
          {canDosManage && (
            <button
              type="button"
              onClick={() => setShowAdmitModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Register Student (DOS)
            </button>
          )}
        </div>
      </div>

      {subTab === 'directory' && (
        <div
          className={`rounded-2xl border p-5 space-y-4 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          {/* Filters */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              canViewStudentFees ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
            } gap-3`}
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, Adm No, LIN, guardian..."
              className={`px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as 'all' | SchoolLevelGroup)}
              aria-label="Filter students by level"
              className={`px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            >
              <option value="all">All Active Levels</option>
              {activeLevelGroups.includes('Primary') && (
                <option value="Primary">Primary (P.1–P.7)</option>
              )}
              {activeLevelGroups.includes('O-Level') && (
                <option value="O-Level">O-Level (S.1–S.4)</option>
              )}
              {activeLevelGroups.includes('A-Level') && (
                <option value="A-Level">A-Level (S.5–S.6)</option>
              )}
            </select>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              aria-label="Filter students by class"
              className={`px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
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
              value={boardingFilter}
              onChange={(e) => setBoardingFilter(e.target.value)}
              aria-label="Filter by day or boarding"
              className={`px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            >
              <option value="all">Day &amp; Boarding</option>
              <option value="Day">Day Only</option>
              <option value="Boarding">Boarding Only</option>
            </select>
            {canViewStudentFees && (
              <select
                value={feeFilter}
                onChange={(e) => setFeeFilter(e.target.value)}
                aria-label="Filter by fee status"
                className={`px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                <option value="all">All Fee Statuses</option>
                <option value="owing">Still Owes Fees</option>
                <option value="cleared">Cleared Fees</option>
              </select>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 pr-3">Learner</th>
                  <th className="py-2.5 pr-3">Adm No / LIN</th>
                  <th className="py-2.5 pr-3">Level &amp; Class</th>
                  <th className="py-2.5 pr-3">Subjects / Combo</th>
                  <th className="py-2.5 pr-3">Guardian</th>
                  {canViewStudentFees && (
                    <th className="py-2.5 pr-3 text-right">Fee Balance</th>
                  )}
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {visibleStudents.map((s) => {
                  const cls = classes.find((c) => c.id === s.classId);
                  const sLevel = s.levelGroup || cls?.levelGroup || 'O-Level';
                  const initials = s.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();
                  return (
                    <tr
                      key={s.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                      onClick={() => {
                        setSelectedProfileId(s.id);
                        setProfileTab('overview');
                        if (userRole === 'parent') {
                          setSettings((prev) => ({ ...prev, activeStudentId: s.id }));
                        }
                      }}
                    >
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          {s.photoUrl ? (
                            <img
                              src={s.photoUrl}
                              alt={s.fullName}
                              className="w-9 h-9 rounded-full object-cover border border-emerald-500/40 shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0">
                              {initials}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">{s.fullName}</div>
                            <div className="text-[11px] text-slate-500">{s.boardingStatus}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          {s.admissionNo}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">{s.linNumber || '—'}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                        <div className="font-medium">
                          {cls?.name || s.classId} ({s.stream})
                        </div>
                        <div className="text-[11px] text-slate-500">{sLevel}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-xs">
                        {s.combination ? (
                          <span className="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300 font-semibold">
                            {s.combination}
                          </span>
                        ) : (
                          <span className="text-slate-500">
                            {s.subjectIds?.length ? `${s.subjectIds.length} subjects` : 'Standard Track'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                        {s.parentName} <span className="text-xs text-slate-400 block">{s.parentPhone}</span>
                      </td>
                      {canViewStudentFees && (
                        <td className="py-2.5 pr-3 text-right font-bold">
                          <span className={s.feesBalance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600'}>
                            {formatUGX(s.feesBalance)}
                          </span>
                        </td>
                      )}
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProfileId(s.id);
                            setProfileTab('overview');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium whitespace-nowrap"
                        >
                          Open Profile
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'admissions' && canManageWelfareOrAdmissions && (
        <div
          className={`rounded-2xl border p-5 space-y-4 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <h3 className="font-semibold text-base">Admissions Applications Queue</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3">Reference</th>
                  <th className="py-2 pr-3">Applicant</th>
                  <th className="py-2 pr-3">Requested Class</th>
                  <th className="py-2 pr-3">Guardian</th>
                  <th className="py-2 pr-3">Submitted</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {admissions.map((app) => (
                  <tr key={app.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{app.reference}</td>
                    <td className="py-2.5 pr-3 font-medium">
                      {app.applicantName} ({app.boardingStatus})
                    </td>
                    <td className="py-2.5 pr-3">
                      {classes.find((c) => c.id === app.requestedClassId)?.name || app.requestedClassId}
                    </td>
                    <td className="py-2.5 pr-3">
                      {app.guardianName} &bull; {app.guardianPhone}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">{formatDateDMY(app.submittedDate)}</td>
                    <td className="py-2.5 pr-3 font-semibold">{app.status}</td>
                    <td className="py-2.5 text-right space-x-2">
                      {(app.status === 'Submitted' || app.status === 'Under Review') && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAdmissionDecision(app, 'Approved')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve &amp; Enroll
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdmissionDecision(app, 'Declined')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-medium"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Decline
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'welfare' && canManageWelfareOrAdmissions && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* School Nurse Sickbay Visit Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!sickSymptoms.trim()) return;
                const stu = students.find((s) => s.id === sickStudentId);
                const now = new Date();
                const today = now.toISOString().split('T')[0];
                const visit: SickbayVisit = {
                  id: `sb-${Date.now()}`,
                  studentId: sickStudentId,
                  date: today,
                  timeIn: now.toTimeString().slice(0, 5),
                  symptoms: sickSymptoms.trim(),
                  diagnosis: sickDiagnosis.trim() || 'Clinical observation',
                  medication: sickMedication.trim() || 'Supportive care & hydration',
                  nurseName: 'Sr. Juliet Nambooze',
                  parentNotified: sickNotifyParent,
                  outcome: sickOutcome,
                };
                setSickbayVisits((prev) => [visit, ...prev]);
                if (sickNotifyParent && stu) {
                  onQueueSms([
                    {
                      recipientName: stu.parentName,
                      phone: stu.parentPhone,
                      studentId: stu.id,
                      channel: 'SMS',
                      message: `${settings.schoolName}: Dear ${stu.parentName}, ${stu.fullName} visited the school sickbay (${visit.diagnosis}). Treatment: ${visit.medication}. Status: ${visit.outcome}.`,
                      category: 'Sickbay',
                    },
                  ]);
                }
                onAddAudit(
                  'Sickbay visit logged',
                  `${stu?.fullName || sickStudentId}: ${visit.diagnosis} (${visit.outcome})`,
                  'Students'
                );
                onToast(
                  sickNotifyParent
                    ? `Sickbay visit logged & Parent SMS queued for ${stu?.fullName}`
                    : `Sickbay visit logged for ${stu?.fullName}`
                );
                setSickSymptoms('');
                setSickDiagnosis('');
                setSickMedication('');
              }}
              className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-emerald-500" />
                Log Sickbay / Clinic Visit
              </h3>
              <select
                value={sickStudentId}
                onChange={(e) => setSickStudentId(e.target.value)}
                aria-label="Select sickbay patient"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({classes.find((c) => c.id === s.classId)?.name})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={sickSymptoms}
                onChange={(e) => setSickSymptoms(e.target.value)}
                placeholder="Symptoms (e.g. Fever 38.4°C, headache)"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <input
                type="text"
                value={sickDiagnosis}
                onChange={(e) => setSickDiagnosis(e.target.value)}
                placeholder="Diagnosis / Lab (e.g. Malaria RDT+, Flu)"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <input
                type="text"
                value={sickMedication}
                onChange={(e) => setSickMedication(e.target.value)}
                placeholder="Medication dispensed (e.g. Coartem + Paracetamol)"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <select
                value={sickOutcome}
                onChange={(e) => setSickOutcome(e.target.value as SickbayVisit['outcome'])}
                aria-label="Clinical outcome"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                <option value="Rest in Sickbay">Rest in Sickbay (Observation)</option>
                <option value="Discharged to Class">Discharged Back to Class</option>
                <option value="Referred to Hospital">Referred to Hospital</option>
                <option value="Sent Home">Sent Home with Parent</option>
              </select>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={sickNotifyParent}
                  onChange={(e) => setSickNotifyParent(e.target.checked)}
                  className="accent-emerald-600"
                />
                <span>Send Parent Sickbay Alert SMS</span>
              </label>
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Save Clinic Visit
              </button>
            </form>

            {/* Clinical Log Table */}
            <div
              className={`lg:col-span-8 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-base">School Sickbay &amp; Nurse Clinical Register</h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {sickbayVisits.length} Total Visit(s)
                </span>
              </div>
              <div className="space-y-2.5">
                {sickbayVisits.map((v) => {
                  const stu = students.find((s) => s.id === v.studentId);
                  return (
                    <div
                      key={v.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="text-sm font-semibold">
                          {stu?.fullName || v.studentId}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            &middot; {v.diagnosis}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Symptoms: {v.symptoms} &middot; Rx: {v.medication}
                        </p>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          {formatDateDMY(v.date)} ({v.timeIn}) &middot; {v.nurseName} &middot;{' '}
                          <span
                            className={
                              v.outcome === 'Discharged to Class'
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-amber-600 dark:text-amber-400 font-semibold'
                            }
                          >
                            {v.outcome}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {stu && (
                          <button
                            type="button"
                            onClick={() => {
                              onQueueSms([
                                {
                                  recipientName: stu.parentName,
                                  phone: stu.parentPhone,
                                  studentId: stu.id,
                                  channel: 'SMS',
                                  message: `${settings.schoolName}: Sickbay update for ${stu.fullName} — ${v.diagnosis}. Status: ${v.outcome}.`,
                                  category: 'Sickbay',
                                },
                              ]);
                              onToast(`Sent Sickbay update SMS to ${stu.parentName}`);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Notify Parent
                          </button>
                        )}
                        {v.outcome !== 'Discharged to Class' && (
                          <button
                            type="button"
                            onClick={() =>
                              setSickbayVisits((prev) =>
                                prev.map((item) =>
                                  item.id === v.id ? { ...item, outcome: 'Discharged to Class' } : item
                                )
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap"
                          >
                            Discharge
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* General Counseling & Welfare Cases */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div
              className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base">Counseling &amp; Family Support Note</h3>
              <select
                value={welfareStudentId}
                onChange={(e) => setWelfareStudentId(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName}
                  </option>
                ))}
              </select>
              <select
                value={welfareCategory}
                onChange={(e) => setWelfareCategory(e.target.value as WelfareCase['category'])}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                <option value="Health">Health Follow-up</option>
                <option value="Counseling">Guidance &amp; Counseling</option>
                <option value="Family Support">Family Support</option>
                <option value="Discipline">Conduct Support</option>
              </select>
              <textarea
                rows={2}
                value={welfareSummary}
                onChange={(e) => setWelfareSummary(e.target.value)}
                placeholder="Write concise guidance & follow-up notes..."
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <button
                type="button"
                onClick={() => {
                  if (!welfareSummary.trim()) return;
                  const entry: WelfareCase = {
                    id: `wf-${Date.now()}`,
                    studentId: welfareStudentId,
                    category: welfareCategory,
                    summary: welfareSummary.trim(),
                    reportedBy: userRole === 'dos' ? 'Director of Studies' : 'Senior Woman / Warden',
                    date: new Date().toISOString().split('T')[0],
                    status: 'Open',
                  };
                  setWelfareCases((prev) => [entry, ...prev]);
                  setWelfareSummary('');
                  onToast('Welfare case recorded');
                }}
                className="w-full py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold"
              >
                Add Welfare Follow-Up
              </button>
            </div>

            <div
              className={`lg:col-span-8 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base">Counseling &amp; Support Cases</h3>
              <div className="space-y-2.5">
                {welfareCases.map((w) => {
                  const stu = students.find((s) => s.id === w.studentId);
                  return (
                    <div
                      key={w.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold">
                          {stu?.fullName || w.studentId} &middot;{' '}
                          <span className="text-emerald-600 dark:text-emerald-400">{w.category}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{w.summary}</p>
                        <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                          {formatDateDMY(w.date)} &middot; {w.reportedBy}
                        </div>
                      </div>
                      {w.status === 'Open' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setWelfareCases((prev) =>
                              prev.map((item) => (item.id === w.id ? { ...item, status: 'Closed' } : item))
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium"
                        >
                          Mark Resolved
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400">Closed</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOARDING HOUSES & EXEAT GATE PASSES */}
      {subTab === 'boarding' && canManageWelfareOrAdmissions && (
        <div className="space-y-6">
          {/* Dormitory Occupancy Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {dormitories.map((d) => {
              const assignedCount = students.filter(
                (s) => s.boardingStatus === 'Boarding' && s.house === d.name
              ).length;
              const pct = Math.min(100, Math.round((assignedCount / Math.max(1, d.totalBeds)) * 100));
              return (
                <div
                  key={d.id}
                  className={`rounded-2xl border p-4 space-y-2 ${
                    darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-sm">{d.name} House</span>
                    <span className="text-slate-500">{d.gender}</span>
                  </div>
                  <div className="text-xs text-slate-500 truncate">{d.matronOrWarden}</div>
                  <div className="text-sm font-bold tabular-nums">
                    {assignedCount} / {d.totalBeds} Beds ({pct}%)
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Assign Bed / Room */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const stu = students.find((s) => s.id === dormStudentId);
                if (!stu) return;
                setStudents((prev) =>
                  prev.map((s) =>
                    s.id === dormStudentId
                      ? {
                          ...s,
                          boardingStatus: 'Boarding',
                          house: dormHouseName,
                          dormRoom: dormRoomInput.trim() || 'Room A-1',
                          bedNo: dormBedInput.trim() || 'B-01',
                        }
                      : s
                  )
                );
                onAddAudit(
                  'Dormitory bed assigned',
                  `${stu.fullName} allocated ${dormHouseName} · ${dormRoomInput} · Bed ${dormBedInput}`,
                  'Students'
                );
                onToast(`Assigned ${stu.fullName} to ${dormHouseName} (${dormRoomInput}, ${dormBedInput})`);
              }}
              className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base flex items-center gap-2">
                <BedDouble className="w-4 h-4 text-emerald-500" />
                Allocate House &amp; Bed
              </h3>
              <select
                value={dormStudentId}
                onChange={(e) => setDormStudentId(e.target.value)}
                aria-label="Select student for bed allocation"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.boardingStatus})
                  </option>
                ))}
              </select>
              <select
                value={dormHouseName}
                onChange={(e) => setDormHouseName(e.target.value)}
                aria-label="Select dormitory house"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                {dormitories.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name} ({d.gender} · {d.wing})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={dormRoomInput}
                  onChange={(e) => setDormRoomInput(e.target.value)}
                  placeholder="Room (e.g. Room B-04)"
                  className={`px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="text"
                  value={dormBedInput}
                  onChange={(e) => setDormBedInput(e.target.value)}
                  placeholder="Bed No (e.g. B-14)"
                  className={`px-3 py-2 rounded-xl border text-xs font-mono ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Save Bed Allocation
              </button>
            </form>

            {/* Boarding Roster */}
            <div
              className={`lg:col-span-8 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base">Boarders House &amp; Bed Assignment</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 pr-3">Boarder</th>
                      <th className="py-2 pr-3">Class</th>
                      <th className="py-2 pr-3">House</th>
                      <th className="py-2 pr-3">Room</th>
                      <th className="py-2">Bed No</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                    {students
                      .filter((s) => s.boardingStatus === 'Boarding')
                      .map((s) => (
                        <tr key={s.id}>
                          <td className="py-2 pr-3 font-medium">{s.fullName}</td>
                          <td className="py-2 pr-3 text-slate-500">
                            {classes.find((c) => c.id === s.classId)?.name}
                          </td>
                          <td className="py-2 pr-3 font-semibold text-emerald-600 dark:text-emerald-400">
                            {s.house || 'Unassigned'}
                          </td>
                          <td className="py-2 pr-3">{s.dormRoom || '—'}</td>
                          <td className="py-2 font-mono text-xs">{s.bedNo || '—'}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Exeat Gate Passes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!exeatReason.trim()) return;
                const stu = students.find((s) => s.id === exeatStudentId);
                const today = new Date().toISOString().split('T')[0];
                const permit: ExeatPass = {
                  id: `ex-pass-${Date.now()}`,
                  studentId: exeatStudentId,
                  permitCode: `EXT-${new Date().getFullYear()}-${String(exeatPasses.length + 21).padStart(3, '0')}`,
                  reason: exeatReason.trim(),
                  destination: exeatDestination.trim() || 'Home / Guardian Care',
                  departureDate: today,
                  expectedReturnDate: exeatReturnDate || today,
                  issuedBy: userRole === 'head_teacher' ? 'Head Teacher' : 'Deputy Head / Warden',
                  guardianEscort: exeatEscort.trim() || stu?.parentName || 'Parent',
                  guardianPhone: stu?.parentPhone || '',
                  status: 'Out',
                };
                setExeatPasses((prev) => [permit, ...prev]);
                if (stu) {
                  onQueueSms([
                    {
                      recipientName: stu.parentName,
                      phone: stu.parentPhone,
                      studentId: stu.id,
                      channel: 'SMS',
                      message: `${settings.schoolName}: Exeat Gate Pass ${permit.permitCode} issued for ${stu.fullName} (${permit.reason}). Expected back: ${formatDateDMY(permit.expectedReturnDate)}.`,
                      category: 'Broadcast',
                    },
                  ]);
                }
                onAddAudit('Exeat pass issued', `${permit.permitCode} for ${stu?.fullName}`, 'Students');
                onToast(`Issued Exeat Permit ${permit.permitCode} & notified guardian`);
                setExeatReason('');
                setExeatEscort('');
              }}
              className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base flex items-center gap-2">
                <Ticket className="w-4 h-4 text-emerald-500" />
                Issue Exeat Gate Permit
              </h3>
              <select
                value={exeatStudentId}
                onChange={(e) => setExeatStudentId(e.target.value)}
                aria-label="Select student for exeat pass"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.boardingStatus})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={exeatReason}
                onChange={(e) => setExeatReason(e.target.value)}
                placeholder="Reason (e.g. Medical checkup, family event)"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <input
                type="text"
                value={exeatDestination}
                onChange={(e) => setExeatDestination(e.target.value)}
                placeholder="Destination (e.g. Kampala / Home)"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Return Date</label>
                  <input
                    type="date"
                    value={exeatReturnDate}
                    onChange={(e) => setExeatReturnDate(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-xl border text-xs ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Escort / Parent</label>
                  <input
                    type="text"
                    value={exeatEscort}
                    onChange={(e) => setExeatEscort(e.target.value)}
                    placeholder="Guardian name"
                    className={`w-full px-2.5 py-1.5 rounded-xl border text-xs ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Issue Pass &amp; Notify Parent
              </button>
            </form>

            <div
              className={`lg:col-span-8 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base">Active &amp; Past Exeat Gate Passes</h3>
              <div className="space-y-2.5">
                {exeatPasses.map((pass) => {
                  const stu = students.find((s) => s.id === pass.studentId);
                  return (
                    <div
                      key={pass.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold">
                          <span className="font-mono text-emerald-600 dark:text-emerald-400 mr-2">
                            {pass.permitCode}
                          </span>
                          {stu?.fullName || pass.studentId}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          {pass.reason} &middot; Escort: {pass.guardianEscort}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                          Out: {formatDateDMY(pass.departureDate)} &middot; Expected:{' '}
                          {formatDateDMY(pass.expectedReturnDate)} &middot; Status:{' '}
                          <strong
                            className={
                              pass.status === 'Returned'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }
                          >
                            {pass.status}
                          </strong>
                        </div>
                      </div>
                      {pass.status !== 'Returned' && (
                        <button
                          type="button"
                          onClick={() => {
                            setExeatPasses((prev) =>
                              prev.map((x) => (x.id === pass.id ? { ...x, status: 'Returned' } : x))
                            );
                            onToast(`Marked ${stu?.fullName || 'learner'} returned to campus`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap"
                        >
                          Mark Returned
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DISCIPLINE CASE FILE & PREFECT LEADERSHIP */}
      {subTab === 'discipline' && canManageWelfareOrAdmissions && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!discIncident.trim()) return;
                const stu = students.find((s) => s.id === discStudentId);
                const rec: DisciplineRecord = {
                  id: `disc-${Date.now()}`,
                  studentId: discStudentId,
                  date: new Date().toISOString().split('T')[0],
                  category: discCategory,
                  description: discIncident.trim(),
                  actionTaken: discAction,
                  conductGradeImpact: discConductGrade,
                  recordedBy: userRole === 'dos' ? 'Director of Studies' : 'Deputy Head / Disciplinary Committee',
                  status: 'Open',
                };
                setDisciplineRecords((prev) => [rec, ...prev]);
                setStudents((prev) =>
                  prev.map((s) => (s.id === discStudentId ? { ...s, conductGrade: discConductGrade } : s))
                );
                onAddAudit(
                  'Conduct record logged',
                  `${stu?.fullName}: ${rec.category} (Conduct Grade ${discConductGrade})`,
                  'Students'
                );
                onToast(`Logged conduct record & set ${stu?.fullName}'s report conduct grade to ${discConductGrade}`);
                setDiscIncident('');
              }}
              className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-emerald-500" />
                Log Conduct &amp; Discipline Case
              </h3>
              <select
                value={discStudentId}
                onChange={(e) => setDiscStudentId(e.target.value)}
                aria-label="Select student for discipline log"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} (Conduct {s.conductGrade || 'A'})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={discCategory}
                  onChange={(e) => setDiscCategory(e.target.value as DisciplineRecord['category'])}
                  aria-label="Conduct category"
                  className={`px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="General Conduct">General Conduct</option>
                  <option value="Dress Code">Dress Code</option>
                  <option value="Late Coming">Late Coming</option>
                  <option value="Bullying / Fighting">Bullying / Fighting</option>
                  <option value="Property Damage">Property Damage</option>
                  <option value="Academic Dishonesty">Academic Dishonesty</option>
                </select>
                <select
                  value={discConductGrade}
                  onChange={(e) => setDiscConductGrade(e.target.value as 'A' | 'B' | 'C' | 'D' | 'E')}
                  aria-label="Updated report conduct grade"
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="A">Conduct A (Exemplary)</option>
                  <option value="B">Conduct B (Good)</option>
                  <option value="C">Conduct C (Fair)</option>
                  <option value="D">Conduct D (Probation)</option>
                  <option value="E">Conduct E (Critical)</option>
                </select>
              </div>
              <select
                value={discAction}
                onChange={(e) => setDiscAction(e.target.value as DisciplineRecord['actionTaken'])}
                aria-label="Action taken"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                <option value="Verbal Warning">Verbal Warning</option>
                <option value="Counseling">Guidance &amp; Counseling</option>
                <option value="Community Work">Campus Community Work</option>
                <option value="Parent Summons">Parent / Guardian Summons</option>
                <option value="Suspension">Suspension Review</option>
              </select>
              <input
                type="text"
                required
                value={discIncident}
                onChange={(e) => setDiscIncident(e.target.value)}
                placeholder="Incident or conduct details..."
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Record Conduct &amp; Update Report Grade
              </button>
            </form>

            <div
              className={`lg:col-span-8 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base">Student Conduct &amp; Discipline Register</h3>
              <div className="space-y-2.5">
                {disciplineRecords.map((rec) => {
                  const stu = students.find((s) => s.id === rec.studentId);
                  return (
                    <div
                      key={rec.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold">
                          {stu?.fullName || rec.studentId} &middot;{' '}
                          <span className="text-emerald-600 dark:text-emerald-400">{rec.category}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          {rec.description} &rarr; Action: {rec.actionTaken}
                        </p>
                        <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                          {formatDateDMY(rec.date)} &middot; {rec.status} &middot; {rec.recordedBy}
                        </div>
                      </div>
                      <div className="text-xs font-bold tabular-nums">
                        Report Conduct:{' '}
                        <span className="text-emerald-600 dark:text-emerald-400">{rec.conductGradeImpact}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Prefects & Student Council Leadership */}
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-base flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-500" />
                  Prefect Body &amp; Student Council ({settings.academicYear})
                </h3>
                <p className="text-xs text-slate-500">
                  Appointed student leaders across academics, dining, sports, and dormitory houses
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!prefTitle.trim()) return;
                  const stu = students.find((s) => s.id === prefStudentId);
                  setPrefects((prev) => [
                    ...prev,
                    {
                      id: `pref-${Date.now()}`,
                      studentId: prefStudentId,
                      title: prefTitle.trim(),
                      houseOrArea: stu?.house ? `${stu.house} House` : 'Whole School',
                      term: settings.currentTerm,
                      status: 'Active',
                    },
                  ]);
                  onToast(`Appointed ${stu?.fullName || 'learner'} as ${prefTitle.trim()}`);
                  setPrefTitle('');
                }}
                className="flex flex-wrap items-center gap-2 text-xs"
              >
                <select
                  value={prefStudentId}
                  onChange={(e) => setPrefStudentId(e.target.value)}
                  aria-label="Select student for prefect appointment"
                  className={`px-3 py-1.5 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={prefTitle}
                  onChange={(e) => setPrefTitle(e.target.value)}
                  placeholder="Post (e.g. Dining Prefect)"
                  className={`px-3 py-1.5 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold whitespace-nowrap"
                >
                  + Appoint Prefect
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {prefects.map((p) => {
                const stu = students.find((s) => s.id === p.studentId);
                const cls = classes.find((c) => c.id === stu?.classId);
                return (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                        {p.title}
                      </div>
                      <div className="font-semibold text-sm mt-0.5 truncate">{stu?.fullName || p.studentId}</div>
                      <div className="text-[11px] text-slate-500">
                        {cls?.name || stu?.classId} &middot; {p.houseOrArea}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrefects((prev) => prev.filter((item) => item.id !== p.id))}
                      aria-label={`Remove ${p.title}`}
                      className="text-slate-400 hover:text-rose-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TERM-TO-TERM & YEAR-END PROMOTION WIZARD MODAL */}
      {showPromoteModal && canPromoteStudents && (() => {
        const promoSourceClass = classes.find((c) => c.id === promoSourceClassId) || classes[0];
        const promoPlan = computeStudentPromotionPlan({
          students,
          classes,
          exams,
          marks,
          examSets,
          aoiAssessments,
          passMark: settings.passMark,
          classFilterId: promoSourceClass?.id || promoSourceClassId,
        });

        const getEffectiveDecision = (studentId: string, recommended: PromotionDecision) =>
          promoDecisions[studentId] || recommended;

        const handleApplyPromotions = () => {
          if (promoPlan.length === 0) return;
          const updates = new Map<
            string,
            {
              decision: PromotionDecision;
              nextClassId: string | null;
            }
          >();
          promoPlan.forEach((item) => {
            const dec = getEffectiveDecision(item.studentId, item.decision);
            updates.set(item.studentId, {
              decision: dec,
              nextClassId: dec === 'Promote' ? item.toClassId : null,
            });
          });

          setStudents((prev) =>
            prev.map((s) => {
              const u = updates.get(s.id);
              if (!u) return s;
              if (u.decision === 'Graduate') {
                return { ...s, status: 'Graduated' };
              }
              if (u.decision === 'Promote' && u.nextClassId) {
                const nextCls = classes.find((c) => c.id === u.nextClassId);
                const nextBilled = resolveFeeForClass(u.nextClassId, s.boardingStatus);
                return {
                  ...s,
                  classId: u.nextClassId,
                  levelGroup: nextCls?.levelGroup || s.levelGroup,
                  stream: nextCls?.streams.includes(s.stream)
                    ? s.stream
                    : nextCls?.streams[0] || s.stream,
                  feesBilled: nextBilled,
                  feesBalance: Math.max(0, s.feesBalance) + nextBilled,
                };
              }
              return s;
            })
          );

          const promotedCount = [...updates.values()].filter((u) => u.decision === 'Promote').length;
          const gradCount = [...updates.values()].filter((u) => u.decision === 'Graduate').length;
          onAddAudit(
            'Class promotion executed',
            `${promoSourceClass?.name}: ${promotedCount} promoted, ${gradCount} graduated`,
            'Students'
          );
          onToast(
            `Applied promotion for ${promoSourceClass?.name}: ${promotedCount} promoted, ${gradCount} graduated`
          );
          setShowPromoteModal(false);
        };

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div
              className={`w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border overflow-hidden ${
                darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-xl'
              }`}
            >
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-base flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-500" />
                    End-of-Year Promotion &amp; Graduation Wizard
                  </h3>
                  <p className="text-xs text-slate-500">
                    Recommendations use term exam averages vs {settings.passMark}% pass mark. Candidate classes (P.7, S.4, S.6) graduate automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPromoteModal(false)}
                  aria-label="Close promotion wizard"
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 flex-1 overflow-y-auto space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-medium text-slate-500">Source Class:</span>
                    <select
                      value={promoSourceClass?.id || ''}
                      onChange={(e) => {
                        setPromoSourceClassId(e.target.value);
                        setPromoDecisions({});
                      }}
                      aria-label="Select class to promote"
                      className={`px-3 py-2 rounded-xl border ${
                        darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                      }`}
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.levelGroup})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {promoPlan.length} Active Learner(s)
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-2 pr-3">Learner</th>
                        <th className="py-2 pr-3 text-right">Term Avg</th>
                        <th className="py-2 pr-3">Next Destination</th>
                        <th className="py-2 text-right">Final Decision</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                      {promoPlan.map((item) => {
                        const eff = getEffectiveDecision(item.studentId, item.decision);
                        return (
                          <tr key={item.studentId}>
                            <td className="py-2.5 pr-3 font-medium">
                              {item.studentName}{' '}
                              <span className="text-[11px] font-mono text-slate-400">{item.admissionNo}</span>
                            </td>
                            <td className="py-2.5 pr-3 text-right font-semibold">
                              {item.averageScore !== null ? `${item.averageScore}%` : '—'}
                            </td>
                            <td className="py-2.5 pr-3 text-xs text-slate-600 dark:text-slate-300">
                              {eff === 'Graduate'
                                ? item.toClassName
                                : eff === 'Repeat'
                                ? `Stay in ${promoSourceClass?.name}`
                                : item.toClassName}
                            </td>
                            <td className="py-2.5 text-right">
                              <select
                                value={eff}
                                onChange={(e) =>
                                  setPromoDecisions((prev) => ({
                                    ...prev,
                                    [item.studentId]: e.target.value as PromotionDecision,
                                  }))
                                }
                                aria-label={`Promotion decision for ${item.studentName}`}
                                className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                                }`}
                              >
                                {item.toClassId && <option value="Promote">Promote</option>}
                                <option value="Repeat">Repeat Class</option>
                                <option value="Graduate">Graduate</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                      {promoPlan.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-slate-500 text-xs">
                            No active learners in {promoSourceClass?.name || 'selected class'}.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPromoteModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={promoPlan.length === 0}
                  onClick={handleApplyPromotions}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  Apply Class Promotions
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* DOS Register New Student Modal (Photo, Level, Class/Stream, Subjects, A-Level Combo) */}
      {showAdmitModal && canDosManage && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAdmitStudent}
            className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xl'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-emerald-500" />
                  DOS Learner Registration &amp; Academic Placement
                </h3>
                <p className="text-xs text-slate-500">
                  Assign student passport photo, school level, class, stream, and enrolled subjects
                </p>
              </div>
              <button type="button" onClick={() => setShowAdmitModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* DOS Photo Uploader */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4">
              {newStu.photoUrl ? (
                <img
                  src={newStu.photoUrl}
                  alt="Student preview"
                  className="w-16 h-16 rounded-xl object-cover border border-emerald-500"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-400">
                  <Camera className="w-6 h-6" />
                </div>
              )}
              <div className="flex-1 min-w-[200px] space-y-1.5 text-xs">
                <div className="font-semibold">Student Passport Photo (DOS Upload Only)</div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700">
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handlePhotoFileUpload(e.target.files?.[0], (url) =>
                          setNewStu((prev) => ({ ...prev, photoUrl: url }))
                        )
                      }
                    />
                  </label>
                  {newStu.photoUrl && (
                    <button
                      type="button"
                      onClick={() => setNewStu((prev) => ({ ...prev, photoUrl: '' }))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-300 text-rose-600 font-medium"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block mb-1 font-medium">Full Name</label>
                <input
                  required
                  type="text"
                  value={newStu.fullName}
                  onChange={(e) => setNewStu({ ...newStu, fullName: e.target.value })}
                  placeholder="e.g. Nakato Grace"
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">LIN Number (EMIS Uganda)</label>
                <input
                  type="text"
                  value={newStu.linNumber}
                  onChange={(e) => setNewStu({ ...newStu, linNumber: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">Gender</label>
                <select
                  value={newStu.gender}
                  onChange={(e) => setNewStu({ ...newStu, gender: e.target.value as 'Male' | 'Female' })}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium">School Level</label>
                <select
                  value={newStu.levelGroup}
                  onChange={(e) => handleLevelChangeInAdmit(e.target.value as SchoolLevelGroup)}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {activeLevelGroups.includes('Primary') && (
                    <option value="Primary">Primary (P.1–P.7)</option>
                  )}
                  {activeLevelGroups.includes('O-Level') && (
                    <option value="O-Level">O-Level (S.1–S.4)</option>
                  )}
                  {activeLevelGroups.includes('A-Level') && (
                    <option value="A-Level">A-Level (S.5–S.6)</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium">Class</label>
                <select
                  value={newStu.classId}
                  onChange={(e) => {
                    const clsId = e.target.value;
                    const clsObj = classes.find((c) => c.id === clsId);
                    const nextLevel = clsObj?.levelGroup || newStu.levelGroup;
                    setNewStu({
                      ...newStu,
                      classId: clsId,
                      levelGroup: nextLevel,
                      stream: clsObj?.streams[0] || 'East',
                      subjectIds:
                        nextLevel !== newStu.levelGroup
                          ? getDefaultSubjectsForLevel(nextLevel)
                          : newStu.subjectIds,
                      feesBilled: resolveFeeForClass(clsId, newStu.boardingStatus),
                    });
                  }}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.levelGroup})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium">Stream</label>
                <select
                  value={newStu.stream}
                  onChange={(e) => setNewStu({ ...newStu, stream: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {(classes.find((c) => c.id === newStu.classId)?.streams || ['East', 'West']).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {newStu.levelGroup === 'A-Level' && (
                <div className="sm:col-span-2">
                  <label className="block mb-1 font-medium">A-Level Subject Combination</label>
                  <select
                    value={newStu.combination}
                    onChange={(e) => {
                      const code = e.target.value;
                      const combo = settings.aLevelCombinations?.find((c) => c.code === code);
                      setNewStu((prev) => ({
                        ...prev,
                        combination: code,
                        subjectIds: combo
                          ? [...combo.principalSubjectIds, combo.subsidiarySubjectId]
                          : prev.subjectIds,
                      }));
                    }}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    <option value="">Select A-Level combination...</option>
                    {(settings.aLevelCombinations || []).map((combo) => (
                      <option key={combo.id} value={combo.code}>
                        {combo.code} — {combo.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block mb-1 font-medium">Day / Boarding</label>
                <select
                  value={newStu.boardingStatus}
                  onChange={(e) => {
                    const b = e.target.value as BoardingStatus;
                    setNewStu({
                      ...newStu,
                      boardingStatus: b,
                      feesBilled: resolveFeeForClass(newStu.classId, b),
                    });
                  }}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="Day">Day</option>
                  <option value="Boarding">Boarding</option>
                </select>
              </div>
              {canViewStudentFees && (
                <div>
                  <label className="block mb-1 font-medium">Term Fee Billed (UGX)</label>
                  <input
                    type="number"
                    value={newStu.feesBilled}
                    onChange={(e) => setNewStu({ ...newStu, feesBilled: Number(e.target.value) || 0 })}
                    className={`w-full px-3 py-2 rounded-xl border tabular-nums ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
              )}
              <div>
                <label className="block mb-1 font-medium">Guardian Name</label>
                <input
                  required
                  type="text"
                  value={newStu.parentName}
                  onChange={(e) => setNewStu({ ...newStu, parentName: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">Guardian Phone</label>
                <input
                  required
                  type="text"
                  value={newStu.parentPhone}
                  onChange={(e) => setNewStu({ ...newStu, parentPhone: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>

              {/* Subject Enrollment Picker */}
              <div className="sm:col-span-2 space-y-2 pt-1">
                <label className="block font-semibold">
                  Subjects Enrolled ({newStu.levelGroup}) — Compulsory &amp; Optional
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  {levelSubjectsForAdmit.available.map((sub) => {
                    const checked = newStu.subjectIds.includes(sub.id);
                    const isComp =
                      levelSubjectsForAdmit.compulsory.has(sub.id) || sub.isCompulsory;
                    return (
                      <label
                        key={sub.id}
                        className="flex items-center gap-2 text-[11px] cursor-pointer p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewStu((prev) => ({
                              ...prev,
                              subjectIds: checked
                                ? prev.subjectIds.filter((id) => id !== sub.id)
                                : [...prev.subjectIds, sub.id],
                            }))
                          }
                          className="accent-emerald-600"
                        />
                        <span className="truncate font-medium">{sub.name}</span>
                        <span
                          className={`ml-auto text-[10px] px-1.5 rounded ${
                            isComp
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {isComp ? 'Comp' : 'Opt'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdmitModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Register &amp; Enroll Student
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 8-Tab Student Profile Modal */}
      {activeProfile && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div
            className={`w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border overflow-hidden ${
              darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Header with Photo, LIN & Combination */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {activeProfile.photoUrl ? (
                  <img
                    src={activeProfile.photoUrl}
                    alt={activeProfile.fullName}
                    className="w-14 h-14 rounded-xl object-cover border-2 border-emerald-500/50 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 font-bold text-lg flex items-center justify-center shrink-0">
                    {activeProfile.fullName
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold truncate">{activeProfile.fullName}</h3>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                      {activeProfile.levelGroup ||
                        classes.find((c) => c.id === activeProfile.classId)?.levelGroup ||
                        'O-Level'}
                    </span>
                    {activeProfile.combination && (
                      <span className="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[11px] font-semibold">
                        {activeProfile.combination}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {activeProfile.admissionNo}
                    {activeProfile.linNumber ? ` • ${activeProfile.linNumber}` : ''} &bull;{' '}
                    {classes.find((c) => c.id === activeProfile.classId)?.name} ({activeProfile.stream}) &bull;{' '}
                    {activeProfile.boardingStatus}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfileId(null)}
                aria-label="Close student profile"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Tabs */}
            <div className="px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5 bg-slate-50 dark:bg-slate-950">
              {(
                [
                  { id: 'overview', label: '1. Overview' },
                  { id: 'academics', label: '2. Academics' },
                  { id: 'attendance', label: '3. Attendance' },
                  ...(canViewStudentFees ? [{ id: 'finance' as const, label: '4. Finance' }] : []),
                  { id: 'report', label: canViewStudentFees ? '5. Report Card' : '4. Report Card' },
                  { id: 'timetable', label: canViewStudentFees ? '6. Timetable' : '5. Timetable' },
                  { id: 'id', label: canViewStudentFees ? '7. Digital ID' : '6. Digital ID' },
                  { id: 'documents', label: canViewStudentFees ? '8. Documents' : '7. Documents' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setProfileTab(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    profileTab === t.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {profileTab === 'overview' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-semibold text-base">Student Academic &amp; Personal Profile</h4>
                    {canDosManage && (
                      <button
                        type="button"
                        onClick={() => setEditingProfile((v) => !v)}
                        className="px-3 py-1.5 rounded-xl border border-emerald-500/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                      >
                        {editingProfile ? 'Done Editing' : 'Edit Profile / Photo / Subjects (DOS)'}
                      </button>
                    )}
                  </div>

                  {editingProfile && canDosManage ? (
                    <div className="space-y-4 p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/5 text-xs">
                      {/* Photo upload bar inside profile editor */}
                      <div className="flex flex-wrap items-center gap-3 pb-3 border-b border-emerald-500/20">
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700">
                          <Camera className="w-3.5 h-3.5" />
                          {activeProfile.photoUrl ? 'Change Student Photo' : 'Upload Student Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handlePhotoFileUpload(e.target.files?.[0], (url) => {
                                setStudents((prev) =>
                                  prev.map((s) => (s.id === activeProfile.id ? { ...s, photoUrl: url } : s))
                                );
                                onAddAudit('Student photo updated', activeProfile.fullName, 'Students');
                                onToast('Updated student passport photo');
                              })
                            }
                          />
                        </label>
                        {activeProfile.photoUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setStudents((prev) =>
                                prev.map((s) => (s.id === activeProfile.id ? { ...s, photoUrl: undefined } : s))
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-rose-400 text-rose-600 font-medium"
                          >
                            Remove Photo
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-slate-500 mb-1">Full Name</label>
                          <input
                            type="text"
                            value={activeProfile.fullName}
                            onChange={(e) =>
                              setStudents((prev) =>
                                prev.map((s) =>
                                  s.id === activeProfile.id ? { ...s, fullName: e.target.value } : s
                                )
                              )
                            }
                            className={`w-full px-3 py-2 rounded-xl border ${
                              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                            }`}
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">LIN Number</label>
                          <input
                            type="text"
                            value={activeProfile.linNumber || ''}
                            onChange={(e) =>
                              setStudents((prev) =>
                                prev.map((s) =>
                                  s.id === activeProfile.id ? { ...s, linNumber: e.target.value } : s
                                )
                              )
                            }
                            className={`w-full px-3 py-2 rounded-xl border font-mono ${
                              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                            }`}
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Level Group</label>
                          <select
                            value={
                              activeProfile.levelGroup ||
                              classes.find((c) => c.id === activeProfile.classId)?.levelGroup ||
                              'O-Level'
                            }
                            onChange={(e) => {
                              const lvl = e.target.value as SchoolLevelGroup;
                              setStudents((prev) =>
                                prev.map((s) =>
                                  s.id === activeProfile.id
                                    ? {
                                        ...s,
                                        levelGroup: lvl,
                                        combination: lvl === 'A-Level' ? s.combination : undefined,
                                      }
                                    : s
                                )
                              );
                            }}
                            className={`w-full px-3 py-2 rounded-xl border ${
                              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                            }`}
                          >
                            {activeLevelGroups.map((lvl) => (
                              <option key={lvl} value={lvl}>
                                {lvl}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Class (Promote / Transfer)</label>
                          <select
                            value={activeProfile.classId}
                            onChange={(e) => {
                              const nextClassId = e.target.value;
                              const nextCls = classes.find((c) => c.id === nextClassId);
                              setStudents((prev) =>
                                prev.map((s) =>
                                  s.id === activeProfile.id
                                    ? {
                                        ...s,
                                        classId: nextClassId,
                                        levelGroup: nextCls?.levelGroup || s.levelGroup,
                                        stream: nextCls?.streams.includes(s.stream)
                                          ? s.stream
                                          : nextCls?.streams[0] || s.stream,
                                      }
                                    : s
                                )
                              );
                              onAddAudit(
                                'Student class updated',
                                `${activeProfile.fullName} moved to ${nextCls?.name || nextClassId}`,
                                'Students'
                              );
                              onToast('Updated student class');
                            }}
                            className={`w-full px-3 py-2 rounded-xl border ${
                              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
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
                          <label className="block text-slate-500 mb-1">Stream</label>
                          <select
                            value={activeProfile.stream}
                            onChange={(e) =>
                              setStudents((prev) =>
                                prev.map((s) =>
                                  s.id === activeProfile.id ? { ...s, stream: e.target.value } : s
                                )
                              )
                            }
                            className={`w-full px-3 py-2 rounded-xl border ${
                              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                            }`}
                          >
                            {(classes.find((c) => c.id === activeProfile.classId)?.streams || ['East', 'West']).map(
                              (st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Boarding Status</label>
                          <select
                            value={activeProfile.boardingStatus}
                            onChange={(e) =>
                              setStudents((prev) =>
                                prev.map((s) =>
                                  s.id === activeProfile.id
                                    ? { ...s, boardingStatus: e.target.value as BoardingStatus }
                                    : s
                                )
                              )
                            }
                            className={`w-full px-3 py-2 rounded-xl border ${
                              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                            }`}
                          >
                            <option value="Day">Day</option>
                            <option value="Boarding">Boarding</option>
                          </select>
                        </div>
                        {(activeProfile.levelGroup === 'A-Level' ||
                          classes.find((c) => c.id === activeProfile.classId)?.levelGroup === 'A-Level') && (
                          <div>
                            <label className="block text-slate-500 mb-1">A-Level Combination</label>
                            <select
                              value={activeProfile.combination || ''}
                              onChange={(e) => {
                                const code = e.target.value;
                                const combo = settings.aLevelCombinations?.find((c) => c.code === code);
                                setStudents((prev) =>
                                  prev.map((s) =>
                                    s.id === activeProfile.id
                                      ? {
                                          ...s,
                                          combination: code,
                                          subjectIds: combo
                                            ? [...combo.principalSubjectIds, combo.subsidiarySubjectId]
                                            : s.subjectIds,
                                        }
                                      : s
                                  )
                                );
                              }}
                              className={`w-full px-3 py-2 rounded-xl border ${
                                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                              }`}
                            >
                              <option value="">Select combination...</option>
                              {(settings.aLevelCombinations || []).map((c) => (
                                <option key={c.id} value={c.code}>
                                  {c.code} — {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        <div>
                          <label className="block text-slate-500 mb-1">Guardian Phone</label>
                          <input
                            type="text"
                            value={activeProfile.parentPhone}
                            onChange={(e) =>
                              setStudents((prev) =>
                                prev.map((s) =>
                                  s.id === activeProfile.id ? { ...s, parentPhone: e.target.value } : s
                                )
                              )
                            }
                            className={`w-full px-3 py-2 rounded-xl border ${
                              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                            }`}
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Home Address</label>
                          <input
                            type="text"
                            value={activeProfile.address}
                            onChange={(e) =>
                              setStudents((prev) =>
                                prev.map((s) =>
                                  s.id === activeProfile.id ? { ...s, address: e.target.value } : s
                                )
                              )
                            }
                            className={`w-full px-3 py-2 rounded-xl border ${
                              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                            }`}
                          />
                        </div>
                      </div>

                      {/* Subject assignment checkboxes */}
                      <div>
                        <label className="block text-slate-500 mb-1.5 font-semibold">
                          Enrolled Subjects (Click to toggle)
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {subjects.map((sub) => {
                            const selected = (activeProfile.subjectIds || []).includes(sub.id);
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() =>
                                  setStudents((prev) =>
                                    prev.map((s) => {
                                      if (s.id !== activeProfile.id) return s;
                                      const cur = s.subjectIds || [];
                                      return {
                                        ...s,
                                        subjectIds: selected
                                          ? cur.filter((id) => id !== sub.id)
                                          : [...cur, sub.id],
                                      };
                                    })
                                  )
                                }
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
                                  selected
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'border-slate-300 dark:border-slate-700 text-slate-500'
                                }`}
                              >
                                {sub.code} &bull; {sub.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                          <div className="text-xs text-slate-500">Gender &amp; DOB</div>
                          <div className="font-semibold mt-1">
                            {activeProfile.gender} &bull; {formatDateDMY(activeProfile.dateOfBirth)}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                          <div className="text-xs text-slate-500">Guardian Contact</div>
                          <div className="font-semibold mt-1">{activeProfile.parentName}</div>
                          <div className="text-xs text-slate-500">{activeProfile.parentPhone}</div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                          <div className="text-xs text-slate-500">Home Address &amp; House</div>
                          <div className="font-semibold mt-1">
                            {activeProfile.address}
                            {activeProfile.house ? ` • ${activeProfile.house} House` : ''}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                          <div className="text-xs text-slate-500">Boarding Dorm &amp; Conduct</div>
                          <div className="font-semibold mt-1">
                            {activeProfile.boardingStatus === 'Boarding'
                              ? `${activeProfile.dormRoom || 'Dorm Unassigned'}${
                                  activeProfile.bedNo ? ` (Bed ${activeProfile.bedNo})` : ''
                                }`
                              : 'Day Scholar'}{' '}
                            &bull; Conduct {activeProfile.conductGrade || 'A'}
                          </div>
                        </div>
                        {canViewStudentFees && (
                          <>
                            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                              <div className="text-xs text-slate-500">Term Fee Billed</div>
                              <div className="font-bold tabular-nums mt-1">{formatUGX(activeProfile.feesBilled)}</div>
                            </div>
                            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                              <div className="text-xs text-slate-500">Fee Balance Owed</div>
                              <div className="font-bold tabular-nums mt-1 text-amber-600 dark:text-amber-400">
                                {formatUGX(activeProfile.feesBalance)}
                              </div>
                            </div>
                          </>
                        )}
                        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                          <div className="text-xs text-slate-500">LIN &amp; Verification Code</div>
                          <div className="font-mono font-bold mt-1 text-emerald-600 dark:text-emerald-400 text-xs">
                            {activeProfile.linNumber || '—'} &bull; {activeProfile.verificationCode}
                          </div>
                        </div>
                      </div>

                      {/* Enrolled Subjects Pills */}
                      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Enrolled Academic Subjects ({activeProfile.subjectIds?.length || 0})
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(activeProfile.subjectIds || []).map((sid) => {
                            const sub = subjects.find((x) => x.id === sid);
                            if (!sub) return null;
                            return (
                              <span
                                key={sid}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium"
                              >
                                {sub.name}{' '}
                                <span className="text-[10px] text-slate-500">
                                  ({sub.isCompulsory ? 'Compulsory' : 'Optional'})
                                </span>
                              </span>
                            );
                          })}
                          {(!activeProfile.subjectIds || activeProfile.subjectIds.length === 0) && (
                            <span className="text-xs text-slate-500">
                              Standard class curriculum applies. DOS can assign individual electives above.
                            </span>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {profileTab === 'academics' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-base">Exam Marks History</h4>
                  </div>
                  <table className="w-full text-xs sm:text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-2 pr-3">Subject</th>
                        <th className="py-2 pr-3">Exam</th>
                        <th className="py-2 pr-3">Tests Breakdown</th>
                        <th className="py-2 pr-3 text-right">Final Mark</th>
                        <th className="py-2 pr-3">Grade</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                      {marks
                        .filter((m) => m.studentId === activeProfile.id)
                        .map((m) => {
                          const ex = exams.find((e) => e.id === m.examId);
                          const sub = subjects.find((s) => s.id === ex?.subjectId);
                          const cls = classes.find((c) => c.id === activeProfile.classId);
                          const set = ex?.examSetId ? examSets.find((es) => es.id === ex.examSetId) : undefined;
                          const tests = resolveExamTests(set);
                          const dyn = computeDynamicExamFinalMark({
                            examSet: set,
                            mark: m,
                            aoiAssessments,
                            studentId: activeProfile.id,
                            subjectId: ex?.subjectId,
                            term: ex?.term,
                          });
                          const tot = set
                            ? dyn.finalScore
                            : computeMarkTotal(m);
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
                          const gr = calculateGradeByLevel(
                            tot,
                            activeProfile.levelGroup || cls?.levelGroup || 'O-Level',
                            settings.levelGradingRules,
                            gradingRules
                          );
                          return (
                            <tr key={m.id}>
                              <td className="py-2 pr-3 font-medium">{sub?.name || ex?.name}</td>
                              <td className="py-2 pr-3 text-xs text-slate-500">{set?.name || ex?.examSetName || 'Term Exam'}</td>
                              <td className="py-2 pr-3 text-xs text-slate-600 dark:text-slate-300">{breakdownText}</td>
                              <td className="py-2 pr-3 text-right font-bold">{tot !== null ? `${tot}%` : '—'}</td>
                              <td className="py-2 pr-3 font-semibold">{gr.label}</td>
                              <td className="py-2">
                                {ex?.status}{' '}
                                {ex?.classTeacherVerified && (
                                  <span className="text-emerald-600 font-bold">✓</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}

              {profileTab === 'report' && (
                <ReportCardView
                  student={activeProfile}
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
                  onToast={onToast}
                  darkMode={darkMode}
                />
              )}

              {profileTab === 'attendance' && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-base">Student Attendance History</h4>
                  {studentAttendance.filter((a) => a.studentId === activeProfile.id).length === 0 ? (
                    <p className="text-xs text-slate-500">No attendance entries recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {studentAttendance
                        .filter((a) => a.studentId === activeProfile.id)
                        .map((row) => (
                          <div
                            key={row.id}
                            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                          >
                            <span className="tabular-nums font-medium">{formatDateDMY(row.date)}</span>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              {row.status}
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {profileTab === 'finance' && canViewStudentFees && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500">Current Balance Owed</div>
                      <div className="text-xl font-bold tabular-nums text-amber-600">
                        {formatUGX(activeProfile.feesBalance)}
                      </div>
                      <div className="text-xs text-slate-500">
                        SchoolPay PRN:{' '}
                        <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          {activeProfile.schoolPayCode ||
                            generateSchoolPayCode(settings.schoolCode, activeProfile.admissionNo)}
                        </span>
                      </div>
                    </div>
                    {canPay && activeProfile.feesBalance > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          value={payAmount}
                          onChange={(e) => setPayAmount(e.target.value)}
                          className={`w-32 px-3 py-1.5 rounded-xl border text-xs tabular-nums ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        />
                        <select
                          value={payMethod}
                          onChange={(e) => setPayMethod(e.target.value as FeeTransaction['paymentMethod'])}
                          className={`px-3 py-1.5 rounded-xl border text-xs ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        >
                          <option value="MTN MoMo">MTN MoMo</option>
                          <option value="Airtel Money">Airtel Money</option>
                          <option value="Bank Deposit">Bank Deposit</option>
                          <option value="Cash">Cash</option>
                        </select>
                        <input
                          type="text"
                          value={payRef}
                          onChange={(e) => setPayRef(e.target.value)}
                          placeholder="Ref No"
                          className={`w-28 px-3 py-1.5 rounded-xl border text-xs ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const amt = Number(payAmount);
                            if (amt > 0) {
                              onRecordPayment(activeProfile.id, amt, payMethod, payRef);
                            }
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                        >
                          + Record Payment
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    {fees
                      .filter((f) => f.studentId === activeProfile.id)
                      .map((tx) => (
                        <div
                          key={tx.id}
                          className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-mono font-bold text-emerald-600">{tx.receiptNo}</span> &bull;{' '}
                            {tx.paymentMethod} ({tx.referenceNo})
                          </div>
                          <div className="font-bold tabular-nums">
                            {formatUGX(tx.amount)} &bull; {formatDateDMY(tx.date)}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {profileTab === 'timetable' && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-base">
                    Class Timetable ({classes.find((c) => c.id === activeProfile.classId)?.name})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {timetable
                      .filter((t) => t.classId === activeProfile.classId && t.stream === activeProfile.stream)
                      .slice(0, 12)
                      .map((slot) => (
                        <div
                          key={slot.id}
                          className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                        >
                          <span className="font-semibold">
                            {subjects.find((s) => s.id === slot.subjectId)?.name || slot.subjectId}
                          </span>
                          <span className="text-slate-500">
                            {slot.day} P{slot.period} ({slot.timeSlot})
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {profileTab === 'id' && (
                <DigitalIdCard
                  student={activeProfile}
                  allStudents={students}
                  classes={classes}
                  settings={settings}
                  showSchoolPayCode={userRole !== 'dos'}
                  darkMode={darkMode}
                />
              )}

              {profileTab === 'documents' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={newDocTitle}
                      onChange={(e) => setNewDocTitle(e.target.value)}
                      placeholder="Document title (e.g. Birth Certificate)"
                      className={`flex-1 min-w-[180px] px-3 py-1.5 rounded-xl border text-xs ${
                        darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                      }`}
                    />
                    <input
                      type="text"
                      value={newDocFile}
                      onChange={(e) => setNewDocFile(e.target.value)}
                      placeholder="File name (e.g. birth_cert.pdf)"
                      className={`flex-1 min-w-[160px] px-3 py-1.5 rounded-xl border text-xs ${
                        darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newDocTitle.trim()) return;
                        setDocuments((prev) => [
                          {
                            id: `doc-${Date.now()}`,
                            studentId: activeProfile.id,
                            title: newDocTitle.trim(),
                            fileName: newDocFile.trim() || 'document.pdf',
                            addedDate: new Date().toISOString().split('T')[0],
                          },
                          ...prev,
                        ]);
                        setNewDocTitle('');
                        setNewDocFile('');
                        onToast('Document attached to student file');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Attach
                    </button>
                  </div>
                  <div className="space-y-2">
                    {documents
                      .filter((d) => d.studentId === activeProfile.id)
                      .map((d) => (
                        <div
                          key={d.id}
                          className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                        >
                          <span className="flex items-center gap-2 font-medium">
                            <FileText className="w-4 h-4 text-emerald-500" />
                            {d.title} ({d.fileName})
                          </span>
                          <span className="text-slate-500 tabular-nums">{formatDateDMY(d.addedDate)}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
