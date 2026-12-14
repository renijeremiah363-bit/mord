import React, { useMemo, useState } from 'react';
import { Printer, CheckCircle2, XCircle, ShieldCheck, QrCode } from 'lucide-react';
import { AppSettings, SchoolClass, Student } from '../types';
import { formatDateDMY, generateQrMatrix, generateSchoolPayCode } from '../utils/eduflowLogic';

interface DigitalIdCardProps {
  student: Student;
  allStudents: Student[];
  classes: SchoolClass[];
  settings: AppSettings;
  onSelectStudent?: (studentId: string) => void;
  canSwitchStudent?: boolean;
  showSchoolPayCode?: boolean;
  darkMode: boolean;
}

export const DigitalIdCard: React.FC<DigitalIdCardProps> = ({
  student,
  allStudents,
  classes,
  settings,
  onSelectStudent,
  canSwitchStudent = false,
  showSchoolPayCode = true,
  darkMode,
}) => {
  const [verifyInput, setVerifyInput] = useState(student.verificationCode);
  const clsName = classes.find((c) => c.id === student.classId)?.name || student.classId;

  const qrPayload = `${settings.schoolCode}|${student.studentIdCode}|${student.verificationCode}|${student.fullName}`;
  const matrix = useMemo(() => generateQrMatrix(qrPayload), [qrPayload]);

  const matchedStudent = useMemo(() => {
    const q = verifyInput.trim().toLowerCase();
    if (!q) return null;
    return (
      allStudents.find(
        (s) =>
          s.verificationCode.toLowerCase() === q ||
          s.studentIdCode.toLowerCase() === q ||
          s.admissionNo.toLowerCase() === q
      ) || null
    );
  }, [verifyInput, allStudents]);

  const initials = student.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Digital School ID Card</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Official school identification with offline verification code and scannable QR matrix
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canSwitchStudent && onSelectStudent && (
            <select
              value={student.id}
              onChange={(e) => {
                onSelectStudent(e.target.value);
                const found = allStudents.find((s) => s.id === e.target.value);
                if (found) setVerifyInput(found.verificationCode);
              }}
              aria-label="Select student for ID card"
              className={`px-3 py-2 rounded-xl border text-sm ${
                darkMode
                  ? 'bg-slate-900 border-slate-700 text-white'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              {allStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.admissionNo})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            Print ID Card
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Printable ID Card */}
        <div className="lg:col-span-7">
          <div className="print-area max-w-xl rounded-2xl overflow-hidden border border-emerald-700/40 shadow-xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white">
            {/* Top School Header */}
            <div className="px-6 py-4 bg-emerald-700/30 border-b border-emerald-500/30 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-widest text-emerald-300 font-semibold">
                  {settings.schoolCode} &bull; Official Student ID
                </div>
                <div className="text-lg font-bold tracking-tight">{settings.schoolName}</div>
                <div className="text-[11px] text-emerald-200/80">{settings.schoolMotto}</div>
              </div>
              <div className="text-right text-xs">
                <div className="font-semibold text-emerald-300">{settings.currentTerm}</div>
                <div className="text-slate-300">{student.status}</div>
              </div>
            </div>

            {/* Card Body */}
            <div className="p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {/* Student Initials Avatar */}
              <div className="w-24 h-28 rounded-xl bg-emerald-600/20 border-2 border-emerald-400/50 flex flex-col items-center justify-center shrink-0">
                <span className="text-2xl font-bold text-emerald-300">{initials}</span>
                <span className="text-[10px] uppercase tracking-wider text-emerald-200/70 mt-1">
                  {student.boardingStatus}
                </span>
              </div>

              {/* Details */}
              <div className="flex-1 space-y-2 text-sm min-w-0">
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-slate-400">Student Name</div>
                  <div className="text-lg font-bold text-white truncate">{student.fullName}</div>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <div className="text-slate-400">Class &amp; Stream</div>
                    <div className="font-semibold text-slate-100">
                      {clsName} &bull; {student.stream}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Admission No</div>
                    <div className="font-mono font-semibold text-emerald-300">{student.admissionNo}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Student ID Code</div>
                    <div className="font-mono font-semibold text-slate-100">{student.studentIdCode}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Date of Birth</div>
                    <div className="font-semibold text-slate-100 tabular-nums">
                      {formatDateDMY(student.dateOfBirth)}
                    </div>
                  </div>
                  {student.house && (
                    <div>
                      <div className="text-slate-400">House</div>
                      <div className="font-semibold text-slate-100">{student.house}</div>
                    </div>
                  )}
                  {showSchoolPayCode && (
                    <div>
                      <div className="text-slate-400">SchoolPay PRN</div>
                      <div className="font-mono font-semibold text-amber-300">
                        {student.schoolPayCode || generateSchoolPayCode(settings.schoolCode, student.admissionNo)}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Deterministic QR Matrix */}
              <div className="bg-white p-2 rounded-xl shrink-0">
                <svg
                  width="92"
                  height="92"
                  viewBox="0 0 25 25"
                  aria-label="Student Verification QR Code"
                  className="block"
                >
                  <rect width="25" height="25" fill="#ffffff" />
                  {matrix.map((row, r) =>
                    row.map((cell, c) =>
                      cell ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" /> : null
                    )
                  )}
                </svg>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-slate-950/60 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-mono text-emerald-300">
                Verification: <span className="font-bold">{student.verificationCode}</span>
              </div>
              <div className="text-slate-400">{settings.schoolPhone}</div>
            </div>
          </div>
        </div>

        {/* Offline ID Verification Check */}
        <div
          className={`lg:col-span-5 rounded-2xl border p-5 space-y-4 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
                Offline Gate &amp; Library Verifier
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter any Verification Code, Student ID Code, or Admission No
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="id-verify-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Scan or type code
            </label>
            <div className="flex gap-2">
              <input
                id="id-verify-input"
                type="text"
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                placeholder="e.g. VER-GH-26-1001"
                className={`flex-1 px-3 py-2 rounded-xl border text-sm font-mono ${
                  darkMode
                    ? 'bg-slate-950 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
              <button
                type="button"
                onClick={() => setVerifyInput(student.verificationCode)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <QrCode className="w-4 h-4 inline mr-1" />
                My Code
              </button>
            </div>
          </div>

          {matchedStudent ? (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  Valid Active Student ID
                </div>
                <div className="text-slate-800 dark:text-slate-200 font-semibold">
                  {matchedStudent.fullName} ({matchedStudent.admissionNo})
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  {classes.find((c) => c.id === matchedStudent.classId)?.name} &bull;{' '}
                  {matchedStudent.boardingStatus} &bull; Guardian: {matchedStudent.parentName}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3">
              <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-700 dark:text-rose-300">
                No active student record matched that code. Check the code printed on the ID card.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
