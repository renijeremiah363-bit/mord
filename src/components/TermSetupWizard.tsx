import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Wand2 } from 'lucide-react';
import { AppSettings, Expense, SchoolBudget, SchoolClass, Staff, TermPlanDraft } from '../types';
import { calculateTermPlanTotals, formatDateDMY, formatUGX } from '../utils/eduflowLogic';

interface TermSetupWizardProps {
  classes: SchoolClass[];
  staff: Staff[];
  budgets: SchoolBudget[];
  settings: AppSettings;
  onActivateTermPlan: (payload: {
    termLabel: string;
    academicYear: number;
    startDate: string;
    endDate: string;
    newBudgets: SchoolBudget[];
    feePlan: TermPlanDraft['feePlan'];
    createTermEvents: boolean;
  }) => void;
  darkMode: boolean;
}

const STEPS = [
  '1. Term & Dates',
  '2. Classes & Numbers',
  '3. Fee Structure',
  '4. School Budgets',
  '5. Staff Salaries',
  '6. Money Preview',
  '7. Review & Activate',
];

export const TermSetupWizard: React.FC<TermSetupWizardProps> = ({
  classes,
  staff,
  budgets,
  settings,
  onActivateTermPlan,
  darkMode,
}) => {
  const [step, setStep] = useState(0);
  const [activatedMessage, setActivatedMessage] = useState<string | null>(null);
  const [createTermEvents, setCreateTermEvents] = useState(true);

  const [draft, setDraft] = useState<TermPlanDraft>(() => ({
    id: 'draft-term',
    termLabel: 'Term 1, 2027',
    academicYear: 2027,
    startDate: '2027-02-02',
    endDate: '2027-05-07',
    classTargets: classes.map((c) => ({
      classId: c.id,
      name: c.name,
      isSecondary: c.levelGroup !== 'Primary',
      dayStudents: 45,
      boardingStudents: 25,
    })),
    feePlan: {
      priDay: 850000,
      priBoarding: 1320000,
      secDay: 1170000,
      secBoarding: 1750000,
    },
    plannedBudgets: (
      [
        'Food & Catering',
        'Utilities',
        'Supplies',
        'Maintenance',
        'Transport & Fuel',
        'Co-curricular',
      ] as Expense['category'][]
    ).map((cat) => ({
      category: cat,
      amount: budgets.find((b) => b.category === cat)?.plannedAmount || 2500000,
    })),
    plannedSalaries: staff.map((st) => ({
      staffId: st.id,
      name: st.fullName,
      department: st.department,
      monthlySalary: st.basicSalary,
    })),
  }));

  const totals = useMemo(() => calculateTermPlanTotals(draft), [draft]);

  const handleActivate = () => {
    const updatedBudgets: SchoolBudget[] = draft.plannedBudgets.map((pb, idx) => ({
      id: `bdg-wiz-${idx + 1}`,
      category: pb.category,
      term: draft.termLabel,
      plannedAmount: pb.amount,
    }));
    onActivateTermPlan({
      termLabel: draft.termLabel,
      academicYear: draft.academicYear,
      startDate: draft.startDate,
      endDate: draft.endDate,
      newBudgets: updatedBudgets,
      feePlan: draft.feePlan,
      createTermEvents,
    });
    setActivatedMessage(
      `${draft.termLabel} (${formatDateDMY(draft.startDate)} – ${formatDateDMY(draft.endDate)}) is now active across EduFlow! Budgets, fee structures, and term dates updated.`
    );
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-emerald-500" />
            7-Step Term Setup Wizard
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Plan next term dates, class sizes, fees, budgets, and salaries before activating
          </p>
        </div>
        <span className="px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
          Current Active Term: {settings.currentTerm}
        </span>
      </div>

      {/* Stepper Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`px-2.5 py-2 rounded-xl border text-xs font-semibold text-left transition-colors ${
              step === idx
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : idx < step
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : darkMode
                ? 'bg-slate-900 border-slate-800 text-slate-400'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activatedMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center gap-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{activatedMessage}</span>
        </div>
      )}

      {/* Step Body */}
      <div
        className={`rounded-2xl border p-6 space-y-5 ${
          darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        {step === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Term Name</label>
              <input
                type="text"
                value={draft.termLabel}
                onChange={(e) => setDraft({ ...draft, termLabel: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Academic Year</label>
              <input
                type="number"
                value={draft.academicYear}
                onChange={(e) => setDraft({ ...draft, academicYear: Number(e.target.value) })}
                className={`w-full px-3 py-2 rounded-xl border text-sm tabular-nums ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Opening Date</label>
              <input
                type="date"
                value={draft.startDate}
                onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Closing Date</label>
              <input
                type="date"
                value={draft.endDate}
                onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              Set expected Day and Boarding learner numbers per class for income projection:
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <th className="py-2 pr-3">Class</th>
                    <th className="py-2 pr-3">Level</th>
                    <th className="py-2 pr-3">Day Students</th>
                    <th className="py-2">Boarding Students</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {draft.classTargets.map((ct, idx) => (
                    <tr key={ct.classId}>
                      <td className="py-2.5 pr-3 font-semibold">{ct.name}</td>
                      <td className="py-2.5 pr-3 text-xs text-slate-500">
                        {ct.isSecondary ? 'Secondary' : 'Primary'}
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          min={0}
                          value={ct.dayStudents}
                          onChange={(e) => {
                            const next = [...draft.classTargets];
                            next[idx] = { ...ct, dayStudents: Number(e.target.value) };
                            setDraft({ ...draft, classTargets: next });
                          }}
                          className={`w-24 px-2.5 py-1 rounded-lg border text-sm tabular-nums ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        />
                      </td>
                      <td className="py-2.5">
                        <input
                          type="number"
                          min={0}
                          value={ct.boardingStudents}
                          onChange={(e) => {
                            const next = [...draft.classTargets];
                            next[idx] = { ...ct, boardingStudents: Number(e.target.value) };
                            setDraft({ ...draft, classTargets: next });
                          }}
                          className={`w-24 px-2.5 py-1 rounded-lg border text-sm tabular-nums ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(
              [
                { key: 'priDay', label: 'Primary Day Fee (UGX)' },
                { key: 'priBoarding', label: 'Primary Boarding Fee (UGX)' },
                { key: 'secDay', label: 'Secondary Day Fee (UGX)' },
                { key: 'secBoarding', label: 'Secondary Boarding Fee (UGX)' },
              ] as const
            ).map((f) => (
              <div key={f.key}>
                <label className="block text-xs font-medium text-slate-500 mb-1">{f.label}</label>
                <input
                  type="number"
                  step={10000}
                  value={draft.feePlan[f.key]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      feePlan: { ...draft.feePlan, [f.key]: Number(e.target.value) },
                    })
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-sm tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {draft.plannedBudgets.map((b, idx) => (
              <div key={b.category}>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  {b.category} Budget (UGX)
                </label>
                <input
                  type="number"
                  step={50000}
                  value={b.amount}
                  onChange={(e) => {
                    const next = [...draft.plannedBudgets];
                    next[idx] = { ...b, amount: Number(e.target.value) };
                    setDraft({ ...draft, plannedBudgets: next });
                  }}
                  className={`w-full px-3 py-2 rounded-xl border text-sm tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
            ))}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              Isolated Staff Salaries Check (3 months per term). Adjust monthly basic salary estimates if needed:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {draft.plannedSalaries.map((ps, idx) => (
                <div
                  key={ps.staffId}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{ps.name}</div>
                    <div className="text-xs text-slate-500">{ps.department}</div>
                  </div>
                  <input
                    type="number"
                    step={50000}
                    value={ps.monthlySalary}
                    onChange={(e) => {
                      const next = [...draft.plannedSalaries];
                      next[idx] = { ...ps, monthlySalary: Number(e.target.value) };
                      setDraft({ ...draft, plannedSalaries: next });
                    }}
                    className={`w-32 px-2.5 py-1.5 rounded-lg border text-xs tabular-nums ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                  Expected Term Fee Income
                </div>
                <div className="text-lg font-bold tabular-nums mt-1">{formatUGX(totals.expectedIncome)}</div>
                <div className="text-[11px] text-slate-500 mt-1">{totals.totalStudents} planned students</div>
              </div>
              <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/30">
                <div className="text-xs text-sky-700 dark:text-sky-300 font-medium">Planned Budgets</div>
                <div className="text-lg font-bold tabular-nums mt-1">{formatUGX(totals.totalBudgets)}</div>
                <div className="text-[11px] text-slate-500 mt-1">6 operating categories</div>
              </div>
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <div className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                  Term Salaries (3 Months)
                </div>
                <div className="text-lg font-bold tabular-nums mt-1">{formatUGX(totals.termSalaries)}</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {formatUGX(totals.monthlySalaries)} / month
                </div>
              </div>
              <div
                className={`p-4 rounded-xl border ${
                  totals.balance >= 0
                    ? 'bg-emerald-500/15 border-emerald-500/40'
                    : 'bg-amber-500/15 border-amber-500/40'
                }`}
              >
                <div className="text-xs font-medium">
                  Remaining Term Budget Balance
                </div>
                <div className="text-lg font-bold tabular-nums mt-1">{formatUGX(totals.balance)}</div>
              </div>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h3 className="font-bold text-base">Ready to Activate {draft.termLabel}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500">Term Dates:</span>{' '}
                <strong className="tabular-nums">
                  {formatDateDMY(draft.startDate)} – {formatDateDMY(draft.endDate)}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500">Planned Students:</span>{' '}
                <strong className="tabular-nums">{totals.totalStudents}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500">Expected Fee Income:</span>{' '}
                <strong className="tabular-nums">{formatUGX(totals.expectedIncome)}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500">Remaining Budget Balance:</span>{' '}
                <strong className="tabular-nums text-emerald-600">{formatUGX(totals.balance)}</strong>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={createTermEvents}
                onChange={(e) => setCreateTermEvents(e.target.checked)}
              />
              Automatically publish Opening Day ({formatDateDMY(draft.startDate)}) &amp; Closing Day ({formatDateDMY(draft.endDate)}) on School Events Calendar
            </label>
            <button
              type="button"
              onClick={handleActivate}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm"
            >
              Confirm &amp; Activate {draft.termLabel}
            </button>
          </div>
        )}

        {/* Footer Controls */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous Step
          </button>
          {step < STEPS.length - 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              Next Step
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
