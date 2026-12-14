import { UserRole } from '../types';

export interface RoleNavItem {
  tab: string;
  label: string;
  subLabel?: string;
}

export interface RoleMeta {
  id: UserRole;
  label: string;
  userName: string;
  description: string;
  defaultTab: string;
  navItems: RoleNavItem[];
}

export const ROLE_CONFIGS: Record<UserRole, RoleMeta> = {
  dos: {
    id: 'dos',
    label: 'Director of Studies (DOS)',
    userName: 'Dr. Josephine Namukasa',
    description: 'Academic head: subjects, classes, timetables, exam sets, UNEB & grading',
    defaultTab: 'dashboard',
    navItems: [
      { tab: 'dashboard', label: 'DOS Academic Home' },
      { tab: 'academics', label: 'Subjects & Timetables' },
      { tab: 'exams', label: 'Exams, Marks & UNEB' },
      { tab: 'students', label: 'Students & Photos' },
      { tab: 'analytics', label: 'Mark Sheets & Assembly' },
      { tab: 'attendance', label: 'Student Attendance' },
      { tab: 'staff', label: 'Teachers & Staff' },
      { tab: 'communication', label: 'Notices & Events' },
      { tab: 'settings', label: 'Curriculum & Grading' },
    ],
  },
  head_teacher: {
    id: 'head_teacher',
    label: 'Head Teacher',
    userName: 'Sarah Namutebi',
    description: 'School overview, approvals, performance & money oversight',
    defaultTab: 'dashboard',
    navItems: [
      { tab: 'dashboard', label: 'School Overview' },
      { tab: 'students', label: 'Students & Admissions' },
      { tab: 'analytics', label: 'Academic Analytics' },
      { tab: 'exams', label: 'Exams & Marks Approval' },
      { tab: 'academics', label: 'Classes & Timetable' },
      { tab: 'finance', label: 'Finance & Approvals' },
      { tab: 'staff', label: 'Staff & Attendance' },
      { tab: 'attendance', label: 'Student Attendance' },
      { tab: 'communication', label: 'Notices & Events' },
      { tab: 'settings', label: 'School Settings' },
    ],
  },
  deputy_head: {
    id: 'deputy_head',
    label: 'Deputy Head Teacher',
    userName: 'Daniel Okello',
    description: 'School operations, fee structures, attendance, staff & class performance',
    defaultTab: 'dashboard',
    navItems: [
      { tab: 'dashboard', label: 'Deputy Home' },
      { tab: 'academics', label: 'Classes & Timetable' },
      { tab: 'finance', label: 'Term Fee Structures' },
      { tab: 'students', label: 'Students & Welfare' },
      { tab: 'attendance', label: 'Attendance Register' },
      { tab: 'exams', label: 'Exams & Marks Review' },
      { tab: 'analytics', label: 'Class Performance' },
      { tab: 'staff', label: 'Staff & Teacher Roles' },
      { tab: 'communication', label: 'Notices & Term Events' },
      { tab: 'settings', label: 'School Settings' },
    ],
  },
  bursar: {
    id: 'bursar',
    label: 'Bursar',
    userName: 'Ruth Nambi',
    description: 'Fee collection, student enrollment, financial reports & payroll',
    defaultTab: 'dashboard',
    navItems: [
      { tab: 'dashboard', label: 'Finance Home' },
      { tab: 'finance', label: 'Fees, Bills & Expenses' },
      { tab: 'analytics', label: 'Financial Reports' },
      { tab: 'students', label: 'Students & Admissions' },
      { tab: 'staff', label: 'Payroll & Payslips' },
      { tab: 'inventory', label: 'School Stores' },
      { tab: 'settings', label: 'Activity Audit Log' },
    ],
  },
  teacher: {
    id: 'teacher',
    label: 'Teacher',
    userName: 'Samuel Ssebugwawo',
    description: 'Enter marks, class roll call, teaching timetable & notices',
    defaultTab: 'dashboard',
    navItems: [
      { tab: 'dashboard', label: 'Teacher Home' },
      { tab: 'exams', label: 'Enter Marks & Results' },
      { tab: 'attendance', label: 'Class Roll Call' },
      { tab: 'academics', label: 'My Timetable & Subjects' },
      { tab: 'students', label: 'My Students' },
      { tab: 'library', label: 'Library Books' },
      { tab: 'communication', label: 'School Notices' },
    ],
  },
  student: {
    id: 'student',
    label: 'Student',
    userName: 'Amina Nakato',
    description: 'My digital school ID, timetable, report card & attendance',
    defaultTab: 'dashboard',
    navItems: [
      { tab: 'dashboard', label: 'Student Home' },
      { tab: 'student_id', label: 'My Digital School ID' },
      { tab: 'academics', label: 'My Timetable' },
      { tab: 'exams', label: 'My Report Card' },
      { tab: 'attendance', label: 'My Attendance' },
      { tab: 'library', label: 'Library Books' },
      { tab: 'transport', label: 'School Bus Route' },
      { tab: 'communication', label: 'School Notices' },
    ],
  },
  parent: {
    id: 'parent',
    label: 'Parent / Guardian',
    userName: 'Grace Nakato',
    description: 'Linked children, fee receipts, attendance & report cards',
    defaultTab: 'dashboard',
    navItems: [
      { tab: 'dashboard', label: 'Parent Home' },
      { tab: 'students', label: 'My Children' },
      { tab: 'finance', label: 'Fees & Receipts' },
      { tab: 'exams', label: 'Report Cards' },
      { tab: 'attendance', label: 'Child Attendance' },
      { tab: 'academics', label: 'Child Timetable' },
      { tab: 'communication', label: 'Messages & Notices' },
    ],
  },
  librarian: {
    id: 'librarian',
    label: 'Librarian',
    userName: 'Emmanuel Byaruhanga',
    description: 'Book catalogue, issue & return books, overdue tracking',
    defaultTab: 'dashboard',
    navItems: [
      { tab: 'dashboard', label: 'Library Home' },
      { tab: 'library', label: 'Catalogue & Lending' },
      { tab: 'inventory', label: 'School Stores' },
      { tab: 'communication', label: 'School Notices' },
    ],
  },
  hr_officer: {
    id: 'hr_officer',
    label: 'HR Officer',
    userName: 'Patricia Nankya',
    description: 'Staff records, attendance, leave requests, contracts & payroll',
    defaultTab: 'dashboard',
    navItems: [
      { tab: 'dashboard', label: 'HR Home' },
      { tab: 'staff', label: 'Staff, Leave & Contracts' },
      { tab: 'finance', label: 'Payroll & Payslips' },
      { tab: 'communication', label: 'School Notices' },
    ],
  },
  admin: {
    id: 'admin',
    label: 'System Admin',
    userName: 'Michael Kato',
    description: 'Full access to all modules, user roles, audit trail & backups',
    defaultTab: 'dashboard',
    navItems: [
      { tab: 'dashboard', label: 'System Overview' },
      { tab: 'students', label: 'Students & Admissions' },
      { tab: 'academics', label: 'Classes & Timetable' },
      { tab: 'term_wizard', label: '7-Step Term Setup' },
      { tab: 'exams', label: 'Exams & Grading' },
      { tab: 'finance', label: 'Finance & Payroll' },
      { tab: 'staff', label: 'Staff & HR' },
      { tab: 'attendance', label: 'Attendance' },
      { tab: 'library', label: 'Library' },
      { tab: 'transport', label: 'Transport' },
      { tab: 'inventory', label: 'Inventory' },
      { tab: 'communication', label: 'Notices & Events' },
      { tab: 'analytics', label: 'Advanced Analytics' },
      { tab: 'settings', label: 'Settings & Audit' },
    ],
  },
};

export function isTabAllowedForRole(role: UserRole, tab: string): boolean {
  const cfg = ROLE_CONFIGS[role];
  if (!cfg) return tab === 'dashboard';
  // Allow student_id & term_wizard if in navItems or admin/head
  return cfg.navItems.some((item) => item.tab === tab);
}

export const TAB_TITLES: Record<string, string> = {
  dashboard: 'Home Overview',
  students: 'Students & Admissions',
  academics: 'Classes, Subjects & Timetables',
  term_wizard: '7-Step Term Setup Wizard',
  exams: 'Exams, Marks & Report Cards',
  finance: 'Finance, Fees & Money',
  staff: 'Staff, HR & Payroll',
  attendance: 'Attendance Register',
  library: 'Library Catalogue & Lending',
  transport: 'School Bus Transport',
  inventory: 'School Stores & Assets',
  communication: 'Notices, Events & Messages',
  analytics: 'Detailed Performance & Cashflow Analytics',
  student_id: 'Digital Student School ID',
  settings: 'School Settings, Roles & Backup',
};
