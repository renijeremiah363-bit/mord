import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Flag,
  Hash,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  AppSettings,
  AuditEntry,
  SchoolClass,
  SchoolLevelGroup,
  Student,
  UserRole,
} from '../types';
import {
  UnebExamLevel,
  exportUnebRegistrationCsv,
  formatDateDMY,
  generateBatchUnebIndexNumbers,
  getActiveLevelGroupsForMode,
  getUnebCandidateClasses,
  validateUnebCandidateRecord,
} from '../utils/eduflowLogic';

interface UnebRegistrationPanelProps {
  userRole: UserRole;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  classes: SchoolClass[];
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  onAddAudit: (action: string, details: string, category?: AuditEntry['category']) => void;
  onToast: (msg: string) => void;
  darkMode: boolean;
}

const LEVEL_TAB_LABELS: Record<UnebExamLevel, string> = {
  PLE: 'P.7 (PLE)',
  UCE: 'UCE (S.4)',
  UACE: 'UACE (A-Level)',
};

function getAvailableUnebLevels(mode: AppSettings['schoolMode']): UnebExamLevel[] {
  const activeGroups: SchoolLevelGroup[] = getActiveLevelGroupsForMode(mode);
  const levels: UnebExamLevel[] = [];
  if (activeGroups.includes('Primary')) levels.push('PLE');
  if (activeGroups.includes('O-Level')) levels.push('UCE');
  if (activeGroups.includes('A-Level')) levels.push('UACE');
  return levels.length > 0 ? levels : ['PLE', 'UCE', 'UACE'];
}

