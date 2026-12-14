import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AppSettings,
  AuditEntry,
  SchoolClass,
  Staff,
  Student,
  Subject,
  SubjectAssignment,
  TimetableEntry,
  UserRole,
} from '../types';
import {
  TT_DAYS,
  TT_PERIODS,
  detectTimetableClashes,
  findAllTimetableClashes,
  generateAllClassTimetables,
  generateClashFreeTimetable,
  getActiveLevelGroupsForMode,
  getDefaultClassRoom,
} from '../utils/eduflowLogic';

interface AcademicsModuleProps {
  userRole: UserRole;
  classes: SchoolClass[];
  setClasses: React.Dispatch<React.SetStateAction<SchoolClass[]>>;
  subjects: Subject[];
  setSubjects: React.Dispatch<React.SetStateAction<Subject[]>>;
  staff: Staff[];
  assignments: SubjectAssignment[];
  setAssignments: React.Dispatch<React.SetStateAction<SubjectAssignment[]>>;
  timetable: TimetableEntry[];
  setTimetable: React.Dispatch<React.SetStateAction<TimetableEntry[]>>;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  settings: AppSettings;
  setSettings?: React.Dispatch<React.SetStateAction<AppSettings>>;
  onAddAudit: (action: string, details: string, category?: AuditEntry['category']) => void;
  onToast: (msg: string) => void;
  initialSubTab?: 'timetable' | 'assignments' | 'subjects' | 'classes';
  subTabTrigger?: number;
  darkMode: boolean;
}

