import React, { useState } from 'react';
import { CheckCircle2, Plus, Star, Trash2, X } from 'lucide-react';
import { ExamSet, ExamTestComponent, SchoolClass, SchoolLevelGroup } from '../types';
import { resolveExamTests } from '../utils/eduflowLogic';

interface DosExamManagerProps {
  examSets: ExamSet[];
  selectedSetId: string;
  onSelectSet: (setId: string) => void;
  onSetReportCardExam: (setId: string) => void;
  onUpdateExamTests: (setId: string, tests: ExamTestComponent[]) => void;
  onCreateExamSet: (payload: {
    name: string;
    targetLevel: 'All' | SchoolLevelGroup;
    targetClassIds: string[];
    date: string;
    isReportCardExam: boolean;
    tests: ExamTestComponent[];
  }) => void;
  classes: SchoolClass[];
  activeLevelGroups: SchoolLevelGroup[];
  darkMode: boolean;
}

const createStarterTests = (): ExamTestComponent[] => [
  { id: `t-${Date.now()}-1`, name: 'AOI Activities', kind: 'aoi', maxScore: 3, weightPct: 20 },
  { id: `t-${Date.now()}-2`, name: 'Mid-Term Test', kind: 'score', maxScore: 30, weightPct: 30 },
  { id: `t-${Date.now()}-3`, name: 'End of Term Exam', kind: 'score', maxScore: 50, weightPct: 50 },
];

