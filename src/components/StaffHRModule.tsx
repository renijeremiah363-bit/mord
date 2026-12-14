import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  Trash2,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import {
  AuditEntry,
  LeaveRequest,
  Payslip,
  SchoolClass,
  Staff,
  StaffAttendanceRecord,
  Subject,
  SubjectAssignment,
  UserRole,
} from '../types';
import { ROLE_CONFIGS } from '../data/roleConfig';
import { formatDateDMY, formatUGX } from '../utils/eduflowLogic';

interface StaffHRModuleProps {
  userRole: UserRole;
  staff: Staff[];
  setStaff: React.Dispatch<React.SetStateAction<Staff[]>>;
  staffAttendance: StaffAttendanceRecord[];
  setStaffAttendance: React.Dispatch<React.SetStateAction<StaffAttendanceRecord[]>>;
  leaveRequests: LeaveRequest[];
  setLeaveRequests: React.Dispatch<React.SetStateAction<LeaveRequest[]>>;
  payslips: Payslip[];
  classes?: SchoolClass[];
  setClasses?: React.Dispatch<React.SetStateAction<SchoolClass[]>>;
  subjects?: Subject[];
  assignments?: SubjectAssignment[];
  setAssignments?: React.Dispatch<React.SetStateAction<SubjectAssignment[]>>;
  onGoToPayroll: () => void;
  onAddAudit: (action: string, details: string, category?: AuditEntry['category']) => void;
  onToast: (msg: string) => void;
  initialSubTab?: 'directory' | 'attendance' | 'leave' | 'contracts';
  subTabTrigger?: number;
  darkMode: boolean;
}

