export type UserRole =
  | 'dos'
  | 'head_teacher'
  | 'deputy_head'
  | 'bursar'
  | 'teacher'
  | 'student'
  | 'parent'
  | 'librarian'
  | 'hr_officer'
  | 'admin';

export type SchoolLevelGroup = 'Primary' | 'O-Level' | 'A-Level';

export type SchoolMode = 'primary' | 'secondary' | 'both';

export type BoardingStatus = 'Day' | 'Boarding';

export interface Student {
  id: string;
  admissionNo: string;
  studentIdCode: string;
  verificationCode: string;
  linNumber?: string;
  unebIndexNumber?: string;
  unebCenterNumber?: string;
  unebExamLevel?: 'PLE' | 'UCE' | 'UACE';
  unebVerificationStatus?: 'Pending' | 'Verified' | 'Flagged';
  unebVerifiedBy?: string;
  unebVerifiedDate?: string;
  unebRegistrationNote?: string;
  photoUrl?: string;
  fullName: string;
  gender: 'Male' | 'Female';
  dateOfBirth: string;
  levelGroup?: SchoolLevelGroup;
  classId: string;
  stream: string;
  combination?: string;
  subjectIds?: string[];
  house?: string;
  dormRoom?: string;
  bedNo?: string;
  schoolPayCode?: string;
  conductGrade?: 'A' | 'B' | 'C' | 'D' | 'E';
  boardingStatus: BoardingStatus;
  parentName: string;
  parentPhone: string;
  address: string;
  feesBilled: number;
  feesBalance: number;
  status: 'Active' | 'Suspended' | 'Graduated';
  admissionDate: string;
}

export interface AdmissionApplication {
  id: string;
  reference: string;
  applicantName: string;
  gender: 'Male' | 'Female';
  requestedClassId: string;
  boardingStatus: BoardingStatus;
  guardianName: string;
  guardianPhone: string;
  submittedDate: string;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Declined';
}

export interface StudentDocument {
  id: string;
  studentId: string;
  title: string;
  fileName: string;
  addedDate: string;
}

export interface WelfareCase {
  id: string;
  studentId: string;
  category: 'Health' | 'Discipline' | 'Counseling' | 'Family Support';
  summary: string;
  reportedBy: string;
  date: string;
  status: 'Open' | 'Closed';
  outcome?: string;
}

