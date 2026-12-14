import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  GraduationCap,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Sliders,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ALevelCombination,
  AppSettings,
  AuditEntry,
  GradingRule,
  SchoolClass,
  SchoolLevelGroup,
  SchoolMode,
  Staff,
  Student,
  Subject,
  UserRole,
} from '../types';
import { ROLE_CONFIGS } from '../data/roleConfig';
import {
  formatDateDMY,
  getActiveLevelGroupsForMode,
  getSchoolModeLabel,
} from '../utils/eduflowLogic';
import { downloadEduflowSourceZip } from '../utils/sourceExport';

interface SettingsModuleProps {
  userRole: UserRole;
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  staff: Staff[];
  setStaff: React.Dispatch<React.SetStateAction<Staff[]>>;
  classes?: SchoolClass[];
  setClasses?: React.Dispatch<React.SetStateAction<SchoolClass[]>>;
  subjects?: Subject[];
  setSubjects?: React.Dispatch<React.SetStateAction<Subject[]>>;
  students?: Student[];
  setStudents?: React.Dispatch<React.SetStateAction<Student[]>>;
  gradingRules?: GradingRule[];
  setGradingRules?: React.Dispatch<React.SetStateAction<GradingRule[]>>;
  auditTrail: AuditEntry[];
  onAddAudit?: (action: string, details: string, category?: AuditEntry['category']) => void;
  onExportAllData: () => void;
  onImportAllData: (jsonData: string) => void;
  onResetData: () => void;
  onToast: (msg: string) => void;
  initialSubTab?: 'school' | 'curriculum' | 'preferences' | 'roles' | 'audit' | 'backup';
  subTabTrigger?: number;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

const inferAuditCategory = (entry: AuditEntry): NonNullable<AuditEntry['category']> => {
  if (entry.category) return entry.category;
  const text = `${entry.action} ${entry.details}`.toLowerCase();
  if (text.includes('payment') || text.includes('fee') || text.includes('expense') || text.includes('payroll')) {
    return 'Finance';
  }
  if (text.includes('student') || text.includes('admission')) return 'Students';
  if (text.includes('mark') || text.includes('exam') || text.includes('timetable') || text.includes('class') || text.includes('subject')) {
    return 'Academics';
  }
  if (text.includes('staff') || text.includes('teacher') || text.includes('leave')) return 'Staff';
  return 'Settings';
};

export const SettingsModule: React.FC<SettingsModuleProps> = ({
  userRole,
  settings,
  setSettings,
  staff,
  setStaff,
  classes = [],
  setClasses,
  subjects = [],
  setSubjects,
  students = [],
  setStudents,
  auditTrail,
  onAddAudit,
  onExportAllData,
  onImportAllData,
  onResetData,
  onToast,
  initialSubTab,
  subTabTrigger,
  darkMode,
  setDarkMode,
}) => {
  const isBursar = userRole === 'bursar';
  const isDOS = userRole === 'dos' || userRole === 'admin';
  const isAdmin = userRole === 'admin';
  const activeLevelGroups = useMemo(
    () => getActiveLevelGroupsForMode(settings.schoolMode),
    [settings.schoolMode]
  );
  const canEditSchool =
    userRole === 'dos' || userRole === 'head_teacher' || userRole === 'deputy_head' || userRole === 'admin';

  const [subTab, setSubTab] = useState<'school' | 'curriculum' | 'preferences' | 'roles' | 'audit' | 'backup'>(
    initialSubTab || (isBursar ? 'audit' : userRole === 'dos' ? 'curriculum' : 'school')
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);

  // DOS Curriculum & Class Removal state
  const [curriculumLevel, setCurriculumLevel] = useState<SchoolLevelGroup>(
    activeLevelGroups.includes('O-Level') ? 'O-Level' : activeLevelGroups[0]
  );
  const [quickSubName, setQuickSubName] = useState('');
  const [quickSubCode, setQuickSubCode] = useState('');
  const [quickSubCompulsory, setQuickSubCompulsory] = useState(true);
  const [newCombCode, setNewCombCode] = useState('');
  const [newCombName, setNewCombName] = useState('');
  const [newCombPrincipals, setNewCombPrincipals] = useState<string[]>(['sub-phy', 'sub-chem', 'sub-math']);
  const [newCombSub, setNewCombSub] = useState('sub-ict');
  const [classToRemoveId, setClassToRemoveId] = useState<string>('');

  // Audit filters
  const [auditSearch, setAuditSearch] = useState('');
  const [auditCategory, setAuditCategory] = useState<'All' | NonNullable<AuditEntry['category']>>('All');
  const [auditActor, setAuditActor] = useState<string>('all');

  useEffect(() => {
    if (!activeLevelGroups.includes(curriculumLevel)) {
      setCurriculumLevel(activeLevelGroups[0]);
    }
  }, [activeLevelGroups, curriculumLevel]);

  useEffect(() => {
    if (initialSubTab) {
      if (isBursar && initialSubTab !== 'audit' && initialSubTab !== 'preferences') {
        setSubTab('audit');
      } else {
        setSubTab(initialSubTab);
      }
    } else if (isBursar) {
      setSubTab('audit');
    } else if (userRole === 'dos') {
      setSubTab('curriculum');
    }
  }, [initialSubTab, subTabTrigger, isBursar, userRole]);

  const toggleStaffRole = (staffId: string, role: UserRole) => {
    setStaff((prev) =>
      prev.map((st) => {
        if (st.id !== staffId) return st;
        const has = st.assignedRoles.includes(role);
        const nextRoles = has
          ? st.assignedRoles.filter((r) => r !== role)
          : [...st.assignedRoles, role];
        return { ...st, assignedRoles: nextRoles.length ? nextRoles : [role] };
      })
    );
    onAddAudit?.('Role permissions updated', `Changed access roles for staff ${staffId}`, 'Settings');
    onToast('Updated user role permissions');
  };


  const enrichedAudit = useMemo(
    () => auditTrail.map((a) => ({ ...a, resolvedCategory: inferAuditCategory(a) })),
    [auditTrail]
  );

  const uniqueActors = useMemo(
    () => [...new Set(enrichedAudit.map((a) => a.actor))],
    [enrichedAudit]
  );

  const filteredAudit = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return enrichedAudit.filter((a) => {
      if (auditCategory !== 'All' && a.resolvedCategory !== auditCategory) return false;
      if (auditActor !== 'all' && a.actor !== auditActor) return false;
      if (
        q &&
        !a.action.toLowerCase().includes(q) &&
        !a.details.toLowerCase().includes(q) &&
        !a.actor.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [enrichedAudit, auditCategory, auditActor, auditSearch]);

  const exportAuditCsv = () => {
    const headers = ['Date', 'Category', 'What Happened', 'Plain-English Details', 'Done By'];
    const rows = filteredAudit.map((a) => [
      formatDateDMY(a.date),
      a.resolvedCategory,
      a.action,
      a.details,
      a.actor,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((x) => `"${x}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `EduFlow_Audit_Log_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap gap-2">
        {isDOS && (
          <button
            type="button"
            onClick={() => setSubTab('curriculum')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              subTab === 'curriculum'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            DOS Curriculum, Combinations &amp; Finished Classes
          </button>
        )}
        {canEditSchool && (
          <button
            type="button"
            onClick={() => setSubTab('school')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              subTab === 'school'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            School Details &amp; Term Dates
          </button>
        )}
        <button
          type="button"
          onClick={() => setSubTab('preferences')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
            subTab === 'preferences'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          App Display &amp; Targets
        </button>
        {canEditSchool && (
          <button
            type="button"
            onClick={() => setSubTab('roles')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              subTab === 'roles'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            User Role Assignments
          </button>
        )}
        <button
          type="button"
          onClick={() => setSubTab('audit')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
            subTab === 'audit'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Activity Audit Log ({auditTrail.length})
        </button>
        {canEditSchool && (
          <button
            type="button"
            onClick={() => setSubTab('backup')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              subTab === 'backup'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Backup &amp; Reset
          </button>
        )}
      </div>

      {subTab === 'curriculum' && isDOS && (
        <div className="space-y-6">
          {/* Compulsory vs Optional Subjects per Level */}
          <div
            className={`rounded-2xl border p-6 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-base flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-500" />
                  Subjects Per School Level (Compulsory vs Optional)
                </h3>
                <p className="text-xs text-slate-500">
                  Set which subjects are Compulsory or Optional for Primary, O-Level, and A-Level students
                </p>
              </div>
              <div className="flex gap-1.5">
                {activeLevelGroups.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setCurriculumLevel(lvl)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                      curriculumLevel === lvl
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {setSubjects && (
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-slate-600 dark:text-slate-300 mr-1">
                  Add New Subject ({curriculumLevel}):
                </span>
                <input
                  type="text"
                  value={quickSubName}
                  onChange={(e) => setQuickSubName(e.target.value)}
                  placeholder="Subject name (e.g. Agriculture)"
                  className={`flex-1 min-w-[160px] px-3 py-1.5 rounded-xl border ${
                    darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                  }`}
                />
                <input
                  type="text"
                  value={quickSubCode}
                  onChange={(e) => setQuickSubCode(e.target.value.toUpperCase())}
                  placeholder="Code (AGR)"
                  className={`w-28 px-3 py-1.5 rounded-xl border font-mono ${
                    darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setQuickSubCompulsory((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl font-semibold ${
                    quickSubCompulsory
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-600/15 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                  }`}
                >
                  {quickSubCompulsory ? 'Compulsory' : 'Optional'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const cleanName = quickSubName.trim();
                    const cleanCode = quickSubCode.trim().toUpperCase();
                    if (!cleanName || !cleanCode) {
                      onToast('Enter both subject name and code');
                      return;
                    }
                    const newId = `sub-${Date.now()}`;
                    setSubjects((prev) => [
                      ...prev,
                      {
                        id: newId,
                        name: cleanName,
                        code: cleanCode,
                        category: quickSubCompulsory ? 'Mandatory' : 'Science',
                        isCompulsory: quickSubCompulsory,
                        levels: [curriculumLevel],
                      },
                    ]);
                    setSettings((prev) => {
                      const existing = prev.levelSubjects?.[curriculumLevel] || { compulsoryIds: [], optionalIds: [] };
                      return {
                        ...prev,
                        levelSubjects: {
                          ...prev.levelSubjects,
                          [curriculumLevel]: {
                            compulsoryIds: quickSubCompulsory
                              ? [...existing.compulsoryIds, newId]
                              : existing.compulsoryIds,
                            optionalIds: !quickSubCompulsory
                              ? [...existing.optionalIds, newId]
                              : existing.optionalIds,
                          },
                        },
                      };
                    });
                    onAddAudit?.(
                      'Subject created',
                      `${cleanName} (${cleanCode}) added to ${curriculumLevel}`,
                      'Academics'
                    );
                    onToast(`Added ${cleanName} (${cleanCode}) to ${curriculumLevel}`);
                    setQuickSubName('');
                    setQuickSubCode('');
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Subject
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {subjects.map((sub) => {
                const lvlCfg = settings.levelSubjects?.[curriculumLevel] || { compulsoryIds: [], optionalIds: [] };
                const isComp = lvlCfg.compulsoryIds.includes(sub.id);
                const isOpt = lvlCfg.optionalIds.includes(sub.id);
                const setSubjectMode = (mode: 'compulsory' | 'optional' | 'none') => {
                  setSettings((prev) => {
                    const current = prev.levelSubjects?.[curriculumLevel] || { compulsoryIds: [], optionalIds: [] };
                    const comp = current.compulsoryIds.filter((x) => x !== sub.id);
                    const opt = current.optionalIds.filter((x) => x !== sub.id);
                    if (mode === 'compulsory') comp.push(sub.id);
                    if (mode === 'optional') opt.push(sub.id);
                    return {
                      ...prev,
                      levelSubjects: {
                        ...prev.levelSubjects,
                        [curriculumLevel]: { compulsoryIds: comp, optionalIds: opt },
                      },
                    };
                  });
                  onToast(`${sub.name} (${curriculumLevel}): ${mode}`);
                };

                return (
                  <div
                    key={sub.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="font-semibold">
                      {sub.name} <span className="font-mono text-slate-400">({sub.code})</span>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSubjectMode('compulsory')}
                        className={`flex-1 py-1 rounded-lg font-semibold ${
                          isComp
                            ? 'bg-emerald-600 text-white'
                            : 'border border-slate-300 dark:border-slate-700 text-slate-500'
                        }`}
                      >
                        Compulsory
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubjectMode('optional')}
                        className={`flex-1 py-1 rounded-lg font-semibold ${
                          isOpt
                            ? 'bg-amber-600 text-white'
                            : 'border border-slate-300 dark:border-slate-700 text-slate-500'
                        }`}
                      >
                        Optional
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubjectMode('none')}
                        className={`px-2 py-1 rounded-lg font-semibold ${
                          !isComp && !isOpt
                            ? 'bg-slate-600 text-white'
                            : 'border border-slate-300 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        Off
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* A-Level Combinations */}
          <div
            className={`rounded-2xl border p-6 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div>
              <h3 className="font-semibold text-base">Uganda A-Level Subject Combinations (S.5 – S.6)</h3>
              <p className="text-xs text-slate-500">
                Configure 3 Principal subjects + 1 Subsidiary subject combinations assigned when registering A-Level learners
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {(settings.aLevelCombinations || []).map((comb) => (
                <div
                  key={comb.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-sm text-emerald-700 dark:text-emerald-400">{comb.code}</div>
                    <div className="text-slate-600 dark:text-slate-300 mt-0.5">{comb.name}</div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Principals:{' '}
                      {comb.principalSubjectIds
                        .map((id) => subjects.find((s) => s.id === id)?.code || id)
                        .join(', ')}{' '}
                      + Sub: {subjects.find((s) => s.id === comb.subsidiarySubjectId)?.code || comb.subsidiarySubjectId}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSettings((prev) => ({
                        ...prev,
                        aLevelCombinations: prev.aLevelCombinations.filter((x) => x.id !== comb.id),
                      }));
                      onToast(`Removed combination ${comb.code}`);
                    }}
                    className="text-rose-500 hover:text-rose-600 p-1"
                    aria-label={`Remove ${comb.code}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3 text-xs">
              <div className="font-semibold">Add New A-Level Combination</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newCombCode}
                  onChange={(e) => setNewCombCode(e.target.value.toUpperCase())}
                  placeholder="Code (e.g. BAG/ICT)"
                  className={`px-3 py-2 rounded-xl border font-mono ${
                    darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                  }`}
                />
                <input
                  type="text"
                  value={newCombName}
                  onChange={(e) => setNewCombName(e.target.value)}
                  placeholder="Full Title (e.g. Biology, Agriculture, Geography)"
                  className={`px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                  }`}
                />
                <select
                  value={newCombSub}
                  onChange={(e) => setNewCombSub(e.target.value)}
                  aria-label="Subsidiary subject"
                  className={`px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                  }`}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      Subsidiary: {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-slate-500">Pick 3 Principal Subjects:</span>
                {subjects.map((s) => {
                  const selected = newCombPrincipals.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setNewCombPrincipals((prev) =>
                          selected ? prev.filter((x) => x !== s.id) : prev.length < 3 ? [...prev, s.id] : prev
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg border font-medium ${
                        selected
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {s.code}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newCombCode.trim() || newCombPrincipals.length === 0) {
                    onToast('Enter combination code and pick principal subjects');
                    return;
                  }
                  const created: ALevelCombination = {
                    id: `comb-${Date.now()}`,
                    code: newCombCode.trim(),
                    name: newCombName.trim() || newCombCode.trim(),
                    principalSubjectIds: newCombPrincipals,
                    subsidiarySubjectId: newCombSub,
                  };
                  setSettings((prev) => ({
                    ...prev,
                    aLevelCombinations: [...(prev.aLevelCombinations || []), created],
                  }));
                  onAddAudit?.('A-Level combination added', `${created.code}: ${created.name}`, 'Academics');
                  onToast(`Added combination ${created.code}`);
                  setNewCombCode('');
                  setNewCombName('');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold"
              >
                <Plus className="w-4 h-4" />
                Save A-Level Combination
              </button>
            </div>
          </div>

          {/* Remove Finished / Graduated Class */}
          {setClasses && (
            <div
              className={`rounded-2xl border p-6 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <GraduationCap className="w-5 h-5" />
                Remove Finished / Graduated Class (e.g. P.7, S.4, S.6)
              </h3>
              <p className="text-xs text-slate-500">
                When a candidate class finishes its level (PLE / UCE / UACE), remove it from active classes and mark its learners as Graduated alumni.
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <select
                  value={classToRemoveId}
                  onChange={(e) => setClassToRemoveId(e.target.value)}
                  aria-label="Select finished class to remove"
                  className={`flex-1 min-w-[220px] px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="">-- Select finished class --</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.levelGroup} &bull; {students.filter((s) => s.classId === c.id && s.status === 'Active').length} students)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!classToRemoveId}
                  onClick={() => {
                    const target = classes.find((c) => c.id === classToRemoveId);
                    if (!target) return;
                    if (setStudents) {
                      setStudents((prev) =>
                        prev.map((st) => (st.classId === target.id ? { ...st, status: 'Graduated' } : st))
                      );
                    }
                    setClasses((prev) => prev.filter((c) => c.id !== target.id));
                    onAddAudit?.(
                      'Finished class removed',
                      `DOS graduated learners and removed finished class ${target.name} (${target.levelGroup})`,
                      'Academics'
                    );
                    onToast(`Removed finished class ${target.name} & marked learners Graduated`);
                    setClassToRemoveId('');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  Graduate &amp; Remove Class
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'school' && canEditSchool && (
        <div
          className={`rounded-2xl border p-6 space-y-5 text-xs ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                School Identity, Term Dates &amp; Official Policies
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Head Teacher and Deputy Head updates save immediately across report cards, receipts, and calendar headers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onAddAudit?.(
                  'School settings saved',
                  `${settings.currentTerm} (${formatDateDMY(settings.termOpeningDate || '2026-09-14')} – ${formatDateDMY(settings.termClosingDate || '2026-12-18')})`,
                  'Settings'
                );
                onToast('School & term settings saved');
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Log &amp; Confirm Changes
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-sm text-slate-900 dark:text-white">
                School Operating Mode
              </div>
              <div className="text-slate-500 mt-0.5">
                {isAdmin
                  ? 'System Admin can set this school to Primary Only, Secondary Only, or Both Primary & Secondary.'
                  : `Active mode: ${getSchoolModeLabel(settings.schoolMode)} (Only System Admin can change School Mode)`}
              </div>
            </div>
            {isAdmin ? (
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'primary' as SchoolMode, label: 'Primary Only' },
                    { id: 'secondary' as SchoolMode, label: 'Secondary Only' },
                    { id: 'both' as SchoolMode, label: 'Both Primary & Secondary' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSettings((prev) => ({ ...prev, schoolMode: m.id }));
                      onAddAudit?.(
                        'School mode updated',
                        `System Admin set school mode to ${getSchoolModeLabel(m.id)}`,
                        'Settings'
                      );
                      onToast(`School mode changed to ${getSchoolModeLabel(m.id)}`);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                      (settings.schoolMode || 'both') === m.id
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            ) : (
              <span className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200">
                {getSchoolModeLabel(settings.schoolMode)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-500 mb-1 font-medium">School Name</label>
              <input
                type="text"
                value={settings.schoolName}
                onChange={(e) => setSettings({ ...settings, schoolName: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-medium">School Code</label>
              <input
                type="text"
                value={settings.schoolCode}
                onChange={(e) => setSettings({ ...settings, schoolCode: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm font-mono ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-medium">School Motto</label>
              <input
                type="text"
                value={settings.schoolMotto}
                onChange={(e) => setSettings({ ...settings, schoolMotto: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Term Calendar &amp; Academic Year {isAdmin ? '(System Admin Control)' : '(Managed by System Admin Only)'}
              </div>
              {!isAdmin && (
                <span className="text-[11px] text-slate-500">
                  Read-only — switch to System Admin to edit term dates or active term
                </span>
              )}
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-medium">Current Active Term</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings.currentTerm}
                onChange={(e) => isAdmin && setSettings({ ...settings, currentTerm: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm disabled:opacity-65 disabled:cursor-not-allowed ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-medium">Term Opening Day</label>
              <input
                type="date"
                disabled={!isAdmin}
                value={settings.termOpeningDate || '2026-09-14'}
                onChange={(e) => isAdmin && setSettings({ ...settings, termOpeningDate: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm disabled:opacity-65 disabled:cursor-not-allowed ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-medium">Term Closing Day</label>
              <input
                type="date"
                disabled={!isAdmin}
                value={settings.termClosingDate || '2026-12-18'}
                onChange={(e) => isAdmin && setSettings({ ...settings, termClosingDate: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm disabled:opacity-65 disabled:cursor-not-allowed ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-medium">Academic Year</label>
              <input
                type="number"
                disabled={!isAdmin}
                value={settings.academicYear}
                onChange={(e) =>
                  isAdmin && setSettings({ ...settings, academicYear: Number(e.target.value) || 2026 })
                }
                className={`w-full px-3 py-2 rounded-xl border text-sm tabular-nums disabled:opacity-65 disabled:cursor-not-allowed ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-medium">Late Check-In Cutoff Time</label>
              <input
                type="time"
                value={settings.lateCutoffTime || '08:00'}
                onChange={(e) => setSettings({ ...settings, lateCutoffTime: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm tabular-nums ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-medium">Phone</label>
              <input
                type="text"
                value={settings.schoolPhone}
                onChange={(e) => setSettings({ ...settings, schoolPhone: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-medium">School Email</label>
              <input
                type="email"
                value={settings.schoolEmail}
                onChange={(e) => setSettings({ ...settings, schoolEmail: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-500 mb-1 font-medium">Physical Address</label>
              <input
                type="text"
                value={settings.schoolAddress}
                onChange={(e) => setSettings({ ...settings, schoolAddress: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-slate-500 mb-1 font-medium">Official Fee Receipt Footer Note</label>
              <input
                type="text"
                value={settings.receiptFooterNote || ''}
                onChange={(e) => setSettings({ ...settings, receiptFooterNote: e.target.value })}
                placeholder="Thank you for supporting your child's education. Keep this receipt safely."
                className={`w-full px-3 py-2 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            Per-level Grading Systems (Primary PLE, O-Level NCDC, A-Level UACE) are managed manually by the Director of Studies (DOS) under <strong>Exams, Marks &amp; UNEB &rarr; Manual Level Grading</strong>.
          </div>
        </div>
      )}

      {subTab === 'preferences' && (
        <div
          className={`rounded-2xl border p-6 space-y-5 text-xs ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-500" />
            <div>
              <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                App Display, Readability &amp; Live Graph Benchmarks
              </h3>
              <p className="text-xs text-slate-500">
                Customize how EduFlow looks and adjust the pass mark and attendance targets shown on graphs.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-semibold text-sm text-slate-900 dark:text-white">Color Theme</div>
              <p className="text-slate-500">Switch between bright daylight view and comfortable night view.</p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setDarkMode(false);
                    onToast('Switched to Light Mode');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold ${
                    !darkMode
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Light Mode
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDarkMode(true);
                    onToast('Switched to Dark Mode');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold ${
                    darkMode
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Dark Mode
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-semibold text-sm text-slate-900 dark:text-white">Text Readability Size</div>
              <p className="text-slate-500">Make text larger across tables and cards for easy reading.</p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSettings((prev) => ({ ...prev, fontScale: 'normal' }));
                    onToast('Text size set to Standard');
                  }}
                  className={`px-3.5 py-2 rounded-xl font-semibold ${
                    settings.fontScale === 'normal'
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  Standard Text
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSettings((prev) => ({ ...prev, fontScale: 'large' }));
                    onToast('Text size set to Large');
                  }}
                  className={`px-3.5 py-2 rounded-xl font-semibold ${
                    settings.fontScale === 'large'
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  Large Text
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <label htmlFor="pref-pass-mark" className="block font-semibold text-sm text-slate-900 dark:text-white">
                Exam Pass Mark Benchmark (%)
              </label>
              <p className="text-slate-500">Updates the target line on Dashboard &amp; Analytics charts immediately.</p>
              <div className="flex items-center gap-3 pt-1">
                <input
                  id="pref-pass-mark"
                  type="number"
                  min={20}
                  max={90}
                  value={settings.passMark}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      passMark: Math.min(90, Math.max(20, Number(e.target.value) || 50)),
                    }))
                  }
                  className={`w-28 px-3 py-2 rounded-xl border text-sm font-bold tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <span className="text-slate-500 font-medium">Current Pass Mark: {settings.passMark}%</span>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <label htmlFor="pref-att-target" className="block font-semibold text-sm text-slate-900 dark:text-white">
                Daily Attendance Target (%)
              </label>
              <p className="text-slate-500">Updates the attendance goal line shown on Class Attendance graphs.</p>
              <div className="flex items-center gap-3 pt-1">
                <input
                  id="pref-att-target"
                  type="number"
                  min={50}
                  max={100}
                  value={settings.attendanceTarget}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      attendanceTarget: Math.min(100, Math.max(50, Number(e.target.value) || 85)),
                    }))
                  }
                  className={`w-28 px-3 py-2 rounded-xl border text-sm font-bold tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <span className="text-slate-500 font-medium">Goal: {settings.attendanceTarget}%</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-sm text-slate-900 dark:text-white">Require Exam Approval by Class Teacher &amp; DOS</div>
              <div className="text-slate-500">When enabled, teacher-submitted marks require DOS/Class Teacher approval before appearing on reports. When disabled, saved marks publish directly.</div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !settings.requireExamApproval;
                setSettings((prev) => ({ ...prev, requireExamApproval: next }));
                onToast(next ? 'Exam approval requirement enabled' : 'Exam approval requirement disabled (Direct Publish)');
              }}
              className={`px-4 py-2 rounded-xl font-semibold ${
                settings.requireExamApproval
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-300 dark:border-slate-700 text-slate-500'
              }`}
            >
              {settings.requireExamApproval ? 'Approval Required' : 'Direct Publish'}
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-sm text-slate-900 dark:text-white">Top Bar Task &amp; Notice Alerts</div>
              <div className="text-slate-500">Show pending approvals and school notices count on the bell icon.</div>
            </div>
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({ ...prev, enableNotifications: !prev.enableNotifications }))
              }
              className={`px-4 py-2 rounded-xl font-semibold ${
                settings.enableNotifications
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-300 dark:border-slate-700 text-slate-500'
              }`}
            >
              {settings.enableNotifications ? 'Alerts On' : 'Alerts Off'}
            </button>
          </div>
        </div>
      )}

      {subTab === 'roles' && canEditSchool && (
        <div
          className={`rounded-2xl border p-5 space-y-4 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-500" />
            <h3 className="font-semibold text-base">Staff Role Permissions</h3>
          </div>
          <div className="space-y-3">
            {staff.map((st) => (
              <div
                key={st.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-sm">{st.fullName}</div>
                  <div className="text-slate-500">
                    {st.role} &bull; {st.department}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['dos', 'head_teacher', 'deputy_head', 'bursar', 'teacher', 'hr_officer', 'librarian', 'admin'] as UserRole[]).map(
                    (rk) => {
                      const active = st.assignedRoles.includes(rk);
                      return (
                        <button
                          key={rk}
                          type="button"
                          onClick={() => toggleStaffRole(st.id, rk)}
                          className={`px-2.5 py-1 rounded-lg font-medium ${
                            active
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-300 dark:border-slate-700 text-slate-500'
                          }`}
                        >
                          {ROLE_CONFIGS[rk].label}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clean, Easy-to-Read Activity Audit Log */}
      {subTab === 'audit' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
              <div className="text-slate-500">Total Actions Logged</div>
              <div className="text-lg font-bold tabular-nums mt-1">{enrichedAudit.length}</div>
            </div>
            <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
              <div className="text-slate-500">Finance Actions</div>
              <div className="text-lg font-bold tabular-nums text-emerald-600 mt-1">
                {enrichedAudit.filter((a) => a.resolvedCategory === 'Finance').length}
              </div>
            </div>
            <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
              <div className="text-slate-500">Student &amp; Exam Actions</div>
              <div className="text-lg font-bold tabular-nums text-sky-600 mt-1">
                {
                  enrichedAudit.filter(
                    (a) => a.resolvedCategory === 'Students' || a.resolvedCategory === 'Academics'
                  ).length
                }
              </div>
            </div>
            <div className={`rounded-2xl border p-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
              <div className="text-slate-500">Staff &amp; Settings</div>
              <div className="text-lg font-bold tabular-nums mt-1">
                {
                  enrichedAudit.filter(
                    (a) => a.resolvedCategory === 'Staff' || a.resolvedCategory === 'Settings'
                  ).length
                }
              </div>
            </div>
          </div>

          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-base">School Activity Audit Log</h3>
                <p className="text-xs text-slate-500">
                  Clear plain-English record of every important change made in EduFlow
                </p>
              </div>
              <button
                type="button"
                onClick={exportAuditCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium"
              >
                <Download className="w-3.5 h-3.5" />
                Export Audit CSV
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Search action, student, receipt, or staff..."
                  className={`w-full pl-8 pr-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <select
                value={auditCategory}
                onChange={(e) =>
                  setAuditCategory(e.target.value as 'All' | NonNullable<AuditEntry['category']>)
                }
                aria-label="Filter audit by category"
                className={`px-3 py-2 rounded-xl border ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                <option value="All">All Categories</option>
                <option value="Finance">Finance</option>
                <option value="Students">Students</option>
                <option value="Academics">Academics</option>
                <option value="Staff">Staff</option>
                <option value="Settings">Settings</option>
              </select>
              <select
                value={auditActor}
                onChange={(e) => setAuditActor(e.target.value)}
                aria-label="Filter audit by person"
                className={`px-3 py-2 rounded-xl border ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                <option value="all">Done By: Anyone</option>
                {uniqueActors.map((actor) => (
                  <option key={actor} value={actor}>
                    {actor}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Area</th>
                    <th className="py-2 pr-3">What Happened</th>
                    <th className="py-2 pr-3">Plain-English Details</th>
                    <th className="py-2">Done By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                  {filteredAudit.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">{formatDateDMY(a.date)}</td>
                      <td className="py-2.5 pr-3 font-semibold text-emerald-600 dark:text-emerald-400">
                        {a.resolvedCategory}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white">{a.action}</td>
                      <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{a.details}</td>
                      <td className="py-2.5 text-slate-500 whitespace-nowrap">{a.actor}</td>
                    </tr>
                  ))}
                  {filteredAudit.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500">
                        No activity entries match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'backup' && canEditSchool && (
        <div
          className={`rounded-2xl border p-6 space-y-4 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <h3 className="font-semibold text-base">Local Browser Backup &amp; Restore</h3>
          <p className="text-xs text-slate-500">
            All EduFlow data is saved locally in your browser. Export a JSON file at any time or restore from a backup.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={downloadingZip}
              onClick={async () => {
                try {
                  setDownloadingZip(true);
                  const count = await downloadEduflowSourceZip();
                  onToast(`Downloaded eduflow-source.zip (${count} files)`);
                } catch {
                  onToast('Could not build source ZIP archive');
                } finally {
                  setDownloadingZip(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {downloadingZip ? 'Preparing ZIP...' : 'Download App Source (.zip)'}
            </button>
            <button
              type="button"
              onClick={onExportAllData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              <Download className="w-4 h-4" />
              Export Full JSON Backup
            </button>
            <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer">
              <Upload className="w-4 h-4" />
              Import Backup JSON
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => onImportAllData(String(reader.result || ''));
                  reader.readAsText(file);
                }}
              />
            </label>
            {userRole === 'admin' || userRole === 'head_teacher' ? (
              !confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset Demo Data
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onResetData}
                    className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-bold"
                  >
                    Confirm Reset All Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              )
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