export const StaffHRModule: React.FC<StaffHRModuleProps> = ({
  userRole,
  staff,
  setStaff,
  staffAttendance,
  setStaffAttendance,
  leaveRequests,
  setLeaveRequests,
  payslips,
  classes = [],
  setClasses,
  subjects = [],
  assignments = [],
  setAssignments,
  onGoToPayroll,
  onAddAudit,
  onToast,
  initialSubTab,
  subTabTrigger,
  darkMode,
}) => {
  const canManageHR =
    userRole === 'hr_officer' ||
    userRole === 'head_teacher' ||
    userRole === 'deputy_head' ||
    userRole === 'dos' ||
    userRole === 'admin';
  const canAssignSubjects = userRole === 'dos' || userRole === 'admin';
  const [subTab, setSubTab] = useState<'directory' | 'attendance' | 'leave' | 'contracts'>(
    initialSubTab || 'directory'
  );

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab, subTabTrigger]);

  // New Staff form
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<Staff['role']>('Teacher');
  const [newDept, setNewDept] = useState('Sciences');
  const [newPhone, setNewPhone] = useState('+256 772 ');
  const [newEmail, setNewEmail] = useState('');
  const [newSalary, setNewSalary] = useState('1400000');
  const [newContractType, setNewContractType] = useState<Staff['contractType']>('Permanent');
  const [newContractEnd, setNewContractEnd] = useState('2027-12-31');
  const [initialClassId, setInitialClassId] = useState<string>(classes[0]?.id || '');
  const [initialStream, setInitialStream] = useState<string>(classes[0]?.streams[0] || 'East');
  const [initialSubjectId, setInitialSubjectId] = useState<string>('');
  const [isClassTeacherToggle, setIsClassTeacherToggle] = useState<boolean>(false);
  const [classTeacherClassId, setClassTeacherClassId] = useState<string>(classes[0]?.id || '');
  const [classTeacherStream, setClassTeacherStream] = useState<string>(classes[0]?.streams[0] || 'East');

  // Edit Staff & Teaching Assignment Modal
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const editingStaff = staff.find((s) => s.id === editingStaffId) || null;
  const [editDraft, setEditDraft] = useState<Staff | null>(null);
  const [assignCls, setAssignCls] = useState<string>(classes[0]?.id || 'c-s1');
  const [assignStream, setAssignStream] = useState<string>(classes[0]?.streams[0] || 'East');
  const [assignSub, setAssignSub] = useState<string>(subjects[0]?.id || 'sub-math');
  const [assignPeriods, setAssignPeriods] = useState<number>(4);

  // New Leave form
  const [leaveStaffId, setLeaveStaffId] = useState(staff[0]?.id || '');
  const [leaveType, setLeaveType] = useState<LeaveRequest['leaveType']>('Annual Leave');
  const [leaveStart, setLeaveStart] = useState('2026-12-20');
  const [leaveEnd, setLeaveEnd] = useState('2026-12-24');
  const [leaveReason, setLeaveReason] = useState('');

  const today = new Date().toISOString().split('T')[0];

  const openEditModal = (st: Staff) => {
    setEditingStaffId(st.id);
    setEditDraft({ ...st });
    if (classes[0]) {
      setAssignCls(classes[0].id);
      setAssignStream(classes[0].streams[0] || 'East');
    }
    if (subjects[0]) setAssignSub(subjects[0].id);
  };

  const handleSaveStaffEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDraft) return;
    setStaff((prev) => prev.map((s) => (s.id === editDraft.id ? editDraft : s)));
    onAddAudit(
      'Staff profile updated',
      `${editDraft.fullName} (${editDraft.role}) · Salary ${formatUGX(editDraft.basicSalary)}`,
      'Staff'
    );
    onToast(`Saved changes for ${editDraft.fullName}`);
    setEditingStaffId(null);
    setEditDraft(null);
  };

  const handleAddTeacherAssignment = () => {
    if (!editingStaff || !setAssignments || !assignCls || !assignSub) return;
    const exists = assignments.some(
      (a) =>
        a.classId === assignCls &&
        a.stream === assignStream &&
        a.subjectId === assignSub &&
        a.teacherId === editingStaff.id
    );
    if (exists) {
      onToast('Already assigned to this class & subject');
      return;
    }
    const created: SubjectAssignment = {
      id: `sa-${Date.now()}`,
      classId: assignCls,
      stream: assignStream,
      subjectId: assignSub,
      teacherId: editingStaff.id,
      periodsPerWeek: Math.max(1, assignPeriods),
    };
    setAssignments((prev) => [created, ...prev]);
    const clsName = classes.find((c) => c.id === assignCls)?.name || assignCls;
    const subName = subjects.find((s) => s.id === assignSub)?.name || assignSub;
    onAddAudit(
      'Teaching assignment added',
      `${editingStaff.fullName} assigned ${subName} in ${clsName} (${assignStream})`,
      'Academics'
    );
    onToast(`Assigned ${subName} in ${clsName} (${assignStream})`);
  };

  const handleMarkStaffAttendance = (staffId: string, status: StaffAttendanceRecord['status']) => {
    setStaffAttendance((prev) => {
      const existing = prev.find((r) => r.staffId === staffId && r.date === today);
      if (existing) {
        return prev.map((r) => (r.id === existing.id ? { ...r, status } : r));
      }
      return [
        {
          id: `sta-${Date.now()}-${staffId}`,
          staffId,
          date: today,
          status,
          checkInTime: new Date().toTimeString().slice(0, 5),
        },
        ...prev,
      ];
    });
    onToast('Staff attendance updated');
  };

  const handleRegisterStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const roleMap: Record<Staff['role'], UserRole> = {
      DOS: 'dos',
      'Head Teacher': 'head_teacher',
      'Deputy Head': 'deputy_head',
      Bursar: 'bursar',
      Teacher: 'teacher',
      Librarian: 'librarian',
      'HR Officer': 'hr_officer',
      Support: 'teacher',
      Admin: 'admin',
    };
    const staffId = `st-${Date.now()}`;
    const created: Staff = {
      id: staffId,
      staffNo: `GH-S-${String(staff.length + 1).padStart(3, '0')}`,
      fullName: newName.trim(),
      role: newRole,
      assignedRoles: [roleMap[newRole] || 'teacher'],
      department: newDept.trim() || 'Academics',
      phone: newPhone.trim(),
      email: newEmail.trim() || `${newName.toLowerCase().replace(/\s+/g, '.')}@greenhill.ac.ug`,
      basicSalary: Number(newSalary) || 1200000,
      contractType: newContractType,
      contractEnd: newContractType === 'Permanent' ? undefined : newContractEnd,
      status: 'Active',
    };
    setStaff((prev) => [created, ...prev]);

    // If marked as Class Teacher for a class & stream, update that class
    if (isClassTeacherToggle && classTeacherClassId && setClasses) {
      setClasses((prev) =>
        prev.map((c) =>
          c.id === classTeacherClassId ? { ...c, classTeacherId: staffId } : c
        )
      );
      const assignedClsObj = classes.find((c) => c.id === classTeacherClassId);
      onAddAudit(
        'Class Teacher assigned',
        `${created.fullName} appointed Class Teacher of ${assignedClsObj?.name || classTeacherClassId} (${classTeacherStream})`,
        'Staff'
      );
    }

    if (canAssignSubjects && newRole === 'Teacher' && initialClassId && initialSubjectId && setAssignments) {
      setAssignments((prev) => [
        {
          id: `sa-${Date.now()}`,
          classId: initialClassId,
          stream: initialStream || 'East',
          subjectId: initialSubjectId,
          teacherId: staffId,
          periodsPerWeek: 4,
        },
        ...prev,
      ]);
      const clsName = classes.find((c) => c.id === initialClassId)?.name || initialClassId;
      const subName = subjects.find((s) => s.id === initialSubjectId)?.name || initialSubjectId;
      onAddAudit(
        'Teacher registered & assigned',
        `${created.fullName} (${formatUGX(created.basicSalary)}) assigned ${subName} in ${clsName} (${initialStream})`,
        'Staff'
      );
    } else if (!isClassTeacherToggle) {
      onAddAudit(
        'Staff registered',
        `${created.fullName} (${created.role}) · Basic pay ${formatUGX(created.basicSalary)}`,
        'Staff'
      );
    }

    onToast(`Registered ${created.fullName}`);
    setNewName('');
    setNewEmail('');
    setInitialSubjectId('');
    setIsClassTeacherToggle(false);
  };

  const exportHrCsv = () => {
    const headers = ['Staff No', 'Name', 'Role', 'Department', 'Phone', 'Contract', 'Basic Salary', 'Status'];
    const rows = staff.map((s) => [
      s.staffNo,
      s.fullName,
      s.role,
      s.department,
      s.phone,
      s.contractType,
      String(s.basicSalary),
      s.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((x) => `"${x}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `EduFlow_Staff_HR_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('directory')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
              subTab === 'directory'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Staff &amp; Teachers ({staff.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('attendance')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
              subTab === 'attendance'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Staff Attendance Check-In
          </button>
          <button
            type="button"
            onClick={() => setSubTab('leave')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
              subTab === 'leave'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Leave Requests ({leaveRequests.filter((l) => l.status === 'Pending').length} Pending)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('contracts')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
              subTab === 'contracts'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Contracts &amp; Salaries
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportHrCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            HR Report CSV
          </button>
          {(userRole === 'bursar' || userRole === 'hr_officer' || userRole === 'head_teacher' || userRole === 'admin') && (
            <button
              type="button"
              onClick={onGoToPayroll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap"
            >
              <Briefcase className="w-3.5 h-3.5" />
              Payroll ({payslips.length} Payslips)
            </button>
          )}
        </div>
      </div>

      {subTab === 'directory' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {canManageHR && (
            <form
              onSubmit={handleRegisterStaff}
              className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-emerald-500" />
                Add New Teacher / Staff
              </h3>
              <input
                required
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Full Name"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as Staff['role'])}
                  aria-label="Staff role"
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="Teacher">Teacher</option>
                  <option value="Deputy Head">Deputy Head</option>
                  <option value="Bursar">Bursar</option>
                  <option value="HR Officer">HR Officer</option>
                  <option value="Librarian">Librarian</option>
                  <option value="Support">Support Staff</option>
                </select>
                <input
                  type="text"
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                  placeholder="Department"
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Phone (+256...)"
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Basic Salary (UGX)</label>
                  <input
                    type="number"
                    value={newSalary}
                    onChange={(e) => setNewSalary(e.target.value)}
                    placeholder="1400000"
                    className={`w-full px-3 py-2 rounded-xl border text-xs tabular-nums ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Contract Type</label>
                  <select
                    value={newContractType}
                    onChange={(e) => setNewContractType(e.target.value as Staff['contractType'])}
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    <option value="Permanent">Permanent</option>
                    <option value="Contract">Contract</option>
                    <option value="Part-Time">Part-Time</option>
                  </select>
                </div>
              </div>

              {newContractType !== 'Permanent' && (
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Contract End Date</label>
                  <input
                    type="date"
                    value={newContractEnd}
                    onChange={(e) => setNewContractEnd(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
              )}

              {canAssignSubjects && newRole === 'Teacher' && classes.length > 0 && subjects.length > 0 && (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/70 dark:bg-slate-950/60">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Optional: Assign Class &amp; Subject Now
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={initialClassId}
                        onChange={(e) => {
                          const cid = e.target.value;
                          setInitialClassId(cid);
                          const clsObj = classes.find((c) => c.id === cid);
                          setInitialStream(clsObj?.streams[0] || 'East');
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs ${
                          darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                        }`}
                      >
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={initialStream}
                        onChange={(e) => setInitialStream(e.target.value)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs ${
                          darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                        }`}
                      >
                        {(classes.find((c) => c.id === initialClassId)?.streams || ['East', 'West']).map((st) => (
                          <option key={st} value={st}>
                            {st} Stream
                          </option>
                        ))}
                      </select>
                    </div>
                    <select
                      value={initialSubjectId}
                      onChange={(e) => setInitialSubjectId(e.target.value)}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${
                        darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                      }`}
                    >
                      <option value="">-- Select Subject (optional) --</option>
                      {subjects.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name} ({sub.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      <input
                        type="checkbox"
                        checked={isClassTeacherToggle}
                        onChange={(e) => setIsClassTeacherToggle(e.target.checked)}
                      />
                      <span>Appoint as Class Teacher</span>
                    </label>
                    {isClassTeacherToggle && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <select
                          value={classTeacherClassId}
                          onChange={(e) => {
                            const cid = e.target.value;
                            setClassTeacherClassId(cid);
                            const clsObj = classes.find((c) => c.id === cid);
                            setClassTeacherStream(clsObj?.streams[0] || 'East');
                          }}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                          }`}
                        >
                          {classes.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={classTeacherStream}
                          onChange={(e) => setClassTeacherStream(e.target.value)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                          }`}
                        >
                          {(classes.find((c) => c.id === classTeacherClassId)?.streams || ['East']).map((st) => (
                            <option key={st} value={st}>
                              {st} Stream
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Save New Staff Member
              </button>
            </form>
          )}

          <div
            className={`${canManageHR ? 'lg:col-span-8' : 'lg:col-span-12'} rounded-2xl border p-5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base mb-3">School Staff &amp; Teachers Directory</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">Staff No</th>
                    <th className="py-2 pr-3">Name &amp; Contact</th>
                    <th className="py-2 pr-3">Role &amp; Dept</th>
                    <th className="py-2 pr-3">Classes &amp; Subjects</th>
                    <th className="py-2 pr-3 text-right">Basic Salary</th>
                    <th className="py-2 pr-3">Status</th>
                    {canManageHR && <th className="py-2 text-right">Manage</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                  {staff.map((st) => {
                    const myAssigns = assignments.filter((a) => a.teacherId === st.id);
                    return (
                      <tr key={st.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 pr-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          {st.staffNo}
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-slate-900 dark:text-white">{st.fullName}</div>
                          <div className="text-[11px] text-slate-500">{st.phone}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium">{st.role}</div>
                          <div className="text-[11px] text-slate-500">{st.department}</div>
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-slate-600 dark:text-slate-300">
                          {myAssigns.length === 0 ? (
                            <span className="text-slate-400">—</span>
                          ) : (
                            <div className="space-y-0.5">
                              {myAssigns.slice(0, 3).map((a) => {
                                const c = classes.find((cl) => cl.id === a.classId)?.name || a.classId;
                                const s = subjects.find((sb) => sb.id === a.subjectId)?.code || a.subjectId;
                                return (
                                  <div key={a.id}>
                                    {s} &bull; {c} ({a.stream})
                                  </div>
                                );
                              })}
                              {myAssigns.length > 3 && (
                                <div className="text-[11px] text-emerald-600">+{myAssigns.length - 3} more</div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-semibold whitespace-nowrap">
                          {formatUGX(st.basicSalary)}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-emerald-600">{st.status}</td>
                        {canManageHR && (
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => openEditModal(st)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                            >
                              <Edit3 className="w-3 h-3" />
                              Edit / Assign
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'attendance' && (
        <div
          className={`rounded-2xl border p-5 space-y-4 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <h3 className="font-semibold text-base">Staff Attendance Check-In ({formatDateDMY(today)})</h3>
          <div className="space-y-2.5">
            {staff.map((st) => {
              const rec = staffAttendance.find((a) => a.staffId === st.id);
              return (
                <div
                  key={st.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-sm">{st.fullName}</div>
                    <div className="text-slate-500">
                      {st.role} &bull; Last check-in: {rec?.checkInTime || '—'} ({rec?.status || 'Pending'})
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    {(['Present', 'Late', 'Absent'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => handleMarkStaffAttendance(st.id, status)}
                        className={`px-3 py-1.5 rounded-lg font-semibold ${
                          rec?.status === status && rec.date === today
                            ? 'bg-emerald-600 text-white'
                            : 'border border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'leave' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div
            className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base">Submit Leave Request</h3>
            <select
              value={leaveStaffId}
              onChange={(e) => setLeaveStaffId(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName}
                </option>
              ))}
            </select>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as LeaveRequest['leaveType'])}
              className={`w-full px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            >
              <option value="Annual Leave">Annual Leave</option>
              <option value="Sick Leave">Sick Leave</option>
              <option value="Maternity / Paternity">Maternity / Paternity</option>
              <option value="Compassionate">Compassionate</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={leaveStart}
                onChange={(e) => setLeaveStart(e.target.value)}
                className={`px-2.5 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <input
                type="date"
                value={leaveEnd}
                onChange={(e) => setLeaveEnd(e.target.value)}
                className={`px-2.5 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <textarea
              rows={2}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder="Reason for leave..."
              className={`w-full px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <button
              type="button"
              onClick={() => {
                setLeaveRequests((prev) => [
                  {
                    id: `lv-${Date.now()}`,
                    staffId: leaveStaffId,
                    leaveType,
                    startDate: leaveStart,
                    endDate: leaveEnd,
                    reason: leaveReason.trim() || 'Requested leave',
                    status: 'Pending',
                    submittedDate: today,
                  },
                  ...prev,
                ]);
                setLeaveReason('');
                onToast('Leave request submitted');
              }}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Submit Leave Request
            </button>
          </div>

          <div
            className={`lg:col-span-8 rounded-2xl border p-5 space-y-3 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base">Leave Requests Queue</h3>
            {leaveRequests.map((lv) => {
              const member = staff.find((s) => s.id === lv.staffId);
              return (
                <div
                  key={lv.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-sm">
                      {member?.fullName || lv.staffId} &bull; {lv.leaveType}
                    </div>
                    <div className="text-slate-500">
                      {formatDateDMY(lv.startDate)} – {formatDateDMY(lv.endDate)} &bull; {lv.reason}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-lg font-semibold ${
                        lv.status === 'Approved'
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : lv.status === 'Declined'
                          ? 'bg-rose-500/15 text-rose-600'
                          : 'bg-amber-500/15 text-amber-600'
                      }`}
                    >
                      {lv.status}
                    </span>
                    {canManageHR && lv.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setLeaveRequests((prev) =>
                              prev.map((x) => (x.id === lv.id ? { ...x, status: 'Approved' } : x))
                            );
                            onAddAudit('Leave approved', `${member?.fullName || lv.staffId} (${lv.leaveType})`, 'Staff');
                            onToast(`Approved leave for ${member?.fullName}`);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLeaveRequests((prev) =>
                              prev.map((x) => (x.id === lv.id ? { ...x, status: 'Declined' } : x))
                            );
                            onAddAudit('Leave declined', `${member?.fullName || lv.staffId} (${lv.leaveType})`, 'Staff');
                            onToast(`Declined leave for ${member?.fullName}`);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'contracts' && (
        <div
          className={`rounded-2xl border p-5 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <h3 className="font-semibold text-base mb-3">Employment Contracts &amp; Monthly Basic Pay</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3">Employee</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Contract Type</th>
                  <th className="py-2 pr-3">End Date</th>
                  <th className="py-2 pr-3 text-right">Monthly Basic Salary</th>
                  {canManageHR && <th className="py-2 text-right">Edit</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {staff.map((st) => (
                  <tr key={st.id}>
                    <td className="py-2.5 pr-3 font-medium">{st.fullName}</td>
                    <td className="py-2.5 pr-3">{st.role}</td>
                    <td className="py-2.5 pr-3">{st.contractType}</td>
                    <td className="py-2.5 pr-3">{st.contractEnd ? formatDateDMY(st.contractEnd) : 'Permanent'}</td>
                    <td className="py-2.5 pr-3 text-right font-bold">{formatUGX(st.basicSalary)}</td>
                    {canManageHR && (
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(st)}
                          className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                        >
                          Edit
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full Staff Edit & Subject Assignment Modal */}
      {editingStaff && editDraft && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-5 ${
              darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-xl'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold">
                  Edit Staff Profile &amp; Teaching Assignments — {editingStaff.fullName}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingStaff.staffNo} &bull; Update personal info, salary, contract, and assigned subjects
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingStaffId(null);
                  setEditDraft(null);
                }}
                aria-label="Close staff modal"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStaffEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Full Name</label>
                  <input
                    required
                    type="text"
                    value={editDraft.fullName}
                    onChange={(e) => setEditDraft({ ...editDraft, fullName: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Role</label>
                  <select
                    value={editDraft.role}
                    onChange={(e) => setEditDraft({ ...editDraft, role: e.target.value as Staff['role'] })}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    <option value="DOS">Director of Studies (DOS)</option>
                    <option value="Head Teacher">Head Teacher</option>
                    <option value="Deputy Head">Deputy Head</option>
                    <option value="Teacher">Teacher</option>
                    <option value="Bursar">Bursar</option>
                    <option value="HR Officer">HR Officer</option>
                    <option value="Librarian">Librarian</option>
                    <option value="Support">Support Staff</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Department</label>
                  <input
                    type="text"
                    value={editDraft.department}
                    onChange={(e) => setEditDraft({ ...editDraft, department: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Phone</label>
                  <input
                    type="text"
                    value={editDraft.phone}
                    onChange={(e) => setEditDraft({ ...editDraft, phone: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Email</label>
                  <input
                    type="email"
                    value={editDraft.email}
                    onChange={(e) => setEditDraft({ ...editDraft, email: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Monthly Basic Salary (UGX)</label>
                  <input
                    type="number"
                    value={editDraft.basicSalary}
                    onChange={(e) => setEditDraft({ ...editDraft, basicSalary: Number(e.target.value) || 0 })}
                    className={`w-full px-3 py-2 rounded-xl border tabular-nums ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Contract Type</label>
                  <select
                    value={editDraft.contractType}
                    onChange={(e) =>
                      setEditDraft({ ...editDraft, contractType: e.target.value as Staff['contractType'] })
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    <option value="Permanent">Permanent</option>
                    <option value="Contract">Contract</option>
                    <option value="Part-Time">Part-Time</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Employment Status</label>
                  <select
                    value={editDraft.status}
                    onChange={(e) => setEditDraft({ ...editDraft, status: e.target.value as Staff['status'] })}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                {editDraft.contractType !== 'Permanent' && (
                  <div>
                    <label className="block text-slate-500 mb-1">Contract End Date</label>
                    <input
                      type="date"
                      value={editDraft.contractEnd || '2027-12-31'}
                      onChange={(e) => setEditDraft({ ...editDraft, contractEnd: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border ${
                        darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                      }`}
                    />
                  </div>
                )}
              </div>

              <div>
                <div className="text-slate-500 mb-1.5">System Access Roles</div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    ['dos', 'head_teacher', 'deputy_head', 'bursar', 'teacher', 'hr_officer', 'librarian', 'admin'] as UserRole[]
                  ).map((rk) => {
                    const active = editDraft.assignedRoles.includes(rk);
                    return (
                      <button
                        key={rk}
                        type="button"
                        onClick={() => {
                          const has = editDraft.assignedRoles.includes(rk);
                          const next = has
                            ? editDraft.assignedRoles.filter((x) => x !== rk)
                            : [...editDraft.assignedRoles, rk];
                          setEditDraft({
                            ...editDraft,
                            assignedRoles: next.length ? next : [rk],
                          });
                        }}
                        className={`px-2.5 py-1 rounded-lg font-medium ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'border border-slate-300 dark:border-slate-700 text-slate-500'
                        }`}
                      >
                        {ROLE_CONFIGS[rk].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  Save Staff Details
                </button>
              </div>
            </form>

            {setAssignments && classes.length > 0 && subjects.length > 0 && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-semibold text-sm">Assigned Classes, Streams &amp; Subjects</h4>
                  {!canAssignSubjects && (
                    <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                      Read-only (Only the Director of Studies assigns subjects)
                    </span>
                  )}
                </div>
                {canAssignSubjects && (
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  <select
                    value={assignCls}
                    onChange={(e) => {
                      const cid = e.target.value;
                      setAssignCls(cid);
                      const clsObj = classes.find((c) => c.id === cid);
                      setAssignStream(clsObj?.streams[0] || 'East');
                    }}
                    className={`px-2.5 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={assignStream}
                    onChange={(e) => setAssignStream(e.target.value)}
                    className={`px-2.5 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    {(classes.find((c) => c.id === assignCls)?.streams || ['East', 'West']).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <select
                    value={assignSub}
                    onChange={(e) => setAssignSub(e.target.value)}
                    className={`sm:col-span-2 px-2.5 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name} ({sub.code})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddTeacherAssignment}
                    className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-semibold whitespace-nowrap"
                  >
                    + Assign Subject
                  </button>
                </div>
                )}

                <div className="space-y-1.5">
                  {assignments
                    .filter((a) => a.teacherId === editingStaff.id)
                    .map((a) => {
                      const c = classes.find((cl) => cl.id === a.classId)?.name || a.classId;
                      const s = subjects.find((sb) => sb.id === a.subjectId)?.name || a.subjectId;
                      return (
                        <div
                          key={a.id}
                          className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                        >
                          <span>
                            <strong>{s}</strong> &bull; {c} ({a.stream}) &bull; {a.periodsPerWeek} lessons/wk
                          </span>
                          {canAssignSubjects && (
                            <button
                              type="button"
                              onClick={() => setAssignments((prev) => prev.filter((x) => x.id !== a.id))}
                              className="text-rose-500 hover:text-rose-600 p-1"
                              aria-label="Remove assignment"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  {assignments.filter((a) => a.teacherId === editingStaff.id).length === 0 && (
                    <p className="text-slate-500">No subjects assigned yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