export const DosExamManager: React.FC<DosExamManagerProps> = ({
  examSets,
  selectedSetId,
  onSelectSet,
  onSetReportCardExam,
  onUpdateExamTests,
  onCreateExamSet,
  classes,
  activeLevelGroups,
  darkMode,
}) => {
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Add test to existing selected exam
  const [addTestName, setAddTestName] = useState('');
  const [addTestKind, setAddTestKind] = useState<'score' | 'aoi'>('score');
  const [addTestMax, setAddTestMax] = useState('20');
  const [addTestWeight, setAddTestWeight] = useState('20');

  // Create new exam form state
  const [newSetName, setNewSetName] = useState('');
  const [newSetLevel, setNewSetLevel] = useState<'All' | SchoolLevelGroup>('All');
  const [newSetClassIds, setNewSetClassIds] = useState<string[]>([]);
  const [newSetDate, setNewSetDate] = useState(new Date().toISOString().split('T')[0]);
  const [newSetIsReportCard, setNewSetIsReportCard] = useState(true);
  const [draftTests, setDraftTests] = useState<ExamTestComponent[]>(createStarterTests);
  const [draftAddName, setDraftAddName] = useState('');
  const [draftAddKind, setDraftAddKind] = useState<'score' | 'aoi'>('score');
  const [draftAddMax, setDraftAddMax] = useState('20');
  const [draftAddWeight, setDraftAddWeight] = useState('20');

  const selectedSet = examSets.find((s) => s.id === selectedSetId) || examSets[0];
  const selectedTests = selectedSet ? resolveExamTests(selectedSet) : [];
  const totalSelectedWeight = selectedTests.reduce((s, t) => s + (Number(t.weightPct) || 0), 0);

  const shareWeightsEqually = (list: ExamTestComponent[]): ExamTestComponent[] => {
    if (list.length === 0) return list;
    const base = Math.floor(100 / list.length);
    let remainder = 100 - base * list.length;
    return list.map((t) => {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      return { ...t, weightPct: base + extra };
    });
  };

  const handleUpdateSelectedTestField = (
    testId: string,
    patch: Partial<ExamTestComponent>
  ) => {
    if (!selectedSet) return;
    const next = selectedTests.map((t) => (t.id === testId ? { ...t, ...patch } : t));
    onUpdateExamTests(selectedSet.id, next);
  };

  const handleRemoveTestFromSelected = (testId: string) => {
    if (!selectedSet || selectedTests.length <= 1) return;
    onUpdateExamTests(
      selectedSet.id,
      selectedTests.filter((t) => t.id !== testId)
    );
  };

  const handleAddTestToSelected = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSet || !addTestName.trim()) return;
    const created: ExamTestComponent = {
      id: `t-${Date.now()}`,
      name: addTestName.trim(),
      kind: addTestKind,
      maxScore: addTestKind === 'aoi' ? 3 : Math.max(1, Number(addTestMax) || 20),
      weightPct: Math.max(1, Math.min(100, Number(addTestWeight) || 20)),
    };
    onUpdateExamTests(selectedSet.id, [...selectedTests, created]);
    setAddTestName('');
    setAddTestKind('score');
    setAddTestMax('20');
    setAddTestWeight('20');
  };

  const handleAddDraftTest = () => {
    if (!draftAddName.trim()) return;
    const created: ExamTestComponent = {
      id: `t-${Date.now()}-${draftTests.length + 1}`,
      name: draftAddName.trim(),
      kind: draftAddKind,
      maxScore: draftAddKind === 'aoi' ? 3 : Math.max(1, Number(draftAddMax) || 20),
      weightPct: Math.max(1, Math.min(100, Number(draftAddWeight) || 20)),
    };
    setDraftTests((prev) => [...prev, created]);
    setDraftAddName('');
    setDraftAddKind('score');
    setDraftAddMax('20');
    setDraftAddWeight('20');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSetName.trim() || draftTests.length === 0) return;
    onCreateExamSet({
      name: newSetName.trim(),
      targetLevel: newSetLevel,
      targetClassIds: newSetClassIds,
      date: newSetDate,
      isReportCardExam: newSetIsReportCard,
      tests: draftTests.map((t) => ({
        ...t,
        name: t.name.trim() || 'Test',
        maxScore: t.kind === 'aoi' ? 3 : Math.max(1, Number(t.maxScore) || 100),
        weightPct: Math.max(1, Number(t.weightPct) || 10),
      })),
    });
    setNewSetName('');
    setNewSetClassIds([]);
    setDraftTests(createStarterTests());
    setShowCreateForm(false);
  };

  return (
    <div
      className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${
        darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      {/* DOS Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-lg">DOS Exam &amp; Tests Setup</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Create an Exam for the term, choose which Exam appears on Report Cards, and add all the Tests inside it (including AOI). Teachers will enter marks test by test.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 min-h-[44px] ${
            showCreateForm
              ? 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
          }`}
        >
          {showCreateForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showCreateForm ? 'Close New Exam Form' : 'Create New Term Exam'}
        </button>
      </div>

      {/* Create New Exam & Its Tests */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="p-4 sm:p-5 rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-bold text-base text-emerald-800 dark:text-emerald-300">
              New Term Exam &amp; Its Tests
            </h4>
            <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={newSetIsReportCard}
                onChange={(e) => setNewSetIsReportCard(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>Show this Exam on Term Report Cards</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Exam Name
              </label>
              <input
                required
                type="text"
                value={newSetName}
                onChange={(e) => setNewSetName(e.target.value)}
                placeholder="e.g. Term 3 Final Exam Set"
                className={`w-full h-11 px-3.5 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Which Classes
              </label>
              <select
                value={newSetLevel}
                onChange={(e) => setNewSetLevel(e.target.value as 'All' | SchoolLevelGroup)}
                className={`w-full h-11 px-3.5 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                }`}
              >
                <option value="All">All School Classes</option>
                {activeLevelGroups.includes('Primary') && <option value="Primary">Primary Classes Only</option>}
                {activeLevelGroups.includes('O-Level') && <option value="O-Level">O-Level Classes Only</option>}
                {activeLevelGroups.includes('A-Level') && <option value="A-Level">A-Level Classes Only</option>}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Exam Date
              </label>
              <input
                type="date"
                value={newSetDate}
                onChange={(e) => setNewSetDate(e.target.value)}
                className={`w-full h-11 px-3.5 rounded-xl border text-sm ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                }`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Optional — pick specific classes:</span>
            {classes
              .filter((c) => newSetLevel === 'All' || c.levelGroup === newSetLevel)
              .map((c) => {
                const checked = newSetClassIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      setNewSetClassIds((prev) =>
                        checked ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg border font-medium ${
                      checked
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-950'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
          </div>

          {/* Starter Tests inside New Exam */}
          <div className="space-y-2.5 pt-2 border-t border-emerald-500/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold">
                Tests inside this Exam ({draftTests.length}) &bull; Total Weight:{' '}
                <span className="text-emerald-600 dark:text-emerald-400">
                  {draftTests.reduce((s, t) => s + (Number(t.weightPct) || 0), 0)}%
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDraftTests((prev) => shareWeightsEqually(prev))}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Share 100% Equally
              </button>
            </div>

            <div className="space-y-2">
              {draftTests.map((t, idx) => (
                <div
                  key={t.id}
                  className={`grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl border text-xs sm:text-sm ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      value={t.name}
                      aria-label={`New exam test ${idx + 1} name`}
                      onChange={(e) =>
                        setDraftTests((prev) =>
                          prev.map((x) => (x.id === t.id ? { ...x, name: e.target.value } : x))
                        )
                      }
                      placeholder="Test Name"
                      className={`w-full h-10 px-3 rounded-lg border ${
                        darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                      }`}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <select
                      value={t.kind}
                      aria-label={`New exam test ${idx + 1} type`}
                      onChange={(e) => {
                        const nextKind = e.target.value as 'score' | 'aoi';
                        setDraftTests((prev) =>
                          prev.map((x) =>
                            x.id === t.id
                              ? { ...x, kind: nextKind, maxScore: nextKind === 'aoi' ? 3 : 30 }
                              : x
                          )
                        );
                      }}
                      className={`w-full h-10 px-2.5 rounded-lg border ${
                        darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                      }`}
                    >
                      <option value="score">Regular Test Marks</option>
                      <option value="aoi">AOI Activities (1–3)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    {t.kind === 'aoi' ? (
                      <div className="h-10 px-2.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 flex items-center text-xs text-slate-500">
                        1–3 AOI Scale
                      </div>
                    ) : (
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={t.maxScore}
                        aria-label={`New exam test ${idx + 1} marked out of`}
                        onChange={(e) =>
                          setDraftTests((prev) =>
                            prev.map((x) =>
                              x.id === t.id ? { ...x, maxScore: Number(e.target.value) || 1 } : x
                            )
                          )
                        }
                        placeholder="Out of"
                        className={`w-full h-10 px-2.5 rounded-lg border tabular-nums ${
                          darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                        }`}
                      />
                    )}
                  </div>
                  <div className="sm:col-span-2 flex items-center gap-1">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={t.weightPct}
                      aria-label={`New exam test ${idx + 1} percentage weight`}
                      onChange={(e) =>
                        setDraftTests((prev) =>
                          prev.map((x) =>
                            x.id === t.id ? { ...x, weightPct: Number(e.target.value) || 0 } : x
                          )
                        )
                      }
                      className={`w-full h-10 px-2.5 rounded-lg border tabular-nums ${
                        darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                      }`}
                    />
                    <span className="text-xs font-semibold text-slate-500">%</span>
                  </div>
                  <div className="sm:col-span-1 text-right">
                    <button
                      type="button"
                      disabled={draftTests.length <= 1}
                      onClick={() => setDraftTests((prev) => prev.filter((x) => x.id !== t.id))}
                      aria-label={`Remove ${t.name}`}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add another test to draft */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center pt-1 text-xs sm:text-sm">
              <div className="sm:col-span-4">
                <input
                  type="text"
                  value={draftAddName}
                  onChange={(e) => setDraftAddName(e.target.value)}
                  placeholder="Another test name (e.g. BOT Quiz)"
                  aria-label="Draft test name to add"
                  className={`w-full h-10 px-3 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                  }`}
                />
              </div>
              <div className="sm:col-span-3">
                <select
                  value={draftAddKind}
                  onChange={(e) => setDraftAddKind(e.target.value as 'score' | 'aoi')}
                  aria-label="Draft test type"
                  className={`w-full h-10 px-2.5 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                  }`}
                >
                  <option value="score">Regular Test Marks</option>
                  <option value="aoi">AOI Activities (1–3)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <input
                  type="number"
                  min={1}
                  max={200}
                  disabled={draftAddKind === 'aoi'}
                  value={draftAddKind === 'aoi' ? '3' : draftAddMax}
                  onChange={(e) => setDraftAddMax(e.target.value)}
                  placeholder="Out of"
                  aria-label="Draft test out of"
                  className={`w-full h-10 px-2.5 rounded-xl border tabular-nums disabled:opacity-50 ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                  }`}
                />
              </div>
              <div className="sm:col-span-1">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={draftAddWeight}
                  onChange={(e) => setDraftAddWeight(e.target.value)}
                  placeholder="%"
                  aria-label="Draft test weight %"
                  className={`w-full h-10 px-2.5 rounded-xl border tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'
                  }`}
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={handleAddDraftTest}
                  disabled={!draftAddName.trim()}
                  className="w-full h-10 px-3 rounded-xl border border-emerald-600 text-emerald-700 dark:text-emerald-300 font-semibold hover:bg-emerald-600 hover:text-white disabled:opacity-40 whitespace-nowrap"
                >
                  + Add Test
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm min-h-[44px]"
            >
              <CheckCircle2 className="w-4 h-4" />
              Save &amp; Create Term Exam
            </button>
          </div>
        </form>
      )}

      {/* Existing Term Exams Switcher */}
      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Select an Exam Below to Manage Its Tests ({examSets.length})
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {examSets.map((set) => {
            const isSelected = set.id === selectedSet?.id;
            const testsCount = resolveExamTests(set).length;
            return (
              <div
                key={set.id}
                className={`p-3.5 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-500/10'
                    : darkMode
                    ? 'border-slate-800 bg-slate-950'
                    : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSet(set.id)}
                  className="text-left space-y-1 w-full"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {set.name}
                    </span>
                    {set.isReportCardExam && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] font-bold shrink-0">
                        <Star className="w-3 h-3" />
                        Report Card
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {set.targetLevel === 'All' ? 'All Classes' : set.targetLevel} &bull; {testsCount} Test
                    {testsCount === 1 ? '' : 's'} &bull; {set.term}
                  </div>
                </button>

                {!set.isReportCardExam && (
                  <button
                    type="button"
                    onClick={() => onSetReportCardExam(set.id)}
                    className="w-full py-1.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-colors"
                  >
                    Use for Term Report Cards
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tests inside Selected Exam */}
      {selectedSet && (
        <div
          className={`p-4 sm:p-5 rounded-2xl border space-y-4 ${
            darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-base">
                Tests inside &ldquo;{selectedSet.name}&rdquo;
              </h4>
              <p className="text-xs sm:text-sm text-slate-500">
                Teachers will enter marks for each test listed below. All tests combine to give the student&apos;s final 100% mark.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-3 py-1.5 rounded-xl text-xs font-bold tabular-nums ${
                  totalSelectedWeight === 100
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                Total Weight: {totalSelectedWeight}%{totalSelectedWeight === 100 ? ' ✓' : ' (Auto-scales to 100%)'}
              </span>
              {totalSelectedWeight !== 100 && (
                <button
                  type="button"
                  onClick={() => onUpdateExamTests(selectedSet.id, shareWeightsEqually(selectedTests))}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                >
                  Balance to 100%
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3">Test Name</th>
                  <th className="py-2 pr-3">Scoring Method</th>
                  <th className="py-2 pr-3">Marked Out Of</th>
                  <th className="py-2 pr-3">Weight toward 100%</th>
                  <th className="py-2 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {selectedTests.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 pr-3">
                      <input
                        type="text"
                        value={t.name}
                        aria-label={`Test name for ${t.name}`}
                        onChange={(e) => handleUpdateSelectedTestField(t.id, { name: e.target.value })}
                        className={`w-full min-w-[160px] h-10 px-3 rounded-xl border font-semibold ${
                          darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                        }`}
                      />
                    </td>
                    <td className="py-2.5 pr-3">
                      <select
                        value={t.kind}
                        aria-label={`Scoring method for ${t.name}`}
                        onChange={(e) => {
                          const kind = e.target.value as 'score' | 'aoi';
                          handleUpdateSelectedTestField(t.id, {
                            kind,
                            maxScore: kind === 'aoi' ? 3 : t.maxScore === 3 ? 30 : t.maxScore,
                          });
                        }}
                        className={`h-10 px-3 rounded-xl border ${
                          darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                        }`}
                      >
                        <option value="score">Regular Test Marks</option>
                        <option value="aoi">AOI Activities (1–3)</option>
                      </select>
                    </td>
                    <td className="py-2.5 pr-3">
                      {t.kind === 'aoi' ? (
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                          1–3 AOI Scale
                        </span>
                      ) : (
                        <input
                          type="number"
                          min={1}
                          max={200}
                          value={t.maxScore}
                          aria-label={`Marked out of for ${t.name}`}
                          onChange={(e) =>
                            handleUpdateSelectedTestField(t.id, {
                              maxScore: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className={`w-24 h-10 px-3 rounded-xl border tabular-nums ${
                            darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                          }`}
                        />
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={t.weightPct}
                          aria-label={`Weight percentage for ${t.name}`}
                          onChange={(e) =>
                            handleUpdateSelectedTestField(t.id, {
                              weightPct: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                            })
                          }
                          className={`w-20 h-10 px-3 rounded-xl border tabular-nums ${
                            darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                          }`}
                        />
                        <span className="font-semibold text-slate-500">%</span>
                      </div>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={selectedTests.length <= 1}
                        onClick={() => handleRemoveTestFromSelected(t.id)}
                        aria-label={`Delete test ${t.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold disabled:opacity-30"
                      >
                        <Trash2 className="w-4 h-4" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add New Test to Existing Exam */}
          <form
            onSubmit={handleAddTestToSelected}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end pt-3 border-t border-slate-200 dark:border-slate-800 text-xs sm:text-sm"
          >
            <div className="sm:col-span-3">
              <label htmlFor="add-test-name" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                New Test Name
              </label>
              <input
                id="add-test-name"
                type="text"
                required
                value={addTestName}
                onChange={(e) => setAddTestName(e.target.value)}
                placeholder="e.g. BOT Quiz or Practical"
                className={`w-full h-11 px-3 rounded-xl border ${
                  darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                }`}
              />
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="add-test-kind" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Scoring Method
              </label>
              <select
                id="add-test-kind"
                value={addTestKind}
                onChange={(e) => setAddTestKind(e.target.value as 'score' | 'aoi')}
                className={`w-full h-11 px-3 rounded-xl border ${
                  darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                }`}
              >
                <option value="score">Regular Test Marks</option>
                <option value="aoi">AOI Activities (1–3)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="add-test-max" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Marked Out Of
              </label>
              <input
                id="add-test-max"
                type="number"
                min={1}
                max={200}
                disabled={addTestKind === 'aoi'}
                value={addTestKind === 'aoi' ? '3' : addTestMax}
                onChange={(e) => setAddTestMax(e.target.value)}
                className={`w-full h-11 px-3 rounded-xl border tabular-nums disabled:opacity-50 ${
                  darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                }`}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="add-test-weight" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Weight %
              </label>
              <input
                id="add-test-weight"
                type="number"
                min={1}
                max={100}
                value={addTestWeight}
                onChange={(e) => setAddTestWeight(e.target.value)}
                className={`w-full h-11 px-3 rounded-xl border tabular-nums ${
                  darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
                }`}
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add Test
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
