import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Printer,
  Sparkles,
} from 'lucide-react';
import {
  AoiAssessment,
  AppSettings,
  Exam,
  ExamSet,
  GradingRule,
  ReportCommentRecord,
  SchoolClass,
  Staff,
  Student,
  StudentAttendanceRow,
  StudentMark,
  Subject,
  UserRole,
} from '../types';
import {
  buildClassMarkSheet,
  calculateGradeByLevel,
  computeDynamicExamFinalMark,
  computeMarkTotal,
  formatDateDMY,
  getActiveReportCardExamSet,
  resolveExamTests,
} from '../utils/eduflowLogic';

interface ReportCardViewProps {
  student: Student;
  students: Student[];
  classes: SchoolClass[];
  subjects: Subject[];
  exams: Exam[];
  examSets?: ExamSet[];
  marks: StudentMark[];
  aoiAssessments?: AoiAssessment[];
  staff: Staff[];
  attendance: StudentAttendanceRow[];
  gradingRules: GradingRule[];
  settings: AppSettings;
  userRole: UserRole;
  reportComments: ReportCommentRecord[];
  onSaveReportComment?: (record: ReportCommentRecord) => void;
  onToast?: (msg: string) => void;
  compactPrint?: boolean;
  darkMode: boolean;
}

export const ReportCardView: React.FC<ReportCardViewProps> = ({
  student,
  students,
  classes,
  subjects,
  exams,
  examSets = [],
  marks,
  aoiAssessments = [],
  staff,
  attendance,
  gradingRules,
  settings,
  userRole,
  reportComments,
  onSaveReportComment,
  onToast,
  compactPrint = false,
  darkMode,
}) => {
  const isStudentOrParent = userRole === 'student' || userRole === 'parent';
  const canEditComments =
    userRole === 'dos' ||
    userRole === 'teacher' ||
    userRole === 'head_teacher' ||
    userRole === 'admin';

  const cls = classes.find((c) => c.id === student.classId);
  const levelGroup = student.levelGroup || cls?.levelGroup || 'O-Level';
  const activeLevelRules = settings.levelGradingRules?.[levelGroup] || gradingRules;
  const classTeacher = staff.find((s) => s.id === cls?.classTeacherId);

  const reportExamSet = useMemo(
    () => getActiveReportCardExamSet(examSets, settings.currentTerm),
    [examSets, settings.currentTerm]
  );

  // Filter exams to the active Report Card Exam when present for this student/class
  const availableTermMarks = useMemo(() => {
    const allForStudent = marks.filter((m) => {
      if (m.studentId !== student.id) return false;
      const ex = exams.find((e) => e.id === m.examId);
      if (!ex) return false;
      return isStudentOrParent ? ex.status === 'Published' : true;
    });
    if (!reportExamSet) return allForStudent;
    const fromReportSet = allForStudent.filter((m) => {
      const ex = exams.find((e) => e.id === m.examId);
      return ex?.examSetId === reportExamSet.id;
    });
    return fromReportSet.length > 0 ? fromReportSet : allForStudent;
  }, [marks, student.id, exams, isStudentOrParent, reportExamSet]);

  const studentMarks = availableTermMarks;

  const displayExamSet = useMemo(() => {
    if (reportExamSet) {
      const firstMark = studentMarks[0];
      const firstExam = firstMark ? exams.find((e) => e.id === firstMark.examId) : undefined;
      if (firstExam?.examSetId && firstExam.examSetId !== reportExamSet.id) {
        return examSets.find((s) => s.id === firstExam.examSetId) || reportExamSet;
      }
      return reportExamSet;
    }
    return undefined;
  }, [reportExamSet, studentMarks, exams, examSets]);

  const reportTests = useMemo(() => resolveExamTests(displayExamSet), [displayExamSet]);

  const classSheet = useMemo(() => {
    const publishedOrAllExams = isStudentOrParent ? exams.filter((e) => e.status === 'Published') : exams;
    const useSetFilter =
      displayExamSet &&
      publishedOrAllExams.some((e) => e.classId === student.classId && e.examSetId === displayExamSet.id)
        ? displayExamSet.id
        : undefined;

    return buildClassMarkSheet({
      students,
      classes,
      subjects,
      exams: publishedOrAllExams,
      marks,
      gradingRules: activeLevelRules,
      classId: student.classId,
      passMark: settings.passMark,
      examSets,
      aoiAssessments,
      examSetId: useSetFilter,
    });
  }, [
    students,
    classes,
    subjects,
    exams,
    marks,
    activeLevelRules,
    student.classId,
    settings.passMark,
    isStudentOrParent,
    examSets,
    aoiAssessments,
    displayExamSet,
  ]);

  const studentRow = classSheet.rows.find((r) => r.studentId === student.id);
  const classSize = students.filter((s) => s.classId === student.classId && s.status === 'Active').length;

  const attRows = attendance.filter((a) => a.studentId === student.id);
  const attPresent = attRows.filter((a) => a.status === 'Present').length;
  const attLate = attRows.filter((a) => a.status === 'Late').length;
  const attAbsent = attRows.filter((a) => a.status === 'Absent').length;
  const attRate = attRows.length ? Math.round(((attPresent + attLate) / attRows.length) * 100) : 100;

  const verifiedCount = studentMarks.filter((m) => {
    const ex = exams.find((e) => e.id === m.examId);
    return Boolean(ex?.classTeacherVerified);
  }).length;

  const existingComment = reportComments.find(
    (c) => c.studentId === student.id && c.term === settings.currentTerm
  );

  const [teacherComment, setTeacherComment] = useState(
    existingComment?.classTeacherComment ||
      (studentRow && studentRow.average >= 70
        ? 'Demonstrates strong academic commitment and consistent discipline in class.'
        : 'Showing steady effort; encouraged to revise regularly and consult subject teachers.')
  );
  const [dosComment, setDosComment] = useState(
    existingComment?.dosComment ||
      (studentRow && studentRow.passed
        ? 'Promoted in good standing. Maintain focus toward upcoming UNEB benchmarks.'
        : 'Needs closer academic monitoring and remedial support next term.')
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    const matched = reportComments.find(
      (c) => c.studentId === student.id && c.term === settings.currentTerm
    );
    if (matched) {
      setTeacherComment(matched.classTeacherComment);
      setDosComment(matched.dosComment);
    } else {
      setTeacherComment(
        studentRow && studentRow.average >= 70
          ? 'Demonstrates strong academic commitment and consistent discipline in class.'
          : 'Showing steady effort; encouraged to revise regularly and consult subject teachers.'
      );
      setDosComment(
        studentRow && studentRow.passed
          ? 'Satisfactory academic standing. Keep aiming higher next term.'
          : 'Requires targeted revision and extra teacher support next term.'
      );
    }
    setAiError(null);
  }, [student.id, settings.currentTerm, reportComments]);

  const handleGenerateAiComments = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const subjectSummary = studentMarks.map((m) => {
        const ex = exams.find((e) => e.id === m.examId);
        const sub = subjects.find((s) => s.id === ex?.subjectId);
        const exSet = examSets.find((s) => s.id === ex?.examSetId) || displayExamSet;
        const tot = computeMarkTotal(m, {
          examSet: exSet,
          aoiAssessments,
          studentId: student.id,
          subjectId: ex?.subjectId,
          term: ex?.term || settings.currentTerm,
        });
        const gr = calculateGradeByLevel(tot, levelGroup, settings.levelGradingRules, activeLevelRules);
        return {
          name: sub?.name || ex?.name || 'Subject',
          score: tot,
          grade: gr.label,
        };
      });

      const res = await fetch('/api/report-comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: student.fullName,
          className: cls?.name || student.classId,
          levelGroup,
          combination: student.combination,
          term: settings.currentTerm,
          average: studentRow?.average ?? 0,
          grade: studentRow?.grade || '—',
          rank: studentRow?.rank || undefined,
          classSize,
          attendanceRate: attRate,
          subjectSummary,
        }),
      });

      const data = (await res.json()) as {
        classTeacherComment?: string;
        dosComment?: string;
        error?: string;
      };

      if (!res.ok || !data.classTeacherComment || !data.dosComment) {
        throw new Error(data.error || 'Could not generate AI comments right now.');
      }

      setTeacherComment(data.classTeacherComment);
      setDosComment(data.dosComment);
      onSaveReportComment?.({
        studentId: student.id,
        term: settings.currentTerm,
        classTeacherComment: data.classTeacherComment,
        dosComment: data.dosComment,
        aiGenerated: true,
        updatedDate: new Date().toISOString().split('T')[0],
      });
      onToast?.(`AI report comments generated for ${student.fullName}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate AI comments.';
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveManualComments = () => {
    onSaveReportComment?.({
      studentId: student.id,
      term: settings.currentTerm,
      classTeacherComment: teacherComment.trim(),
      dosComment: dosComment.trim(),
      aiGenerated: existingComment?.aiGenerated,
      updatedDate: new Date().toISOString().split('T')[0],
    });
    onToast?.(`Saved report card remarks for ${student.fullName}`);
  };

  const initials = student.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`print-area rounded-2xl border-2 overflow-hidden ${
        darkMode
          ? 'bg-slate-900 border-emerald-700/60 text-slate-100'
          : 'bg-white border-emerald-700/80 text-slate-900 shadow-sm'
      }`}
    >
      {/* Top School Header Banner (Inspired by structured classic report card) */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 text-white px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center shrink-0">
              <GraduationCap className="w-8 h-8 text-amber-300" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-widest text-emerald-200 font-semibold">
                Republic of Uganda &bull; Centre {settings.schoolCode}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{settings.schoolName}</h2>
              <p className="text-xs text-emerald-100/90">
                &ldquo;{settings.schoolMotto}&rdquo; &bull; {settings.schoolAddress} &bull; {settings.schoolPhone}
              </p>
            </div>
          </div>

          {!compactPrint && (
            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-emerald-900 text-xs font-bold hover:bg-emerald-50 whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Report Card
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-white/20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold uppercase tracking-wider text-amber-200">
            Student Academic Progress Report Card &mdash; {levelGroup}
            {displayExamSet ? ` · ${displayExamSet.name}` : ''}
          </span>
          <span className="font-semibold text-emerald-100 tabular-nums">
            {settings.currentTerm} &bull; Year {settings.academicYear}
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {/* Student Passport Photo + Metadata Grid */}
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <div className="w-24 h-28 rounded-xl border-2 border-emerald-600/40 dark:border-emerald-500/40 bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
            {student.photoUrl ? (
              <img
                src={student.photoUrl}
                alt={`${student.fullName} passport`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center">
                <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400">{initials}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">NO PHOTO</div>
              </div>
            )}
          </div>

          <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500 text-[11px]">Learner Name</div>
              <div className="font-bold text-sm mt-0.5 truncate">{student.fullName}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500 text-[11px]">Admission / LIN</div>
              <div className="font-mono font-semibold mt-0.5 truncate">{student.admissionNo}</div>
              <div className="text-[10px] text-slate-400 font-mono truncate">{student.linNumber || student.studentIdCode}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-slate-500 text-[11px]">Class &amp; Stream</div>
              <div className="font-bold mt-0.5">
                {cls?.name || student.classId} ({student.stream})
              </div>
              <div className="text-[10px] text-slate-500">
                {student.combination ? `Comb: ${student.combination}` : `${student.boardingStatus} Section`}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <div className="text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">Term Summary</div>
              <div className="font-bold text-base tabular-nums text-emerald-700 dark:text-emerald-300 mt-0.5">
                {studentRow?.subjectsCount ? `${studentRow.average}% · ${studentRow.grade}` : 'Pending'}
              </div>
              <div className="text-[10px] text-emerald-700/80 dark:text-emerald-300/80 tabular-nums">
                Rank: {studentRow?.rank ? `${studentRow.rank} of ${classSize}` : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Verification Stamp */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            {verifiedCount > 0 ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                  Class Teacher Verified ({verifiedCount} subject sheet{verifiedCount > 1 ? 's' : ''} stamped ✓)
                </span>
              </>
            ) : (
              <span className="text-slate-500">
                Class Teacher: {classTeacher?.fullName || 'Assigned Teacher'} (Verification pending)
              </span>
            )}
          </div>
          <div className="text-slate-600 dark:text-slate-300 tabular-nums flex flex-wrap items-center gap-x-2">
            <span>
              Attendance: <strong>{attPresent + attLate}/{attRows.length || 1}</strong> days ({attRate}%)
            </span>
            <span aria-hidden="true">&middot;</span>
            <span>Absent: {attAbsent}</span>
            <span aria-hidden="true">&middot;</span>
            <span>
              Conduct Grade: <strong className="text-emerald-700 dark:text-emerald-300">{student.conductGrade || 'A'}</strong>
            </span>
          </div>
        </div>

        {/* Academic Subject Results Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs sm:text-sm text-left">
            <thead>
              <tr className="bg-emerald-700 text-white text-xs">
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Subject</th>
                {reportTests.map((t) => (
                  <th key={t.id} className="py-2.5 px-3 text-right whitespace-nowrap">
                    {t.name}{' '}
                    <span className="opacity-85 font-normal">
                      {t.kind === 'aoi' ? `(${t.weightPct}%)` : `(${t.maxScore})`}
                    </span>
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Final Mark (%)</th>
                <th className="py-2.5 px-3">Grade</th>
                <th className="py-2.5 px-3">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums">
              {studentMarks.map((m, idx) => {
                const ex = exams.find((e) => e.id === m.examId);
                const sub = subjects.find((s) => s.id === ex?.subjectId);
                const exSet = examSets.find((s) => s.id === ex?.examSetId) || displayExamSet;
                const { finalScore: tot, breakdown } = computeDynamicExamFinalMark({
                  examSet: exSet,
                  mark: m,
                  aoiAssessments,
                  studentId: student.id,
                  subjectId: ex?.subjectId,
                  term: ex?.term || settings.currentTerm,
                });
                const gr = calculateGradeByLevel(tot, levelGroup, settings.levelGradingRules, activeLevelRules);
                return (
                  <tr
                    key={m.id}
                    className={
                      idx % 2 === 0
                        ? 'bg-white dark:bg-slate-900'
                        : 'bg-slate-50/70 dark:bg-slate-950/60'
                    }
                  >
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-500">{sub?.code || 'SUB'}</td>
                    <td className="py-2.5 px-3 font-semibold">
                      {sub?.name || ex?.name}
                      {ex?.classTeacherVerified && (
                        <span className="ml-1.5 text-emerald-600 dark:text-emerald-400" title="Verified by Class Teacher">
                          ✓
                        </span>
                      )}
                    </td>
                    {reportTests.map((t) => {
                      const item = breakdown.find((b) => b.test.id === t.id);
                      return (
                        <td
                          key={t.id}
                          className={`py-2.5 px-3 text-right ${
                            t.kind === 'aoi' ? 'font-semibold text-sky-700 dark:text-sky-300' : ''
                          }`}
                        >
                          {item ? item.displayValue : '—'}
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                      {tot !== null ? `${tot}%` : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-bold">{gr.label}</td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{gr.remark}</td>
                  </tr>
                );
              })}
              {studentMarks.length === 0 && (
                <tr>
                  <td colSpan={5 + reportTests.length} className="py-6 text-center text-slate-500 text-xs">
                    No {isStudentOrParent ? 'published ' : ''}exam marks recorded for {student.fullName} yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Grading Key */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-[11px]">
          <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {levelGroup} Grading Scale Key:
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-600 dark:text-slate-400 tabular-nums">
            {activeLevelRules.map((r) => (
              <span key={r.id}>
                <strong className="text-slate-900 dark:text-white">{r.label}</strong> ({r.minimum}%+): {r.remark}
              </span>
            ))}
          </div>
        </div>

        {/* Teacher & DOS Remarks + AI Generator */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-bold text-sm">Official Academic Remarks</h4>
            {canEditComments && (
              <div className="flex flex-wrap gap-2 no-print">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleGenerateAiComments}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                >
                  {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {aiLoading ? 'Generating AI Remarks...' : 'Auto-Generate AI Comments'}
                </button>
                {onSaveReportComment && (
                  <button
                    type="button"
                    onClick={handleSaveManualComments}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Save Remarks
                  </button>
                )}
              </div>
            )}
          </div>

          {aiError && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{aiError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-semibold text-slate-600 dark:text-slate-300">
                Class Teacher&rsquo;s Remark ({classTeacher?.fullName || 'Class Teacher'})
              </div>
              {canEditComments ? (
                <textarea
                  rows={2}
                  value={teacherComment}
                  onChange={(e) => setTeacherComment(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              ) : (
                <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{teacherComment}</p>
              )}
              <div className="pt-2 border-t border-dashed border-slate-300 dark:border-slate-700 flex justify-between text-[11px] text-slate-400">
                <span>Signature: ____________________</span>
                <span>Date: {formatDateDMY(settings.termClosingDate)}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-semibold text-slate-600 dark:text-slate-300">
                Director of Studies (DOS) Remark
              </div>
              {canEditComments ? (
                <textarea
                  rows={2}
                  value={dosComment}
                  onChange={(e) => setDosComment(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              ) : (
                <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{dosComment}</p>
              )}
              <div className="pt-2 border-t border-dashed border-slate-300 dark:border-slate-700 flex justify-between text-[11px] text-slate-400">
                <span>DOS Stamp &amp; Sign: ______________</span>
                <span>Next Term: {formatDateDMY(settings.termOpeningDate)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
