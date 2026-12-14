import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Download, Lock, MessageSquare } from 'lucide-react';
import {
  AppSettings,
  SchoolClass,
  SmsLogEntry,
  Staff,
  Student,
  StudentAttendanceRow,
  UserRole,
} from '../types';
import { formatDateDMY, getAttendanceClassesForRole } from '../utils/eduflowLogic';

interface AttendanceModuleProps {
  userRole: UserRole;
  students: Student[];
  classes: SchoolClass[];
  staff?: Staff[];
  studentAttendance: StudentAttendanceRow[];
  setStudentAttendance: React.Dispatch<React.SetStateAction<StudentAttendanceRow[]>>;
  onQueueSms: (entries: Omit<SmsLogEntry, 'id' | 'date' | 'status' | 'costUgx'>[]) => void;
  settings: AppSettings;
  onAddAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
  darkMode: boolean;
}

export const AttendanceModule: React.FC<AttendanceModuleProps> = ({
  userRole,
  students,
  classes,
  staff = [],
  studentAttendance,
  setStudentAttendance,
  onQueueSms,
  settings,
  onAddAudit,
  onToast,
  darkMode,
}) => {
  const isViewerOnly = userRole === 'student' || userRole === 'parent';
  const activeTeacherId = settings.activeTeacherId || 'st-04';
  const activeTeacherProfile = staff.find((s) => s.id === activeTeacherId);

  const allowedClasses = useMemo(
    () => getAttendanceClassesForRole(classes, userRole, activeTeacherId),
    [classes, userRole, activeTeacherId]
  );
  const allowedClassIds = useMemo(
    () => new Set(allowedClasses.map((c) => c.id)),
    [allowedClasses]
  );

  const [selectedClassId, setSelectedClassId] = useState(
    allowedClasses[0]?.id || classes[0]?.id || 'c-s1'
  );
  const [selectedDate, setSelectedDate] = useState('2026-12-09');
  const [historyDateFilter, setHistoryDateFilter] = useState<'all' | string>('all');
  const [draftStatuses, setDraftStatuses] = useState<
    Record<string, StudentAttendanceRow['status']>
  >({});
  const [autoSmsAbsent, setAutoSmsAbsent] = useState(true);
  const [sentAbsentIds, setSentAbsentIds] = useState<string[]>([]);

  useEffect(() => {
    if (allowedClasses.length > 0 && !allowedClassIds.has(selectedClassId)) {
      setSelectedClassId(allowedClasses[0].id);
      setDraftStatuses({});
    }
  }, [allowedClasses, allowedClassIds, selectedClassId]);

  const classStudents = useMemo(
    () =>
      allowedClassIds.has(selectedClassId)
        ? students.filter((s) => s.classId === selectedClassId && s.status === 'Active')
        : [],
    [students, selectedClassId, allowedClassIds]
  );

  const scopedAttendanceHistory = useMemo(
    () =>
      studentAttendance
        .filter((r) => allowedClassIds.has(r.classId))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [studentAttendance, allowedClassIds]
  );

  const filteredClassHistory = useMemo(() => {
    const forClass = scopedAttendanceHistory.filter((r) => r.classId === selectedClassId);
    if (historyDateFilter === 'all') return forClass;
    return forClass.filter((r) => r.date === historyDateFilter);
  }, [scopedAttendanceHistory, selectedClassId, historyDateFilter]);

  const historyDates = useMemo(
    () => [...new Set(scopedAttendanceHistory.filter((r) => r.classId === selectedClassId).map((r) => r.date))],
    [scopedAttendanceHistory, selectedClassId]
  );

  const myStudent = students.find((s) => s.id === settings.activeStudentId) || students[0];

  const getStatusForStudent = (studentId: string): StudentAttendanceRow['status'] => {
    if (draftStatuses[studentId]) return draftStatuses[studentId];
    const existing = studentAttendance.find(
      (a) => a.studentId === studentId && a.date === selectedDate
    );
    return existing?.status || 'Present';
  };

  const buildAbsenteePayload = (
    stu: Student
  ): Omit<SmsLogEntry, 'id' | 'date' | 'status' | 'costUgx'> => {
    const clsName = classes.find((c) => c.id === stu.classId)?.name || stu.classId;
    return {
      recipientName: stu.parentName,
      phone: stu.parentPhone,
      studentId: stu.id,
      channel: 'SMS',
      message: `${settings.schoolName}: Absentee Alert for ${formatDateDMY(selectedDate)} — ${stu.fullName} (${clsName}) was marked ABSENT at morning roll call. Kindly contact the school office if needed.`,
      category: 'Absentee Alert',
    };
  };

  const sendAbsenteeAlertForStudent = (stu: Student) => {
    onQueueSms([buildAbsenteePayload(stu)]);
    setSentAbsentIds((prev) => (prev.includes(stu.id) ? prev : [...prev, stu.id]));
  };

  const handleSaveRollCall = () => {
    if (!allowedClassIds.has(selectedClassId)) return;
    const cls = classes.find((c) => c.id === selectedClassId);
    const recorderName =
      userRole === 'teacher'
        ? activeTeacherProfile?.fullName || 'Class Teacher'
        : userRole === 'dos'
        ? 'Dr. Josephine Namukasa'
        : 'Daniel Okello';

    const updatedRows: StudentAttendanceRow[] = classStudents.map((stu) => ({
      id: `sa-${selectedDate}-${stu.id}`,
      studentId: stu.id,
      classId: selectedClassId,
      stream: stu.stream,
      date: selectedDate,
      status: getStatusForStudent(stu.id),
      recordedBy: recorderName,
    }));

    setStudentAttendance((prev) => {
      const filtered = prev.filter(
        (r) => !(r.classId === selectedClassId && r.date === selectedDate)
      );
      return [...updatedRows, ...filtered];
    });

    const absentStudents = classStudents.filter((stu) => getStatusForStudent(stu.id) === 'Absent');
    if (autoSmsAbsent && absentStudents.length > 0) {
      onQueueSms(absentStudents.map(buildAbsenteePayload));
      setSentAbsentIds((prev) => [
        ...new Set([...prev, ...absentStudents.map((stu) => stu.id)]),
      ]);
    }

    onAddAudit(
      'Attendance saved',
      `${cls?.name || selectedClassId} · ${formatDateDMY(selectedDate)}${
        autoSmsAbsent && absentStudents.length > 0 ? ` · ${absentStudents.length} absentee SMS sent` : ''
      }`
    );
    onToast(
      autoSmsAbsent && absentStudents.length > 0
        ? `Saved roll call & sent ${absentStudents.length} parent absentee SMS alert(s)`
        : `Saved roll call for ${cls?.name || selectedClassId} (${classStudents.length} students)`
    );
  };

  const exportAttendanceCsv = () => {
    const rowsToExport =
      userRole === 'teacher'
        ? scopedAttendanceHistory.filter((r) => r.classId === selectedClassId)
        : studentAttendance;
    const headers = ['Date', 'Student', 'Class', 'Stream', 'Status', 'Recorded By'];
    const rows = rowsToExport.map((r) => [
      formatDateDMY(r.date),
      students.find((s) => s.id === r.studentId)?.fullName || r.studentId,
      classes.find((c) => c.id === r.classId)?.name || r.classId,
      r.stream,
      r.status,
      r.recordedBy,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((x) => `"${x}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `EduFlow_Attendance_${selectedClassId}_${selectedDate}.csv`;
    a.click();
  };

  if (isViewerOnly && myStudent) {
    const myRows = studentAttendance.filter((r) => r.studentId === myStudent.id);
    return (
      <div
        className={`rounded-2xl border p-5 space-y-4 ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <h3 className="font-bold text-base">
          Attendance Record for {myStudent.fullName} ({myStudent.admissionNo})
        </h3>
        <div className="space-y-2">
          {myRows.map((row) => (
            <div
              key={row.id}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs sm:text-sm"
            >
              <span className="tabular-nums font-medium">{formatDateDMY(row.date)}</span>
              <span
                className={`px-2.5 py-0.5 rounded-lg font-semibold ${
                  row.status === 'Present'
                    ? 'bg-emerald-500/15 text-emerald-600'
                    : row.status === 'Late'
                    ? 'bg-amber-500/15 text-amber-600'
                    : 'bg-rose-500/15 text-rose-600'
                }`}
              >
                {row.status}
              </span>
            </div>
          ))}
          {myRows.length === 0 && (
            <p className="text-xs text-slate-500">No attendance entries recorded yet.</p>
          )}
        </div>
      </div>
    );
  }

  if (userRole === 'teacher' && allowedClasses.length === 0) {
    return (
      <div
        className={`rounded-2xl border p-6 space-y-2 ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-base">
          <Lock className="w-5 h-5" />
          Class Roll Call Limited to Class Teachers
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {activeTeacherProfile?.fullName || 'This teacher account'} is not assigned as the Class Teacher of any class right now. Only a Class Teacher can record or view daily roll call for students in their assigned class.
        </p>
      </div>
    );
  }

  const activeClassObj = allowedClasses.find((c) => c.id === selectedClassId);

  return (
    <div className="space-y-6">
      {userRole === 'teacher' && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2 ${
            darkMode
              ? 'bg-emerald-950/35 border-emerald-800/60 text-emerald-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <span>
            <strong>Class Teacher Register Only:</strong> You can record and view attendance strictly for your assigned class(es):{' '}
            <strong>
              {allowedClasses.map((c) => `${c.name} (${c.streams.join(', ')})`).join(' · ')}
            </strong>
          </span>
          <span className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
            {classStudents.length} learner(s) in {activeClassObj?.name}
          </span>
        </div>
      )}

      <div
        className={`rounded-2xl border p-5 space-y-4 ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-emerald-500" />
              {userRole === 'teacher'
                ? `My Class Roll Call — ${activeClassObj?.name || 'Assigned Class'}`
                : 'Class Roll Call & Attendance Register'}
            </h3>
            <p className="text-xs text-slate-500">
              Select class and date, mark Present / Late / Absent, then click Save Class Register
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={autoSmsAbsent}
                onChange={(e) => setAutoSmsAbsent(e.target.checked)}
                className="accent-emerald-600"
              />
              <span>Auto-send Parent Absentee SMS</span>
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setDraftStatuses({});
              }}
              aria-label="Select class for attendance"
              className={`px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            >
              {allowedClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.streams.join(', ')})
                </option>
              ))}
            </select>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setDraftStatuses({});
              }}
              aria-label="Roll call date"
              className={`px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <button
              type="button"
              onClick={exportAttendanceCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleSaveRollCall}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              Save Class Register
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {classStudents.map((stu) => {
            const st = getStatusForStudent(stu.id);
            const alerted = sentAbsentIds.includes(stu.id);
            return (
              <div
                key={stu.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
              >
                <div>
                  <span className="font-semibold">{stu.fullName}</span>{' '}
                  <span className="font-mono text-xs text-slate-400">({stu.admissionNo})</span>
                  <span className="text-[11px] text-slate-500 ml-2">
                    Stream: {stu.stream} &bull; Guardian: {stu.parentPhone}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['Present', 'Late', 'Absent'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setDraftStatuses((prev) => ({ ...prev, [stu.id]: opt }))}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                        st === opt
                          ? opt === 'Present'
                            ? 'bg-emerald-600 text-white'
                            : opt === 'Late'
                            ? 'bg-amber-500 text-white'
                            : 'bg-rose-600 text-white'
                          : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                  {st === 'Absent' && (
                    <button
                      type="button"
                      onClick={() => {
                        sendAbsenteeAlertForStudent(stu);
                        onToast(`Absentee SMS sent to ${stu.parentName} (${stu.parentPhone})`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {alerted ? 'Alert Queued' : 'SMS Parent'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {classStudents.length === 0 && (
            <p className="text-xs text-slate-500 py-4 text-center">
              No active learners found in {activeClassObj?.name || 'this class'}.
            </p>
          )}
        </div>
      </div>

      {/* Scoped Class Attendance History */}
      <div
        className={`rounded-2xl border p-5 space-y-4 ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base">
              {activeClassObj?.name || 'Class'} Attendance History ({filteredClassHistory.length})
            </h3>
            <p className="text-xs text-slate-500">
              {userRole === 'teacher'
                ? 'Showing attendance records strictly for your assigned Class Teacher class'
                : 'Saved daily roll call history for the selected class'}
            </p>
          </div>
          <select
            value={historyDateFilter}
            onChange={(e) => setHistoryDateFilter(e.target.value)}
            aria-label="Filter attendance history by date"
            className={`px-3 py-1.5 rounded-xl border text-xs ${
              darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
            }`}
          >
            <option value="all">All Recorded Dates ({historyDates.length})</option>
            {historyDates.map((d) => (
              <option key={d} value={d}>
                {formatDateDMY(d)}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Learner</th>
                <th className="py-2 pr-3">Stream</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Recorded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredClassHistory.slice(0, 30).map((row) => {
                const stu = students.find((s) => s.id === row.studentId);
                return (
                  <tr key={row.id}>
                    <td className="py-2 pr-3 tabular-nums font-medium">{formatDateDMY(row.date)}</td>
                    <td className="py-2 pr-3 font-semibold">{stu?.fullName || row.studentId}</td>
                    <td className="py-2 pr-3 text-slate-500">{row.stream}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                          row.status === 'Present'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : row.status === 'Late'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2 text-slate-500">{row.recordedBy}</td>
                  </tr>
                );
              })}
              {filteredClassHistory.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-5 text-center text-xs text-slate-500">
                    No attendance records saved yet for {activeClassObj?.name || 'this class'}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