export const UnebRegistrationPanel: React.FC<UnebRegistrationPanelProps> = ({
  userRole,
  students,
  setStudents,
  classes,
  settings,
  setSettings,
  onAddAudit,
  onToast,
  darkMode,
}) => {
  const availableLevels = useMemo(
    () => getAvailableUnebLevels(settings.schoolMode),
    [settings.schoolMode]
  );

  const [examLevel, setExamLevel] = useState<UnebExamLevel>(availableLevels[0] || 'PLE');
  const [includeAllInLevel, setIncludeAllInLevel] = useState(false);
  const [sortBy, setSortBy] = useState<'alphabetical' | 'admissionNo'>('alphabetical');
  const [startSeqByLevel, setStartSeqByLevel] = useState<Record<UnebExamLevel, string>>({
    PLE: '1',
    UCE: '1',
    UACE: '501',
  });
  const [preserveExisting, setPreserveExisting] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Verified' | 'Pending' | 'Flagged' | 'Incomplete'>('All');
  const [showPrintModal, setShowPrintModal] = useState(false);

  const activeExamLevel = availableLevels.includes(examLevel) ? examLevel : availableLevels[0];

  const defaultCenterCode =
    settings.unebCenterCodes?.[activeExamLevel] ||
    (activeExamLevel === 'PLE' ? '000451' : 'U0451');

  const [centerDrafts, setCenterDrafts] = useState<Record<UnebExamLevel, string>>({
    PLE: settings.unebCenterCodes?.PLE || '000451',
    UCE: settings.unebCenterCodes?.UCE || 'U0451',
    UACE: settings.unebCenterCodes?.UACE || 'U0451',
  });

  const activeCenterNo = (centerDrafts[activeExamLevel] ?? defaultCenterCode).trim().toUpperCase() || defaultCenterCode;

  const updateCenterCode = (value: string) => {
    const clean = value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    setCenterDrafts((prev) => ({ ...prev, [activeExamLevel]: clean }));
    setSettings((prev) => ({
      ...prev,
      unebCenterCodes: {
        PLE: prev.unebCenterCodes?.PLE || '000451',
        UCE: prev.unebCenterCodes?.UCE || 'U0451',
        UACE: prev.unebCenterCodes?.UACE || 'U0451',
        [activeExamLevel]: clean,
      },
    }));
  };

  const targetClasses = useMemo(
    () => getUnebCandidateClasses(classes, activeExamLevel, includeAllInLevel),
    [classes, activeExamLevel, includeAllInLevel]
  );

  const candidates = useMemo(() => {
    const classIds = new Set(targetClasses.map((c) => c.id));
    return students
      .filter((s) => s.status === 'Active' && classIds.has(s.classId))
      .sort((a, b) =>
        sortBy === 'admissionNo'
          ? a.admissionNo.localeCompare(b.admissionNo)
          : a.fullName.localeCompare(b.fullName)
      );
  }, [students, targetClasses, sortBy]);

  const enrichedCandidates = useMemo(() => {
    return candidates.map((stu) => {
      const validation = validateUnebCandidateRecord(stu, activeExamLevel);
      const cls = classes.find((c) => c.id === stu.classId);
      const status = stu.unebVerificationStatus || 'Pending';
      return { stu, cls, validation, status };
    });
  }, [candidates, classes, activeExamLevel]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedCandidates.filter(({ stu, validation, status }) => {
      if (statusFilter === 'Verified' && status !== 'Verified') return false;
      if (statusFilter === 'Pending' && status !== 'Pending') return false;
      if (statusFilter === 'Flagged' && status !== 'Flagged') return false;
      if (statusFilter === 'Incomplete' && validation.ready) return false;
      if (!q) return true;
      return (
        stu.fullName.toLowerCase().includes(q) ||
        stu.admissionNo.toLowerCase().includes(q) ||
        (stu.linNumber || '').toLowerCase().includes(q) ||
        (stu.unebIndexNumber || '').toLowerCase().includes(q)
      );
    });
  }, [enrichedCandidates, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const total = enrichedCandidates.length;
    const withIndex = enrichedCandidates.filter(({ stu }) => Boolean(stu.unebIndexNumber?.trim())).length;
    const verified = enrichedCandidates.filter(({ status }) => status === 'Verified').length;
    const needsAttention = enrichedCandidates.filter(
      ({ validation, status }) => !validation.ready || status === 'Flagged'
    ).length;
    return { total, withIndex, verified, needsAttention };
  }, [enrichedCandidates]);

  const actorLabel =
    userRole === 'dos'
      ? 'DOS'
      : userRole === 'head_teacher'
      ? 'Head Teacher'
      : userRole === 'deputy_head'
      ? 'Deputy Head'
      : 'System Admin';

  const handleGenerateBatch = () => {
    if (candidates.length === 0) {
      onToast(`No active candidates found for ${LEVEL_TAB_LABELS[activeExamLevel]}`);
      return;
    }
    const generated = generateBatchUnebIndexNumbers({
      candidates,
      centerNo: activeCenterNo,
      examLevel: activeExamLevel,
      startSeq: Math.max(1, Number(startSeqByLevel[activeExamLevel]) || 1),
      sortBy,
      preserveExisting,
    });
    const byId = new Map(generated.map((g) => [g.studentId, g]));
    setStudents((prev) =>
      prev.map((stu) => {
        const hit = byId.get(stu.id);
        if (!hit) return stu;
        return {
          ...stu,
          unebIndexNumber: hit.indexNumber,
          unebCenterNumber: hit.centerNumber,
          unebExamLevel: hit.examLevel,
          unebVerificationStatus: stu.unebVerificationStatus || 'Pending',
        };
      })
    );
    onAddAudit(
      `Generated ${activeExamLevel} UNEB index numbers`,
      `Assigned ${generated.length} index number(s) under centre ${activeCenterNo}`,
      'Academics'
    );
    onToast(`Generated ${generated.length} ${activeExamLevel} UNEB index number(s) (${activeCenterNo})`);
  };

  const handleVerifyAllReady = () => {
    const readyIds = new Set(
      enrichedCandidates
        .filter(({ validation }) => validation.ready)
        .map(({ stu }) => stu.id)
    );
    if (readyIds.size === 0) {
      onToast('No candidates have complete Index No., LIN, and DOB ready for verification yet.');
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    setStudents((prev) =>
      prev.map((stu) =>
        readyIds.has(stu.id)
          ? {
              ...stu,
              unebCenterNumber: stu.unebCenterNumber || activeCenterNo,
              unebExamLevel: activeExamLevel,
              unebVerificationStatus: 'Verified',
              unebVerifiedBy: actorLabel,
              unebVerifiedDate: today,
            }
          : stu
      )
    );
    onAddAudit(
      `Batch verified ${activeExamLevel} UNEB candidates`,
      `${actorLabel} verified ${readyIds.size} ${activeExamLevel} candidate(s)`,
      'Academics'
    );
    onToast(`Verified ${readyIds.size} complete ${activeExamLevel} candidate(s)`);
  };

  const updateStudentField = (studentId: string, patch: Partial<Student>) => {
    setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, ...patch } : s)));
  };

  const handleVerifySingle = (stu: Student, validation: ReturnType<typeof validateUnebCandidateRecord>) => {
    if (!validation.ready) {
      onToast(`Cannot verify ${stu.fullName}: missing ${validation.missingFields.join(', ')}`);
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    updateStudentField(stu.id, {
      unebCenterNumber: stu.unebCenterNumber || activeCenterNo,
      unebExamLevel: activeExamLevel,
      unebVerificationStatus: 'Verified',
      unebVerifiedBy: actorLabel,
      unebVerifiedDate: today,
    });
    onAddAudit(
      `Verified UNEB candidate ${stu.fullName}`,
      `${activeExamLevel} · Index ${stu.unebIndexNumber} · LIN ${stu.linNumber}`,
      'Academics'
    );
    onToast(`${stu.fullName} verified for ${activeExamLevel}`);
  };

  const handleFlagSingle = (stu: Student) => {
    updateStudentField(stu.id, {
      unebExamLevel: activeExamLevel,
      unebVerificationStatus: 'Flagged',
      unebVerifiedBy: actorLabel,
      unebVerifiedDate: new Date().toISOString().split('T')[0],
    });
    onAddAudit(
      `Flagged UNEB candidate ${stu.fullName}`,
      `Marked for registration correction under ${activeExamLevel}`,
      'Academics'
    );
    onToast(`${stu.fullName} flagged for correction`);
  };

  const handleResetSingle = (stu: Student) => {
    updateStudentField(stu.id, {
      unebVerificationStatus: 'Pending',
      unebVerifiedBy: undefined,
      unebVerifiedDate: undefined,
    });
    onToast(`${stu.fullName} reset to Pending`);
  };

  const handleExportCsv = () => {
    const csv = exportUnebRegistrationCsv({
      candidates,
      classes,
      examLevel: activeExamLevel,
      centerNo: activeCenterNo,
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `UNEB_${activeExamLevel}_Registration_${activeCenterNo}.csv`;
    a.click();
    onToast(`Downloaded ${activeExamLevel} registration CSV`);
  };

  const surfaceCls = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';

  const inputCls = darkMode
    ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400';

  return (
    <div className="space-y-5">
      {/* Header & Level Segmented Switcher */}
      <div className={`rounded-2xl border p-5 space-y-5 ${surfaceCls}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-semibold text-base sm:text-lg flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              UNEB Candidate Registration &amp; Index Verification
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <span>{settings.schoolName}</span>
              <span aria-hidden="true"> · </span>
              <span>Centre {activeCenterNo}</span>
              <span aria-hidden="true"> · </span>
              <span>{targetClasses.map((c) => c.name).join(', ') || 'No matching class'}</span>
            </p>
          </div>

          <div
            role="tablist"
            aria-label="UNEB Examination Level"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800"
          >
            {availableLevels.map((lvl) => (
              <button
                key={lvl}
                type="button"
                role="tab"
                aria-selected={activeExamLevel === lvl}
                onClick={() => setExamLevel(lvl)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeExamLevel === lvl
                    ? 'bg-white dark:bg-slate-950 text-emerald-700 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {LEVEL_TAB_LABELS[lvl]}
              </button>
            ))}
          </div>
        </div>

        {/* 4-Column Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div className="pt-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">Eligible Candidates</div>
            <div className="text-xl font-bold tabular-nums mt-0.5">{stats.total}</div>
          </div>
          <div className="pt-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">Index Numbers Assigned</div>
            <div className="text-xl font-bold tabular-nums mt-0.5 text-emerald-600 dark:text-emerald-400">
              {stats.withIndex} / {stats.total}
            </div>
          </div>
          <div className="pt-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">Verified Ready</div>
            <div className="text-xl font-bold tabular-nums mt-0.5">{stats.verified}</div>
          </div>
          <div className="pt-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">Needs Attention</div>
            <div
              className={`text-xl font-bold tabular-nums mt-0.5 ${
                stats.needsAttention > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {stats.needsAttention}
            </div>
          </div>
        </div>

        {/* Index Generator Controls */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-2">
            <label
              htmlFor="uneb-centre-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
            >
              UNEB Centre No.
            </label>
            <input
              id="uneb-centre-input"
              type="text"
              value={centerDrafts[activeExamLevel] ?? defaultCenterCode}
              onChange={(e) => updateCenterCode(e.target.value)}
              placeholder={activeExamLevel === 'PLE' ? '000451' : 'U0451'}
              className={`w-full px-3 py-2 rounded-xl border text-xs font-mono uppercase tabular-nums ${inputCls}`}
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="uneb-start-seq"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
            >
              Start Sequence
            </label>
            <input
              id="uneb-start-seq"
              type="number"
              min={1}
              max={9999}
              value={startSeqByLevel[activeExamLevel]}
              onChange={(e) =>
                setStartSeqByLevel((prev) => ({ ...prev, [activeExamLevel]: e.target.value }))
              }
              className={`w-full px-3 py-2 rounded-xl border text-xs font-mono tabular-nums ${inputCls}`}
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="uneb-sort-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
            >
              Index Order
            </label>
            <select
              id="uneb-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'alphabetical' | 'admissionNo')}
              className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
            >
              <option value="alphabetical">Alphabetical</option>
              <option value="admissionNo">Admission No.</option>
            </select>
          </div>

          <div className="lg:col-span-6 flex flex-wrap items-center justify-start lg:justify-end gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 mr-1 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={preserveExisting}
                onChange={(e) => setPreserveExisting(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              Keep existing
            </label>
            <button
              type="button"
              onClick={handleGenerateBatch}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              <Hash className="w-3.5 h-3.5" />
              Generate Index Numbers
            </button>
            <button
              type="button"
              onClick={handleVerifyAllReady}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-600/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Verify All Complete
            </button>
          </div>
        </div>
      </div>

      {/* Candidate Verification List */}
      <div className={`rounded-2xl border p-5 space-y-4 ${surfaceCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search UNEB candidates"
                placeholder="Search name, LIN, admission or index no..."
                className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as 'All' | 'Verified' | 'Pending' | 'Flagged' | 'Incomplete'
                )
              }
              aria-label="Filter UNEB verification status"
              className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
            >
              <option value="All">All Statuses ({enrichedCandidates.length})</option>
              <option value="Verified">Verified ({stats.verified})</option>
              <option value="Pending">Pending Review</option>
              <option value="Flagged">Flagged</option>
              <option value="Incomplete">Missing LIN / Index ({stats.needsAttention})</option>
            </select>

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={includeAllInLevel}
                onChange={(e) => setIncludeAllInLevel(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              Show all classes in level
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export UNEB Reg CSV
            </button>
            <button
              type="button"
              onClick={() => setShowPrintModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Register
            </button>
          </div>
        </div>

        {filteredCandidates.length === 0 ? (
          <div className="py-10 text-center space-y-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No candidates match the current {LEVEL_TAB_LABELS[activeExamLevel]} filter.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Clear your search filter or enable &ldquo;Show all classes in level&rdquo; to inspect other classes.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-2 font-semibold">#</th>
                  <th className="py-2.5 pr-3 font-semibold">UNEB Index No.</th>
                  <th className="py-2.5 pr-3 font-semibold">LIN Number</th>
                  <th className="py-2.5 pr-3 font-semibold">Candidate</th>
                  <th className="py-2.5 pr-3 font-semibold">Class &amp; Track</th>
                  <th className="py-2.5 pr-3 font-semibold">Readiness Check</th>
                  <th className="py-2.5 pr-3 font-semibold">Status</th>
                  <th className="py-2.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {filteredCandidates.map(({ stu, cls, validation, status }, idx) => (
                  <tr
                    key={stu.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 pr-2 text-slate-400 font-mono">{idx + 1}</td>
                    <td className="py-2.5 pr-3 min-w-[140px]">
                      <input
                        type="text"
                        value={stu.unebIndexNumber || ''}
                        onChange={(e) =>
                          updateStudentField(stu.id, {
                            unebIndexNumber: e.target.value.toUpperCase(),
                            unebCenterNumber: stu.unebCenterNumber || activeCenterNo,
                            unebExamLevel: activeExamLevel,
                          })
                        }
                        aria-label={`UNEB Index Number for ${stu.fullName}`}
                        placeholder={`${activeCenterNo}/00${idx + 1}`}
                        className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs ${inputCls}`}
                      />
                    </td>
                    <td className="py-2.5 pr-3 min-w-[155px]">
                      <input
                        type="text"
                        value={stu.linNumber || ''}
                        onChange={(e) =>
                          updateStudentField(stu.id, { linNumber: e.target.value.toUpperCase() })
                        }
                        aria-label={`LIN Number for ${stu.fullName}`}
                        placeholder="Enter LIN..."
                        className={`w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs ${inputCls}`}
                      />
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {stu.fullName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{stu.admissionNo}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{stu.gender}</span>
                        <span aria-hidden="true"> · </span>
                        <span>DOB {stu.dateOfBirth ? formatDateDMY(stu.dateOfBirth) : 'Missing'}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium">
                        {cls?.name || stu.classId} ({stu.stream})
                      </div>
                      {activeExamLevel === 'UACE' ? (
                        <select
                          value={stu.combination || ''}
                          onChange={(e) =>
                            updateStudentField(stu.id, { combination: e.target.value })
                          }
                          aria-label={`A-Level Combination for ${stu.fullName}`}
                          className={`mt-1 px-2 py-1 rounded-lg border text-[11px] font-medium ${inputCls}`}
                        >
                          <option value="">Select Combination...</option>
                          {settings.aLevelCombinations.map((c) => (
                            <option key={c.id} value={c.code}>
                              {c.code}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {stu.boardingStatus}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {validation.ready ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          Complete
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          Needs: {validation.missingFields.join(', ')}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {status === 'Verified' ? (
                        <div>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            Verified
                          </span>
                          {stu.unebVerifiedDate && (
                            <div className="text-[11px] text-slate-400">
                              {stu.unebVerifiedBy} · {formatDateDMY(stu.unebVerifiedDate)}
                            </div>
                          )}
                        </div>
                      ) : status === 'Flagged' ? (
                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                          Flagged
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-500 dark:text-slate-400">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {status !== 'Verified' && (
                          <button
                            type="button"
                            onClick={() => handleVerifySingle(stu, validation)}
                            aria-label={`Verify ${stu.fullName}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                          >
                            <Check className="w-3 h-3" />
                            Verify
                          </button>
                        )}
                        {status !== 'Flagged' && (
                          <button
                            type="button"
                            onClick={() => handleFlagSingle(stu)}
                            aria-label={`Flag ${stu.fullName}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                          >
                            <Flag className="w-3 h-3" />
                            Flag
                          </button>
                        )}
                        {status !== 'Pending' && (
                          <button
                            type="button"
                            onClick={() => handleResetSingle(stu)}
                            aria-label={`Reset ${stu.fullName} to Pending`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Reset
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Printable Register Modal */}
      {showPrintModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="UNEB Candidate Verification Register"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-6 space-y-4 shadow-xl my-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 print:border-slate-400">
              <div>
                <h4 className="font-bold text-base">
                  {settings.schoolName} — {LEVEL_TAB_LABELS[activeExamLevel]} UNEB Candidate Register
                </h4>
                <p className="text-xs text-slate-500">
                  Centre Number: {activeCenterNo} · {settings.currentTerm} · Total Candidates:{' '}
                  {candidates.length}
                </p>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Register
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintModal(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-300 text-slate-600">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-3">Index Number</th>
                    <th className="py-2 pr-3">LIN Number</th>
                    <th className="py-2 pr-3">Candidate Name</th>
                    <th className="py-2 pr-3">Gender</th>
                    <th className="py-2 pr-3">DOB</th>
                    <th className="py-2 pr-3">Class</th>
                    {activeExamLevel === 'UACE' && <th className="py-2 pr-3">Combination</th>}
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 tabular-nums">
                  {enrichedCandidates.map(({ stu, cls, status }, i) => (
                    <tr key={stu.id}>
                      <td className="py-2 pr-2 font-mono">{i + 1}</td>
                      <td className="py-2 pr-3 font-mono font-semibold">
                        {stu.unebIndexNumber || 'Unassigned'}
                      </td>
                      <td className="py-2 pr-3 font-mono">{stu.linNumber || 'Missing'}</td>
                      <td className="py-2 pr-3 font-medium">{stu.fullName}</td>
                      <td className="py-2 pr-3">{stu.gender}</td>
                      <td className="py-2 pr-3">{stu.dateOfBirth ? formatDateDMY(stu.dateOfBirth) : '—'}</td>
                      <td className="py-2 pr-3">{cls?.name}</td>
                      {activeExamLevel === 'UACE' && (
                        <td className="py-2 pr-3">{stu.combination || '—'}</td>
                      )}
                      <td className="py-2 font-semibold">{status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