export const AcademicsModule: React.FC<AcademicsModuleProps> = ({
  userRole,
  classes,
  setClasses,
  subjects,
  setSubjects,
  staff,
  assignments,
  setAssignments,
  timetable,
  setTimetable,
  students,
  setStudents,
  settings,
  setSettings,
  onAddAudit,
  onToast,
  initialSubTab,
  subTabTrigger,
  darkMode,
}) => {
  const canEdit = userRole === 'dos' || userRole === 'admin';
  const canManageTimetable = userRole === 'dos';
  const activeLevelGroups = useMemo(
    () => getActiveLevelGroupsForMode(settings.schoolMode),
    [settings.schoolMode]
  );
  const activeClassIds = useMemo(() => new Set(classes.map((c) => c.id)), [classes]);
  const [subTab, setSubTab] = useState<'timetable' | 'assignments' | 'subjects' | 'classes'>(
    initialSubTab || 'timetable'
  );

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab, subTabTrigger]);

  const defaultStudent = students.find((s) => s.id === settings.activeStudentId) || students[0];
  const [selectedClassId, setSelectedClassId] = useState(
    userRole === 'student' || userRole === 'parent'
      ? defaultStudent?.classId || 'c-s1'
      : classes[0]?.id || 'c-s1'
  );
  const [selectedStream, setSelectedStream] = useState(
    userRole === 'student' || userRole === 'parent'
      ? defaultStudent?.stream || 'East'
      : classes[0]?.streams[0] || 'East'
  );
  const [viewScope, setViewScope] = useState<'class' | 'teacher'>(
    userRole === 'teacher' ? 'teacher' : 'class'
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState(
    settings.activeTeacherId || 'st-04'
  );

  // Add/Edit slot modal
  const [editingSlot, setEditingSlot] = useState<{
    day: TimetableEntry['day'];
    period: number;
    timeSlot: string;
    existingId?: string;
    subjectId: string;
    teacherId: string;
    room: string;
  } | null>(null);
  const [clashWarning, setClashWarning] = useState<string[]>([]);

  // New subject form
  const [newSubName, setNewSubName] = useState('');
  const [newSubCode, setNewSubCode] = useState('');
  const [newSubCat, setNewSubCat] = useState<Subject['category']>('Science');
  const [newSubCompulsory, setNewSubCompulsory] = useState(true);
  const [newSubLevels, setNewSubLevels] = useState<('Primary' | 'O-Level' | 'A-Level')[]>(['O-Level']);

  // New assignment form
  const [assignCls, setAssignCls] = useState(classes[0]?.id || 'c-s1');
  const [assignStream, setAssignStream] = useState(classes[0]?.streams[0] || 'East');
  const [assignSub, setAssignSub] = useState(subjects[0]?.id || 'sub-math');
  const [assignTeacher, setAssignTeacher] = useState(
    staff.find((s) => s.role === 'Teacher')?.id || 'st-04'
  );
  const [assignPeriods, setAssignPeriods] = useState(5);

  // Create New Class form + Class Roster/Stream Manager modal
  const [newClassName, setNewClassName] = useState('');
  const [newClassLevel, setNewClassLevel] = useState<SchoolClass['levelGroup']>('O-Level');
  const [newClassStreams, setNewClassStreams] = useState('East, West');
  const [newClassTeacherId, setNewClassTeacherId] = useState(
    staff.find((s) => s.role === 'Teacher')?.id || staff[0]?.id || ''
  );
  const [newClassSubjectIds, setNewClassSubjectIds] = useState<string[]>(
    subjects.slice(0, 4).map((s) => s.id)
  );
  const [managingClassId, setManagingClassId] = useState<string | null>(null);
  const [transferStudentId, setTransferStudentId] = useState<string>(students[0]?.id || '');
  const [transferStream, setTransferStream] = useState<string>('East');
  const [newStreamInput, setNewStreamInput] = useState('');

  const teachers = useMemo(
    () => staff.filter((s) => s.role === 'Teacher' || s.assignedRoles.includes('teacher')),
    [staff]
  );

  const activeClashes = useMemo(() => findAllTimetableClashes(timetable), [timetable]);

  const currentClassObj = classes.find((c) => c.id === selectedClassId) || classes[0];

  const seedRef = useRef(1);

  const nextGenerationSeed = () => {
    seedRef.current += 1;
    const fresh =
      (Date.now() ^ Math.floor(Math.random() * 0x7fffffff) ^ (seedRef.current * 2654435761)) >>>
      0;
    return fresh || seedRef.current;
  };

  useEffect(() => {
    if (!activeLevelGroups.includes(newClassLevel)) {
      setNewClassLevel(activeLevelGroups[0]);
    }
    setNewSubLevels((prev) => {
      const valid = prev.filter((l) => activeLevelGroups.includes(l));
      return valid.length ? valid : [activeLevelGroups[0]];
    });
  }, [activeLevelGroups, newClassLevel]);

  useEffect(() => {
    if (!classes.length) return;
    if (!classes.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(classes[0].id);
      setSelectedStream(classes[0].streams[0] || 'East');
    } else {
      const cls = classes.find((c) => c.id === selectedClassId);
      if (cls && cls.streams.length > 0 && !cls.streams.includes(selectedStream)) {
        setSelectedStream(cls.streams[0]);
      }
    }
    if (!classes.some((c) => c.id === assignCls)) {
      setAssignCls(classes[0].id);
      setAssignStream(classes[0].streams[0] || 'East');
    }
  }, [classes, selectedClassId, selectedStream, assignCls]);

  const handleAutoGenerate = () => {
    if (!currentClassObj) return;
    const seed = nextGenerationSeed();
    const previewNext = generateClashFreeTimetable(
      timetable,
      currentClassObj,
      selectedStream,
      subjects,
      staff,
      assignments,
      seed
    );
    const placedCount = previewNext.filter(
      (t) => t.classId === currentClassObj.id && t.stream === selectedStream
    ).length;
    const skipped = Math.max(0, 30 - placedCount);
    setTimetable((prev) => {
      const hiddenPrev = prev.filter((t) => !activeClassIds.has(t.classId));
      const activePrev = prev.filter((t) => activeClassIds.has(t.classId));
      const nextActive = generateClashFreeTimetable(
        activePrev,
        currentClassObj,
        selectedStream,
        subjects,
        staff,
        assignments,
        seed
      );
      return [...hiddenPrev, ...nextActive];
    });
    onAddAudit(
      'Timetable auto-generated',
      `${currentClassObj.name} (${selectedStream}) · ${placedCount}/30 lessons`,
      'Academics'
    );
    onToast(
      skipped > 0
        ? `Generated ${placedCount}/30 lessons for ${currentClassObj.name} (${selectedStream}) — ${skipped} left free to avoid teacher clashes`
        : `New clash-free timetable generated for ${currentClassObj.name} (${selectedStream}) — 30/30 lessons`
    );
  };

  const handleAutoGenerateAllStreamsForClass = (cls: SchoolClass) => {
    const baseSeed = nextGenerationSeed();
    let previewNext = [...timetable];
    let totalPlaced = 0;
    cls.streams.forEach((stream, idx) => {
      previewNext = generateClashFreeTimetable(
        previewNext,
        cls,
        stream,
        subjects,
        staff,
        assignments,
        baseSeed + idx * 131 + 17
      );
      totalPlaced += previewNext.filter((t) => t.classId === cls.id && t.stream === stream).length;
    });
    setTimetable((prev) => {
      const hiddenPrev = prev.filter((t) => !activeClassIds.has(t.classId));
      let nextActive = prev.filter((t) => activeClassIds.has(t.classId));
      cls.streams.forEach((stream, idx) => {
        nextActive = generateClashFreeTimetable(
          nextActive,
          cls,
          stream,
          subjects,
          staff,
          assignments,
          baseSeed + idx * 131 + 17
        );
      });
      return [...hiddenPrev, ...nextActive];
    });
    onAddAudit(
      'Stream timetables generated',
      `Auto-generated clash-free timetables for ${cls.name} (${cls.streams.join(', ')}) · ${totalPlaced} lessons`,
      'Academics'
    );
    onToast(
      `Generated new clash-free timetables for all ${cls.streams.length} streams of ${cls.name} (${totalPlaced} lessons)`
    );
  };

  const handleAutoGenerateWholeSchool = () => {
    const seed = nextGenerationSeed();
    const nextActive = generateAllClassTimetables(classes, subjects, staff, assignments, seed);
    const clashes = findAllTimetableClashes(nextActive);
    const streamCount = classes.reduce((sum, c) => sum + Math.max(1, c.streams.length), 0);
    setTimetable((prev) => {
      const hiddenPrev = prev.filter((t) => !activeClassIds.has(t.classId));
      return [...hiddenPrev, ...nextActive];
    });
    onAddAudit(
      'Whole-school timetable generated',
      `${classes.length} classes · ${streamCount} streams · ${nextActive.length} lessons · ${clashes.length} clashes`,
      'Academics'
    );
    onToast(
      `New whole-school timetable generated: ${nextActive.length} lessons across ${streamCount} streams (${clashes.length} clashes)`
    );
  };

  const handleSaveSlot = () => {
    if (!editingSlot) return;
    const cand: Omit<TimetableEntry, 'id'> = {
      classId: selectedClassId,
      stream: selectedStream,
      day: editingSlot.day,
      period: editingSlot.period,
      subjectId: editingSlot.subjectId,
      teacherId: editingSlot.teacherId,
      room: editingSlot.room,
      timeSlot: editingSlot.timeSlot,
    };
    const issues = detectTimetableClashes(timetable, cand, editingSlot.existingId);
    if (issues.length > 0) {
      setClashWarning(issues);
      return;
    }
    if (editingSlot.existingId) {
      setTimetable((prev) =>
        prev.map((t) => (t.id === editingSlot.existingId ? { ...t, ...cand } : t))
      );
      onToast('Lesson updated cleanly');
    } else {
      setTimetable((prev) => [...prev, { id: `tt-${Date.now()}`, ...cand }]);
      onToast('Lesson added cleanly');
    }
    setEditingSlot(null);
    setClashWarning([]);
  };

  const handleDragStart = (e: React.DragEvent, slotId: string) => {
    if (!canManageTimetable) return;
    e.dataTransfer.setData('text/plain', slotId);
  };

  const handleDropOnCell = (
    e: React.DragEvent,
    targetDay: TimetableEntry['day'],
    targetPeriod: number,
    targetTimeSlot: string
  ) => {
    e.preventDefault();
    if (!canManageTimetable) return;
    const slotId = e.dataTransfer.getData('text/plain');
    const source = timetable.find((t) => t.id === slotId);
    if (!source) return;
    const cand: Omit<TimetableEntry, 'id'> = {
      ...source,
      day: targetDay,
      period: targetPeriod,
      timeSlot: targetTimeSlot,
    };
    const clashes = detectTimetableClashes(timetable, cand, source.id);
    if (clashes.length > 0) {
      onToast(`Move blocked: ${clashes[0]}`);
      return;
    }
    setTimetable((prev) =>
      prev.map((t) =>
        t.id === source.id
          ? { ...t, day: targetDay, period: targetPeriod, timeSlot: targetTimeSlot }
          : t
      )
    );
    onToast(`Moved lesson to ${targetDay} P${targetPeriod}`);
  };

  const exportTimetableCsv = () => {
    const headers = ['Day', 'Period', 'Time', 'Class', 'Stream', 'Subject', 'Teacher', 'Room'];
    const rows = timetable.map((t) => [
      t.day,
      `P${t.period}`,
      t.timeSlot,
      classes.find((c) => c.id === t.classId)?.name || t.classId,
      t.stream,
      subjects.find((s) => s.id === t.subjectId)?.name || t.subjectId,
      staff.find((st) => st.id === t.teacherId)?.fullName || t.teacherId,
      t.room,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((x) => `"${x}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `EduFlow_Timetable_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Navigation & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('timetable')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              subTab === 'timetable'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {canManageTimetable ? 'Timetable Builder' : 'Weekly Timetable'}
          </button>
          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => setSubTab('assignments')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                  subTab === 'assignments'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Assign Teachers &amp; Subjects ({assignments.length})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('subjects')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                  subTab === 'subjects'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Subjects ({subjects.length})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('classes')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                  subTab === 'classes'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Classes ({classes.length})
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportTimetableCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          {canEdit && subTab !== 'subjects' && (
            <button
              type="button"
              onClick={() => setSubTab('subjects')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-500/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-xs font-semibold whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add New Subject
            </button>
          )}
          {canManageTimetable && subTab === 'timetable' && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleAutoGenerate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Generate ({selectedStream})
              </button>
              {currentClassObj && currentClassObj.streams.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleAutoGenerateAllStreamsForClass(currentClassObj)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-600 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-xs font-semibold whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Generate Class Streams ({currentClassObj.streams.length})
                </button>
              )}
              <button
                type="button"
                onClick={handleAutoGenerateWholeSchool}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                Auto-Generate All Classes
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Clash Status Banner (DOS) or Read-only Notice (Non-DOS) */}
      {subTab === 'timetable' && !canManageTimetable && (
        <div className="p-3 rounded-xl border bg-slate-100/80 dark:bg-slate-900 border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <span>
            <strong>View Only Timetable:</strong> Only the <strong>Director of Studies (DOS)</strong> can generate, edit, or move timetable lessons.
          </span>
        </div>
      )}
      {canManageTimetable && subTab === 'timetable' && (
        <div
          className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2.5 text-xs ${
            activeClashes.length > 0
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {activeClashes.length > 0 ? (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{activeClashes.length} clash(es) detected: {activeClashes[0].message}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>0 timetable clashes detected across all classes, teachers, and rooms. Drag lessons to move them.</span>
              </>
            )}
          </div>
          {activeClashes.length > 0 && (
            <button
              type="button"
              onClick={handleAutoGenerateWholeSchool}
              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold whitespace-nowrap"
            >
              Fix Clashes (Regenerate All)
            </button>
          )}
        </div>
      )}

      {subTab === 'timetable' && (
        <div
          className={`rounded-2xl border p-5 space-y-4 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          {/* Timetable Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {canManageTimetable && (
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setViewScope('class')}
                  className={`px-3 py-1.5 text-xs font-semibold ${
                    viewScope === 'class' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  By Class &amp; Stream
                </button>
                <button
                  type="button"
                  onClick={() => setViewScope('teacher')}
                  className={`px-3 py-1.5 text-xs font-semibold ${
                    viewScope === 'teacher' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  By Teacher
                </button>
              </div>
            )}

            {viewScope === 'class' ? (
              <>
                <select
                  value={selectedClassId}
                  onChange={(e) => {
                    const cls = classes.find((c) => c.id === e.target.value);
                    setSelectedClassId(e.target.value);
                    if (cls && !cls.streams.includes(selectedStream)) {
                      setSelectedStream(cls.streams[0] || 'East');
                    }
                  }}
                  aria-label="Select timetable class"
                  className={`px-3 py-1.5 rounded-xl border text-xs ${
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
                  value={selectedStream}
                  onChange={(e) => setSelectedStream(e.target.value)}
                  aria-label="Select stream"
                  className={`px-3 py-1.5 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {(currentClassObj?.streams || ['East']).map((st) => (
                    <option key={st} value={st}>
                      {st} Stream
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                aria-label="Select teacher timetable"
                className={`px-3 py-1.5 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.department})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Grid */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 px-2 text-left w-28">Period</th>
                  {TT_DAYS.map((day) => (
                    <th key={day} className="py-2.5 px-2 text-left">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {TT_PERIODS.slice(0, 6).map((p) => (
                  <tr key={p.period}>
                    <td className="py-2 px-2 align-top font-semibold text-slate-600 dark:text-slate-300">
                      <div>Period {p.period}</div>
                      <div className="text-[10px] font-normal text-slate-400 tabular-nums">{p.timeSlot}</div>
                    </td>
                    {TT_DAYS.map((day) => {
                      const slot = timetable.find((t) =>
                        viewScope === 'teacher'
                          ? t.teacherId === selectedTeacherId && t.day === day && t.period === p.period
                          : t.classId === selectedClassId &&
                            t.stream === selectedStream &&
                            t.day === day &&
                            t.period === p.period
                      );
                      const sub = slot ? subjects.find((s) => s.id === slot.subjectId) : null;
                      const tch = slot ? staff.find((st) => st.id === slot.teacherId) : null;
                      return (
                        <td
                          key={day}
                          className="p-1.5 align-top"
                          onDragOver={(e) => canManageTimetable && e.preventDefault()}
                          onDrop={(e) => handleDropOnCell(e, day, p.period, p.timeSlot)}
                        >
                          {slot ? (
                            <div
                              draggable={canManageTimetable}
                              onDragStart={(e) => handleDragStart(e, slot.id)}
                              onClick={() => {
                                if (!canManageTimetable || viewScope !== 'class') return;
                                setClashWarning([]);
                                setEditingSlot({
                                  day,
                                  period: p.period,
                                  timeSlot: p.timeSlot,
                                  existingId: slot.id,
                                  subjectId: slot.subjectId,
                                  teacherId: slot.teacherId,
                                  room: slot.room,
                                });
                              }}
                              className={`p-2 rounded-xl border bg-emerald-500/10 border-emerald-500/30 ${
                                canManageTimetable && viewScope === 'class' ? 'cursor-pointer hover:bg-emerald-500/20' : ''
                              }`}
                            >
                              <div className="font-bold text-emerald-700 dark:text-emerald-300 truncate">
                                {sub?.name || slot.subjectId}
                              </div>
                              <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                                {viewScope === 'teacher'
                                  ? `${classes.find((c) => c.id === slot.classId)?.name} (${slot.stream})`
                                  : tch?.fullName || 'Unassigned'}
                              </div>
                              <div className="text-[10px] text-slate-400">{slot.room}</div>
                            </div>
                          ) : canManageTimetable && viewScope === 'class' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setClashWarning([]);
                                setEditingSlot({
                                  day,
                                  period: p.period,
                                  timeSlot: p.timeSlot,
                                  subjectId: subjects[0]?.id || '',
                                  teacherId: teachers[0]?.id || '',
                                  room: currentClassObj
                                    ? getDefaultClassRoom(currentClassObj, selectedStream)
                                    : `Room ${selectedStream}`,
                                });
                              }}
                              className="w-full h-14 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-400 hover:border-emerald-500 hover:text-emerald-500 text-[11px]"
                            >
                              + Add
                            </button>
                          ) : (
                            <div className="h-14 rounded-xl bg-slate-50 dark:bg-slate-950/50 flex items-center justify-center text-[10px] text-slate-400">
                              Free
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'assignments' && canEdit && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div
            className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base">Assign Teacher to Class &amp; Subject</h3>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block mb-1 text-slate-500">Class</label>
                <select
                  value={assignCls}
                  onChange={(e) => {
                    const cid = e.target.value;
                    setAssignCls(cid);
                    const clsObj = classes.find((c) => c.id === cid);
                    setAssignStream(clsObj?.streams[0] || 'East');
                  }}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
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
                <label className="block mb-1 text-slate-500">Stream</label>
                <select
                  value={assignStream}
                  onChange={(e) => setAssignStream(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {(classes.find((c) => c.id === assignCls)?.streams || ['East']).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 text-slate-500">Subject</label>
                <select
                  value={assignSub}
                  onChange={(e) => setAssignSub(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 text-slate-500">Teacher</label>
                <select
                  value={assignTeacher}
                  onChange={(e) => setAssignTeacher(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 text-slate-500">Lessons Per Week</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={assignPeriods}
                  onChange={(e) => setAssignPeriods(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-xl border tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const id = `as-${Date.now()}`;
                  setAssignments((prev) => [
                    {
                      id,
                      classId: assignCls,
                      stream: assignStream,
                      subjectId: assignSub,
                      teacherId: assignTeacher,
                      periodsPerWeek: assignPeriods,
                    },
                    ...prev,
                  ]);
                  const cName = classes.find((c) => c.id === assignCls)?.name || assignCls;
                  const sName = subjects.find((s) => s.id === assignSub)?.name || assignSub;
                  const tName = staff.find((t) => t.id === assignTeacher)?.fullName || assignTeacher;
                  onAddAudit(
                    'Teacher assigned to subject',
                    `${tName} assigned ${sName} in ${cName} (${assignStream})`,
                    'Academics'
                  );
                  onToast('Teacher assigned to subject & class');
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                Save Subject Assignment
              </button>
            </div>
          </div>

          <div
            className={`lg:col-span-8 rounded-2xl border p-5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base mb-3">Active Teacher &amp; Subject Allocations</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">Class &amp; Stream</th>
                    <th className="py-2 pr-3">Subject</th>
                    <th className="py-2 pr-3">Teacher</th>
                    <th className="py-2 pr-3 text-right">Lessons/Wk</th>
                    <th className="py-2 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {assignments.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 pr-3 font-medium">
                        {classes.find((c) => c.id === a.classId)?.name} ({a.stream})
                      </td>
                      <td className="py-2.5 pr-3">
                        {subjects.find((s) => s.id === a.subjectId)?.name || a.subjectId}
                      </td>
                      <td className="py-2.5 pr-3">
                        {staff.find((t) => t.id === a.teacherId)?.fullName || a.teacherId}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{a.periodsPerWeek}</td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setAssignments((prev) => prev.filter((x) => x.id !== a.id))}
                          className="text-rose-500 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'subjects' && canEdit && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div
            className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-500" />
              Add New Subject
            </h3>
            <input
              type="text"
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
              placeholder="Subject name (e.g. Agriculture)"
              className={`w-full px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <input
              type="text"
              value={newSubCode}
              onChange={(e) => setNewSubCode(e.target.value.toUpperCase())}
              placeholder="Short code (e.g. AGR)"
              className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <select
              value={newSubCat}
              onChange={(e) => setNewSubCat(e.target.value as Subject['category'])}
              className={`w-full px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            >
              <option value="Mandatory">Mandatory</option>
              <option value="Science">Science</option>
              <option value="Arts">Arts</option>
              <option value="Practical">Practical</option>
            </select>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setNewSubCompulsory(true)}
                className={`py-2 rounded-xl border font-semibold ${
                  newSubCompulsory
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Compulsory
              </button>
              <button
                type="button"
                onClick={() => setNewSubCompulsory(false)}
                className={`py-2 rounded-xl border font-semibold ${
                  !newSubCompulsory
                    ? 'bg-amber-600 border-amber-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Optional
              </button>
            </div>
            <div className="flex flex-wrap gap-2 text-xs pt-0.5">
              {activeLevelGroups.map((lvl) => {
                const active = newSubLevels.includes(lvl);
                return (
                  <label key={lvl} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() =>
                        setNewSubLevels((prev) =>
                          active ? prev.filter((x) => x !== lvl) : [...prev, lvl]
                        )
                      }
                    />
                    <span>{lvl}</span>
                  </label>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                const cleanName = newSubName.trim();
                const cleanCode = newSubCode.trim().toUpperCase();
                if (!cleanName || !cleanCode) {
                  onToast('Please enter both a subject name and short code (e.g. Agriculture / AGR)');
                  return;
                }
                const targetLevels = newSubLevels.length ? newSubLevels : [activeLevelGroups[0]];
                const createdId = `sub-${Date.now()}`;
                setSubjects((prev) => [
                  ...prev,
                  {
                    id: createdId,
                    name: cleanName,
                    code: cleanCode,
                    category: newSubCat,
                    isCompulsory: newSubCompulsory,
                    levels: targetLevels,
                  },
                ]);
                if (setSettings) {
                  setSettings((prev) => {
                    const nextLevelSubjects = { ...(prev.levelSubjects || {}) };
                    targetLevels.forEach((lvl) => {
                      const existing = nextLevelSubjects[lvl] || { compulsoryIds: [], optionalIds: [] };
                      const comp = existing.compulsoryIds.filter((id) => id !== createdId);
                      const opt = existing.optionalIds.filter((id) => id !== createdId);
                      if (newSubCompulsory) comp.push(createdId);
                      else opt.push(createdId);
                      nextLevelSubjects[lvl] = { compulsoryIds: comp, optionalIds: opt };
                    });
                    return { ...prev, levelSubjects: nextLevelSubjects as AppSettings['levelSubjects'] };
                  });
                }
                onAddAudit(
                  'Subject created',
                  `${cleanName} (${cleanCode}) · ${newSubCompulsory ? 'Compulsory' : 'Optional'}`,
                  'Academics'
                );
                onToast(`Added ${newSubCompulsory ? 'compulsory' : 'optional'} subject: ${cleanName}`);
                setNewSubName('');
                setNewSubCode('');
              }}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Subject
            </button>
          </div>

          <div
            className={`lg:col-span-8 rounded-2xl border p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            {subjects.map((sub) => (
              <div
                key={sub.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-sm">{sub.name}</div>
                  <div className="text-xs text-slate-500">
                    {sub.code} &bull; {sub.category} &bull; {(sub.levels || ['Primary', 'O-Level']).join(', ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextFlag = !(sub.isCompulsory ?? sub.category === 'Mandatory');
                    setSubjects((prev) =>
                      prev.map((x) => (x.id === sub.id ? { ...x, isCompulsory: nextFlag } : x))
                    );
                    if (setSettings) {
                      setSettings((prev) => {
                        const nextLevelSubjects = { ...(prev.levelSubjects || {}) };
                        (sub.levels || activeLevelGroups).forEach((lvl) => {
                          const existing = nextLevelSubjects[lvl];
                          if (!existing) return;
                          const comp = existing.compulsoryIds.filter((id) => id !== sub.id);
                          const opt = existing.optionalIds.filter((id) => id !== sub.id);
                          if (nextFlag) comp.push(sub.id);
                          else opt.push(sub.id);
                          nextLevelSubjects[lvl] = { compulsoryIds: comp, optionalIds: opt };
                        });
                        return { ...prev, levelSubjects: nextLevelSubjects as AppSettings['levelSubjects'] };
                      });
                    }
                    onToast(`${sub.name} marked as ${nextFlag ? 'Compulsory' : 'Optional'}`);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 ${
                    sub.isCompulsory ?? sub.category === 'Mandatory'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {sub.isCompulsory ?? sub.category === 'Mandatory' ? 'Compulsory' : 'Optional'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'classes' && canEdit && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create New Class & Assign Subjects */}
          <div
            className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 h-fit ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-500" />
              Create New Class
            </h3>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Class Name</label>
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="e.g. Senior Five (S.5)"
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-500 mb-1">Level</label>
                  <select
                    value={newClassLevel}
                    onChange={(e) => setNewClassLevel(e.target.value as SchoolClass['levelGroup'])}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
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
                  <label className="block text-slate-500 mb-1">Class Teacher (Required)</label>
                  <select
                    required
                    value={newClassTeacherId}
                    onChange={(e) => setNewClassTeacherId(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    <option value="">-- Select Class Teacher --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Streams (comma-separated)</label>
                <input
                  type="text"
                  value={newClassStreams}
                  onChange={(e) => setNewClassStreams(e.target.value)}
                  placeholder="East, West"
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Assign Subjects to Class</label>
                <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-2 rounded-xl border border-slate-200 dark:border-slate-800">
                  {subjects.map((sub) => {
                    const checked = newClassSubjectIds.includes(sub.id);
                    return (
                      <label key={sub.id} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewClassSubjectIds((prev) =>
                              checked ? prev.filter((x) => x !== sub.id) : [...prev, sub.id]
                            )
                          }
                        />
                        <span className="truncate">{sub.code}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newClassName.trim()) {
                    onToast('Enter a class name first');
                    return;
                  }
                  if (!newClassTeacherId) {
                    onToast('Please assign a Class Teacher for this class');
                    return;
                  }
                  const streams = newClassStreams
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const safeStreams = streams.length ? streams : ['East'];
                  const classId = `c-${Date.now()}`;
                  const createdClass: SchoolClass = {
                    id: classId,
                    name: newClassName.trim(),
                    levelGroup: newClassLevel,
                    streams: safeStreams,
                    classTeacherId: newClassTeacherId,
                  };
                  setClasses((prev) => [...prev, createdClass]);

                  const defaultTeacher = newClassTeacherId || teachers[0]?.id || 'st-04';
                  const newAllocations: SubjectAssignment[] = [];
                  safeStreams.forEach((stream) => {
                    newClassSubjectIds.forEach((subId, sIdx) => {
                      newAllocations.push({
                        id: `sa-${Date.now()}-${stream}-${sIdx}`,
                        classId,
                        stream,
                        subjectId: subId,
                        teacherId: teachers[sIdx % Math.max(1, teachers.length)]?.id || defaultTeacher,
                        periodsPerWeek: 4,
                      });
                    });
                  });
                  if (newAllocations.length > 0) {
                    setAssignments((prev) => [...newAllocations, ...prev]);
                  }

                  onAddAudit(
                    'Class created',
                    `${createdClass.name} (${safeStreams.join(', ')}) with ${newClassSubjectIds.length} subjects`,
                    'Academics'
                  );
                  onToast(`Created ${createdClass.name} with ${safeStreams.length} stream(s)`);
                  setNewClassName('');
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Create Class &amp; Assign Subjects
              </button>
            </div>
          </div>

          {/* Class Cards */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {classes.map((cls) => {
              const clsStudents = students.filter((s) => s.classId === cls.id);
              const teacher = staff.find((t) => t.id === cls.classTeacherId);
              const clsSubjects = [
                ...new Set(assignments.filter((a) => a.classId === cls.id).map((a) => a.subjectId)),
              ];
              return (
                <div
                  key={cls.id}
                  className={`rounded-2xl border p-5 space-y-3 ${
                    darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-base">{cls.name}</div>
                      <div className="text-xs text-slate-500">
                        {cls.levelGroup} &bull; Streams: {cls.streams.join(', ')}
                      </div>
                    </div>
                    <span className="text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {clsStudents.length} Students
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <div>
                      Class Teacher: <strong>{teacher?.fullName || 'Not set'}</strong>
                    </div>
                    <div>
                      Assigned Subjects:{' '}
                      <span className="text-slate-500">
                        {clsSubjects.length
                          ? clsSubjects
                              .map((id) => subjects.find((s) => s.id === id)?.code || id)
                              .join(', ')
                          : 'None yet'}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setManagingClassId(cls.id);
                        setTransferStream(cls.streams[0] || 'East');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Users className="w-3.5 h-3.5 text-emerald-500" />
                      Assign Students &amp; Streams
                    </button>
                    {canManageTimetable && (
                      <button
                        type="button"
                        onClick={() => handleAutoGenerateAllStreamsForClass(cls)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Generate Stream Timetables
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Manage Class Students & Streams Modal */}
      {managingClassId && (() => {
        const cls = classes.find((c) => c.id === managingClassId);
        if (!cls) return null;
        const roster = students.filter((s) => s.classId === cls.id);
        const otherStudents = students.filter((s) => s.classId !== cls.id);
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div
              className={`w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border p-6 space-y-4 ${
                darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-xl'
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-bold text-base">
                    Manage Students &amp; Streams — {cls.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Streams: {cls.streams.join(', ')} &bull; {roster.length} student(s) currently in class
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setManagingClassId(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="font-semibold text-slate-600 dark:text-slate-300">Add Stream to {cls.name}</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newStreamInput}
                      onChange={(e) => setNewStreamInput(e.target.value)}
                      placeholder="e.g. North, Blue, Arts"
                      className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border ${
                        darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = newStreamInput.trim();
                        if (!val) return;
                        if (cls.streams.includes(val)) {
                          onToast(`Stream ${val} already exists`);
                          return;
                        }
                        setClasses((prev) =>
                          prev.map((c) => (c.id === cls.id ? { ...c, streams: [...c.streams, val] } : c))
                        );
                        setNewStreamInput('');
                        onAddAudit('Stream created', `Added ${val} stream to ${cls.name}`, 'Academics');
                        onToast(`Created ${val} stream in ${cls.name}`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold whitespace-nowrap"
                    >
                      + Stream
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="font-semibold text-slate-600 dark:text-slate-300">Assigned Class Teacher</div>
                  <select
                    value={cls.classTeacherId}
                    onChange={(e) => {
                      const nextTeacherId = e.target.value;
                      setClasses((prev) =>
                        prev.map((c) => (c.id === cls.id ? { ...c, classTeacherId: nextTeacherId } : c))
                      );
                      const tName = staff.find((t) => t.id === nextTeacherId)?.fullName || nextTeacherId;
                      onAddAudit('Class teacher updated', `${tName} assigned Class Teacher of ${cls.name}`, 'Academics');
                      onToast(`Assigned ${tName} as Class Teacher of ${cls.name}`);
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {otherStudents.length > 0 && (
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2 text-xs">
                  <div className="font-semibold">Assign / Move Student Into {cls.name}</div>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={transferStudentId}
                      onChange={(e) => setTransferStudentId(e.target.value)}
                      className={`flex-1 min-w-[180px] px-3 py-1.5 rounded-xl border ${
                        darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                      }`}
                    >
                      {otherStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.fullName} ({s.admissionNo}) — {classes.find((c) => c.id === s.classId)?.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={transferStream}
                      onChange={(e) => setTransferStream(e.target.value)}
                      className={`px-3 py-1.5 rounded-xl border ${
                        darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                      }`}
                    >
                      {cls.streams.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const target = students.find((s) => s.id === transferStudentId);
                        if (!target) return;
                        setStudents((prev) =>
                          prev.map((s) =>
                            s.id === target.id
                              ? { ...s, classId: cls.id, stream: transferStream }
                              : s
                          )
                        );
                        onAddAudit(
                          'Student assigned to class',
                          `${target.fullName} assigned to ${cls.name} (${transferStream})`,
                          'Academics'
                        );
                        onToast(`${target.fullName} assigned to ${cls.name} (${transferStream})`);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold whitespace-nowrap"
                    >
                      Assign to Class
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2 text-xs">
                <div className="font-semibold text-slate-500">Current Class Roster ({roster.length})</div>
                {roster.length === 0 ? (
                  <p className="text-slate-500 py-3">No students assigned to {cls.name} yet.</p>
                ) : (
                  roster.map((st) => (
                    <div
                      key={st.id}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div>
                        <span className="font-semibold">{st.fullName}</span>{' '}
                        <span className="text-slate-500">({st.admissionNo})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500">Stream:</span>
                        <select
                          value={st.stream}
                          onChange={(e) => {
                            const nextStream = e.target.value;
                            setStudents((prev) =>
                              prev.map((x) => (x.id === st.id ? { ...x, stream: nextStream } : x))
                            );
                            onToast(`Moved ${st.fullName} to ${nextStream} stream`);
                          }}
                          className={`px-2.5 py-1 rounded-lg border ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        >
                          {cls.streams.map((streamName) => (
                            <option key={streamName} value={streamName}>
                              {streamName}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Edit/Add Lesson Slot Modal */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-2xl border p-6 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xl'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editingSlot.existingId ? 'Edit Lesson' : 'Add Lesson'} &bull; {editingSlot.day} P
                {editingSlot.period}
              </h3>
              <button type="button" onClick={() => setEditingSlot(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            {clashWarning.length > 0 && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-600 dark:text-rose-300 space-y-1">
                {clashWarning.map((msg) => (
                  <div key={msg}>{msg}</div>
                ))}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block mb-1 font-medium">Subject</label>
                <select
                  value={editingSlot.subjectId}
                  onChange={(e) => setEditingSlot({ ...editingSlot, subjectId: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium">Teacher</label>
                <select
                  value={editingSlot.teacherId}
                  onChange={(e) => setEditingSlot({ ...editingSlot, teacherId: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium">Room / Lab</label>
                <input
                  type="text"
                  value={editingSlot.room}
                  onChange={(e) => setEditingSlot({ ...editingSlot, room: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {editingSlot.existingId ? (
                <button
                  type="button"
                  onClick={() => {
                    setTimetable((prev) => prev.filter((t) => t.id !== editingSlot.existingId));
                    setEditingSlot(null);
                    onToast('Lesson removed');
                  }}
                  className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                >
                  Remove Slot
                </button>
              ) : (
                <div />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveSlot}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  Save Lesson
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