export interface Staff {
  id: string;
  staffNo: string;
  fullName: string;
  role: 'DOS' | 'Head Teacher' | 'Deputy Head' | 'Bursar' | 'Teacher' | 'Librarian' | 'HR Officer' | 'Support' | 'Admin';
  assignedRoles: UserRole[];
  department: string;
  phone: string;
  email: string;
  basicSalary: number;
  contractType: 'Permanent' | 'Contract' | 'Part-time' | 'Part-Time';
  contractEnd?: string;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export interface StaffAttendanceRecord {
  id: string;
  staffId: string;
  date: string;
  status: 'Present' | 'Late' | 'Absent' | 'On Leave';
  checkInTime: string;
}

export interface LeaveRequest {
  id: string;
  staffId: string;
  leaveType: 'Annual Leave' | 'Sick Leave' | 'Maternity / Paternity' | 'Compassionate';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Declined';
  submittedDate: string;
}

export interface SchoolClass {
  id: string;
  name: string;
  levelGroup: SchoolLevelGroup;
  streams: string[];
  classTeacherId: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  category: 'Science' | 'Arts' | 'Practical' | 'Mandatory';
  isCompulsory?: boolean;
  levels?: SchoolLevelGroup[];
}

export interface SubjectAssignment {
  id: string;
  classId: string;
  stream: string;
  subjectId: string;
  teacherId: string;
  periodsPerWeek: number;
}

export interface TimetableEntry {
  id: string;
  classId: string;
  stream: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  period: number;
  subjectId: string;
  teacherId: string;
  room: string;
  timeSlot: string;
}

export interface ExamTestComponent {
  id: string;
  name: string;
  kind: 'score' | 'aoi';
  maxScore: number;
  weightPct: number;
  legacyField?: 'classwork' | 'midTerm' | 'endTerm';
}

export interface ExamSet {
  id: string;
  name: string;
  term: string;
  academicYear: number;
  targetLevel: 'All' | SchoolLevelGroup;
  targetClassIds: string[];
  date: string;
  createdBy: string;
  isReportCardExam?: boolean;
  tests?: ExamTestComponent[];
}

export interface Exam {
  id: string;
  name: string;
  examSetId?: string;
  examSetName?: string;
  term: string;
  academicYear: number;
  classId: string;
  subjectId: string;
  date: string;
  status: 'Draft' | 'Submitted' | 'ClassTeacherVerified' | 'Approved' | 'Published' | 'Returned';
  returnReason?: string;
  teacherId: string;
  classTeacherVerified?: boolean;
  classTeacherVerifiedBy?: string;
  classTeacherVerifiedDate?: string;
  unebSubmitted?: boolean;
  unebSubmittedDate?: string;
}

export interface StudentMark {
  id: string;
  examId: string;
  studentId: string;
  classwork: number | null;
  midTerm: number | null;
  endTerm: number | null;
  testScores?: Record<string, number | null>;
  testStates?: Record<string, 'present' | 'absent' | 'missing' | 'exempt'>;
  state: 'present' | 'absent' | 'missing' | 'exempt';
}

export interface ReportCommentRecord {
  studentId: string;
  term: string;
  classTeacherComment: string;
  dosComment: string;
  headTeacherComment?: string;
  aiGenerated?: boolean;
  updatedDate: string;
}

export interface ALevelCombination {
  id: string;
  code: string;
  name: string;
  principalSubjectIds: string[];
  subsidiarySubjectId: string;
}

export interface LevelSubjectConfig {
  compulsoryIds: string[];
  optionalIds: string[];
}

export type GradingPresetKey = 'primary-ple' | 'lower-secondary' | 'upper-secondary' | 'custom';

export interface GradingRule {
  id: string;
  label: string;
  minimum: number;
  remark: string;
}

export interface FeeStructure {
  id: string;
  name: string;
  levelGroup: 'Primary' | 'O-Level' | 'A-Level';
  boardingStatus: BoardingStatus;
  tuition: number;
  boardingFee: number;
  developmentFee: number;
  unebFee?: number;
  uniformFee?: number;
  medicalFee?: number;
  total: number;
}

export interface FeeTransaction {
  id: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  classId: string;
  amount: number;
  paymentMethod: 'Bank Deposit' | 'MTN MoMo' | 'Airtel Money' | 'Cash';
  referenceNo: string;
  date: string;
  term: string;
  receivedBy: string;
  status: 'Posted' | 'Voided';
}

export interface ReconciliationItem {
  id: string;
  transactionRef: string;
  channel: 'MTN MoMo' | 'Airtel Money' | 'Stanbic Bank' | 'Centenary Bank';
  payerInfo: string;
  admissionNoHint: string;
  amount: number;
  date: string;
  matchStatus: 'Auto-Matched' | 'Unmatched' | 'Confirmed';
  matchedStudentId?: string;
}

export interface Expense {
  id: string;
  voucherNo: string;
  title: string;
  category: 'Food & Catering' | 'Utilities' | 'Maintenance' | 'Supplies' | 'Transport & Fuel' | 'Co-curricular';
  amount: number;
  paidFrom: 'Bank' | 'Petty Cash';
  date: string;
  approvedBy: string;
}

export interface SchoolBudget {
  id: string;
  category: Expense['category'];
  term: string;
  plannedAmount: number;
}

export interface VendorBill {
  id: string;
  billNo: string;
  vendor: string;
  category: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: 'Unpaid' | 'Overdue' | 'Paid';
}

export interface SchoolLoan {
  id: string;
  lender: string;
  purpose: string;
  principal: number;
  balance: number;
  monthlyInstallment: number;
  nextDueDate: string;
  status: 'Active' | 'Cleared';
}

export interface PendingPaymentRequest {
  id: string;
  payee: string;
  reason: string;
  amount: number;
  dueDate: string;
  requestedBy: string;
  status: 'Waiting Approval' | 'Approved' | 'Declined';
}

export interface Payslip {
  id: string;
  staffId: string;
  staffName: string;
  department: string;
  month: string;
  year: number;
  basicSalary: number;
  allowances: number;
  nssfDeduction: number;
  payeeTax: number;
  netSalary: number;
  status: 'Paid' | 'Pending';
  dateIssued: string;
}

export interface StudentAttendanceRow {
  id: string;
  studentId: string;
  classId: string;
  stream: string;
  date: string;
  status: 'Present' | 'Absent' | 'Late';
  recordedBy: string;
}

export interface LibraryBook {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  totalCopies: number;
  availableCopies: number;
}

export interface BookBorrowRecord {
  id: string;
  bookId: string;
  studentId: string;
  issuedDate: string;
  dueDate: string;
  returnedDate?: string;
  status: 'Issued' | 'Returned' | 'Overdue';
}

export interface TransportRoute {
  id: string;
  routeName: string;
  busNumber: string;
  driverName: string;
  driverPhone: string;
  capacity: number;
  assignedStudentsCount: number;
}

export interface InventoryItem {
  id: string;
  itemName: string;
  category: 'Stationery' | 'Lab Equipment' | 'Furniture' | 'Sports' | 'IT';
  quantity: number;
  unitCost: number;
  location: string;
  condition: 'Good' | 'Needs Repair' | 'Damaged';
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  targetRole: string;
  date: string;
  author: string;
}

export interface SchoolEvent {
  id: string;
  title: string;
  description: string;
  startDate: string;
  audience: string;
  category: 'Academic' | 'Meeting' | 'Sports' | 'Holiday';
  status: 'Published' | 'Cancelled';
}

export interface ParentMessage {
  id: string;
  parentName: string;
  studentId: string;
  subject: string;
  body: string;
  date: string;
  reply?: string;
}

export interface AuditEntry {
  id: string;
  action: string;
  details: string;
  actor: string;
  date: string;
  category?: 'Finance' | 'Students' | 'Academics' | 'Staff' | 'Settings';
}

export interface TermPlanDraft {
  id: string;
  termLabel: string;
  academicYear: number;
  startDate: string;
  endDate: string;
  classTargets: {
    classId: string;
    name: string;
    isSecondary: boolean;
    dayStudents: number;
    boardingStudents: number;
  }[];
  feePlan: {
    priDay: number;
    priBoarding: number;
    secDay: number;
    secBoarding: number;
  };
  plannedBudgets: {
    category: Expense['category'];
    amount: number;
  }[];
  plannedSalaries: {
    staffId: string;
    name: string;
    department: string;
    monthlySalary: number;
  }[];
}

export interface AppSettings {
  schoolName: string;
  schoolCode: string;
  schoolMotto: string;
  schoolAddress: string;
  schoolPhone: string;
  schoolEmail: string;
  currentTerm: string;
  academicYear: number;
  termOpeningDate: string;
  termClosingDate: string;
  lateCutoffTime: string;
  receiptFooterNote: string;
  currency: string;
  passMark: number;
  attendanceTarget: number;
  fontScale: 'normal' | 'large';
  enableNotifications: boolean;
  activeGradingPreset: GradingPresetKey;
  activeStudentId: string;
  activeParentName: string;
  linkedChildIds: string[];
  activeTeacherId: string;
  marksEntryOpen: boolean;
  requireExamApproval: boolean;
  schoolMode?: SchoolMode;
  unebCenterCodes?: {
    PLE: string;
    UCE: string;
    UACE: string;
  };
  levelSubjects: Record<SchoolLevelGroup, LevelSubjectConfig>;
  aLevelCombinations: ALevelCombination[];
  levelGradingRules: Record<SchoolLevelGroup, GradingRule[]>;
}

export interface AoiAssessment {
  id: string;
  studentId: string;
  classId: string;
  subjectId: string;
  examSetId?: string;
  term: string;
  academicYear: number;
  topicTitle: string;
  activityType: 'AOI' | 'Project';
  score: number;
  assessedBy: string;
  date: string;
}

export interface SickbayVisit {
  id: string;
  studentId: string;
  date: string;
  timeIn: string;
  symptoms: string;
  diagnosis: string;
  medication: string;
  nurseName: string;
  parentNotified: boolean;
  outcome: 'Discharged to Class' | 'Rest in Sickbay' | 'Referred to Hospital' | 'Sent Home';
}

export interface DormitoryHouse {
  id: string;
  name: string;
  gender: 'Male' | 'Female';
  wing: string;
  matronOrWarden: string;
  totalBeds: number;
}

export interface ExeatPass {
  id: string;
  permitCode: string;
  studentId: string;
  reason: string;
  destination: string;
  guardianEscort: string;
  guardianPhone: string;
  issuedBy: string;
  departureDate: string;
  expectedReturnDate: string;
  returnedDate?: string;
  status: 'Out' | 'Returned' | 'Overdue';
}

export interface DisciplineRecord {
  id: string;
  studentId: string;
  date: string;
  category:
    | 'Dress Code'
    | 'Late Coming'
    | 'Bullying / Fighting'
    | 'Property Damage'
    | 'Academic Dishonesty'
    | 'General Conduct';
  description: string;
  actionTaken: 'Verbal Warning' | 'Counseling' | 'Community Work' | 'Parent Summons' | 'Suspension';
  conductGradeImpact: 'A' | 'B' | 'C' | 'D' | 'E';
  recordedBy: string;
  status: 'Open' | 'Resolved';
}

export interface PrefectPost {
  id: string;
  studentId: string;
  title: string;
  houseOrArea: string;
  term: string;
  status: 'Active' | 'Completed';
}

export interface SmsLogEntry {
  id: string;
  recipientName: string;
  phone: string;
  studentId?: string;
  category: 'Absentee Alert' | 'Fee Reminder' | 'Results' | 'Sickbay' | 'Broadcast';
  channel: 'SMS' | 'WhatsApp';
  message: string;
  date: string;
  status: 'Delivered' | 'Queued';
  costUgx: number;
}

export type PromotionDecision = 'Promote' | 'Repeat' | 'Graduate';

export interface StudentPromotionItem {
  studentId: string;
  studentName: string;
  admissionNo: string;
  fromClassId: string;
  fromClassName: string;
  toClassId: string | null;
  toClassName: string;
  averageScore: number | null;
  decision: PromotionDecision;
  reason: string;
}

