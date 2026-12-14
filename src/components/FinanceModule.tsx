import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Printer,
  Send,
  Upload,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  AppSettings,
  AuditEntry,
  Expense,
  FeeStructure,
  FeeTransaction,
  Payslip,
  PendingPaymentRequest,
  ReconciliationItem,
  SchoolBudget,
  SchoolClass,
  SchoolLoan,
  SmsLogEntry,
  Staff,
  Student,
  UserRole,
  VendorBill,
} from '../types';
import {
  calculateBursarFinancialProjection,
  calculateFeeStructureTotal,
  calculatePayrollBreakdown,
  formatDateDMY,
  formatUGX,
  generateSchoolPayCode,
  parseAndMatchBankStatementCsv,
} from '../utils/eduflowLogic';

interface FinanceModuleProps {
  userRole: UserRole;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  classes: SchoolClass[];
  staff: Staff[];
  feeStructures: FeeStructure[];
  setFeeStructures: React.Dispatch<React.SetStateAction<FeeStructure[]>>;
  fees: FeeTransaction[];
  onRecordPayment: (
    studentId: string,
    amount: number,
    method: FeeTransaction['paymentMethod'],
    refNo: string
  ) => void;
  reconciliation: ReconciliationItem[];
  setReconciliation: React.Dispatch<React.SetStateAction<ReconciliationItem[]>>;
  expenses: Expense[];
  setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>;
  budgets: SchoolBudget[];
  vendorBills: VendorBill[];
  setVendorBills: React.Dispatch<React.SetStateAction<VendorBill[]>>;
  loans: SchoolLoan[];
  setLoans: React.Dispatch<React.SetStateAction<SchoolLoan[]>>;
  pendingPayments: PendingPaymentRequest[];
  setPendingPayments: React.Dispatch<React.SetStateAction<PendingPaymentRequest[]>>;
  payslips: Payslip[];
  setPayslips: React.Dispatch<React.SetStateAction<Payslip[]>>;
  onQueueSms: (entries: Omit<SmsLogEntry, 'id' | 'date' | 'status' | 'costUgx'>[]) => void;
  settings: AppSettings;
  onAddAudit: (action: string, details: string, category?: AuditEntry['category']) => void;
  onOpenFinancialReport?: () => void;
  onToast: (msg: string) => void;
  initialSubTab?: string;
  subTabTrigger?: number;
  darkMode: boolean;
}

export const FinanceModule: React.FC<FinanceModuleProps> = ({
  userRole,
  students,
  setStudents,
  classes,
  staff,
  feeStructures,
  setFeeStructures,
  fees,
  onRecordPayment,
  reconciliation,
  setReconciliation,
  expenses,
  setExpenses,
  budgets,
  vendorBills,
  setVendorBills,
  loans,
  setLoans,
  pendingPayments,
  setPendingPayments,
  payslips,
  setPayslips,
  onQueueSms,
  settings,
  onAddAudit,
  onOpenFinancialReport,
  onToast,
  initialSubTab,
  subTabTrigger,
  darkMode,
}) => {
  const isParent = userRole === 'parent';
  const isHR = userRole === 'hr_officer';
  const isHead = userRole === 'head_teacher';
  const isDeputy = userRole === 'deputy_head';
  const isBursar = userRole === 'bursar' || userRole === 'admin';
  const canEditStructures = isBursar || isDeputy || isHead;

  const normalizeTab = (t?: string) => {
    if (!t) return undefined;
    if (isBursar) {
      if (t === 'defaulters') return 'ledger';
      if (t === 'budgets') return 'expenses';
      if (t === 'bills') return 'approvals';
      if (t === 'cashbook') return 'payroll';
    }
    return t;
  };

  const [subTab, setSubTab] = useState<string>(
    normalizeTab(initialSubTab) ||
      (isHR
        ? 'payroll'
        : isParent
        ? 'receipts'
        : isHead
        ? 'approvals'
        : isDeputy
        ? 'structures'
        : 'ledger')
  );
  const [editingFsId, setEditingFsId] = useState<string | null>(null);
  const [newFsName, setNewFsName] = useState('');
  const [newFsLevel, setNewFsLevel] = useState<FeeStructure['levelGroup']>('O-Level');
  const [newFsBoarding, setNewFsBoarding] = useState<FeeStructure['boardingStatus']>('Day');
  const [newFsTuition, setNewFsTuition] = useState('900000');
  const [newFsBoardFee, setNewFsBoardFee] = useState('0');
  const [newFsDevFee, setNewFsDevFee] = useState('150000');
  const [newFsUnebFee, setNewFsUnebFee] = useState('0');
  const [newFsUniformFee, setNewFsUniformFee] = useState('80000');
  const [newFsMedicalFee, setNewFsMedicalFee] = useState('40000');

  // Bulk CSV Bank/MoMo Importer state
  const [csvInput, setCsvInput] = useState('');

  // Payment form state
  const [payStudentId, setPayStudentId] = useState(
    students.find((s) => s.feesBalance > 0)?.id || students[0]?.id || ''
  );
  const [payAmount, setPayAmount] = useState('350000');
  const [payMethod, setPayMethod] = useState<FeeTransaction['paymentMethod']>('MTN MoMo');
  const [payRef, setPayRef] = useState('MOMO-2026-991');
  const [printableReceipt, setPrintableReceipt] = useState<FeeTransaction | null>(null);
  const [printablePayslip, setPrintablePayslip] = useState<Payslip | null>(null);

  // New Expense form
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<Expense['category']>('Food & Catering');
  const [expAmount, setExpAmount] = useState('450000');
  const [expSource, setExpSource] = useState<'Bank' | 'Petty Cash'>('Bank');

  // New Payment Request form
  const [reqPayee, setReqPayee] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [reqAmount, setReqAmount] = useState('500000');

  // Reminder SMS preview
  const [smsSentTo, setSmsSentTo] = useState<string[]>([]);

  // Student Ledger filters
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'owing' | 'cleared'>(
    initialSubTab === 'defaulters' ? 'owing' : 'all'
  );

  const visibleStudents = useMemo(
    () =>
      isParent ? students.filter((s) => settings.linkedChildIds.includes(s.id)) : students,
    [students, isParent, settings.linkedChildIds]
  );

  const visibleFees = useMemo(() => {
    if (!isParent) return fees;
    const ids = new Set(settings.linkedChildIds);
    return fees.filter((f) => ids.has(f.studentId));
  }, [fees, isParent, settings.linkedChildIds]);

  const totalCollected = fees
    .filter((f) => f.status === 'Posted')
    .reduce((s, f) => s + f.amount, 0);
  const totalOwed = students.reduce((s, st) => s + st.feesBalance, 0);
  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);

  const projection = useMemo(
    () =>
      calculateBursarFinancialProjection({
        students,
        expenses,
        vendorBills,
        payslips,
      }),
    [students, expenses, vendorBills, payslips]
  );

  const ledgerStudents = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return students
      .filter((s) => {
        if (
          q &&
          !s.fullName.toLowerCase().includes(q) &&
          !s.admissionNo.toLowerCase().includes(q) &&
          !s.parentName.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (ledgerFilter === 'owing' && s.feesBalance <= 0) return false;
        if (ledgerFilter === 'cleared' && s.feesBalance > 0) return false;
        return true;
      })
      .sort((a, b) => b.feesBalance - a.feesBalance);
  }, [students, ledgerSearch, ledgerFilter]);

  const tabs = useMemo(() => {
    if (isParent) {
      return [
        { id: 'receipts', label: 'Child Fee Balances & Receipts' },
        { id: 'structures', label: 'Term Fee Structure' },
      ];
    }
    if (isHR) {
      return [{ id: 'payroll', label: 'Staff Payroll & Payslips' }];
    }
    if (isDeputy) {
      return [
        { id: 'structures', label: 'Term Fee Structures' },
        { id: 'budgets', label: 'Term Budgets' },
      ];
    }
    if (isHead) {
      return [
        { id: 'approvals', label: `Pending Approvals (${pendingPayments.filter((p) => p.status === 'Waiting Approval').length})` },
        { id: 'ledger', label: `Student Fee Balances (${students.length})` },
        { id: 'receipts', label: 'Fee Receipts' },
        { id: 'budgets', label: 'Budgets vs Actuals' },
        { id: 'structures', label: 'Fee Voteheads' },
        { id: 'payroll', label: 'Staff Salaries' },
        { id: 'cashbook', label: 'Daily Cashbook' },
      ];
    }
    return [
      { id: 'ledger', label: `Balances & Debtors (${students.filter((s) => s.feesBalance > 0).length})` },
      { id: 'receipts', label: 'Receipts & Pay' },
      { id: 'reconcile', label: `Bank / MoMo CSV (${reconciliation.filter((r) => r.matchStatus !== 'Confirmed').length})` },
      { id: 'structures', label: 'Fee Voteheads' },
      { id: 'expenses', label: 'Expenses & Budgets' },
      { id: 'approvals', label: 'Bills, Loans & Approvals' },
      { id: 'payroll', label: 'Payroll & Cashbook' },
    ];
  }, [isParent, isHR, isHead, isDeputy, pendingPayments, students, reconciliation]);

  React.useEffect(() => {
    const target = normalizeTab(initialSubTab);
    if (initialSubTab === 'defaulters') {
      setLedgerFilter('owing');
    }
    if (target && tabs.some((t) => t.id === target)) {
      setSubTab(target);
    } else if (!tabs.some((t) => t.id === subTab)) {
      setSubTab(tabs[0]?.id || 'receipts');
    }
  }, [initialSubTab, subTabTrigger, tabs, subTab]);

  const handleConfirmReconcile = (item: ReconciliationItem) => {
    const stu =
      students.find((s) => s.id === item.matchedStudentId) ||
      students.find((s) => s.admissionNo === item.admissionNoHint) ||
      students.find((s) => s.schoolPayCode === item.admissionNoHint) ||
      students[0];
    if (!stu) return;
    onRecordPayment(
      stu.id,
      item.amount,
      item.channel.includes('MTN')
        ? 'MTN MoMo'
        : item.channel.includes('Airtel')
        ? 'Airtel Money'
        : 'Bank Deposit',
      item.transactionRef
    );
    setReconciliation((prev) =>
      prev.map((r) =>
        r.id === item.id ? { ...r, matchStatus: 'Confirmed', matchedStudentId: stu.id } : r
      )
    );
  };

  const handleMatchCsvStatement = () => {
    if (!csvInput.trim()) return;
    const parsed = parseAndMatchBankStatementCsv(csvInput, students, settings.schoolCode);
    if (parsed.length === 0) {
      onToast('No valid transaction rows found. Format: Reference, Channel, StudentHint/SchoolPay, Payer, Amount, Date');
      return;
    }
    setReconciliation((prev) => [...parsed, ...prev]);
    const autoMatchedCount = parsed.filter((r) => Boolean(r.matchedStudentId)).length;
    onAddAudit(
      'Bank/MoMo CSV imported',
      `Parsed ${parsed.length} rows (${autoMatchedCount} matched by Adm No / SchoolPay PRN)`,
      'Finance'
    );
    onToast(`Imported ${parsed.length} row(s): ${autoMatchedCount} matched automatically`);
    setCsvInput('');
  };

  const handlePostAllMatchedReconcile = () => {
    const ready = reconciliation.filter(
      (r) => r.matchStatus !== 'Confirmed' && (r.matchedStudentId || students.some((s) => s.admissionNo === r.admissionNoHint))
    );
    if (ready.length === 0) {
      onToast('No matched pending rows ready to post.');
      return;
    }
    ready.forEach((item) => handleConfirmReconcile(item));
    onToast(`Posted ${ready.length} reconciled payment(s) to student ledgers`);
  };

  const handleGenerateDecemberPayroll = () => {
    const exists = payslips.some((p) => p.month === 'December' && p.year === 2026);
    if (exists) {
      onToast('December 2026 payslips already generated');
      return;
    }
    const generated: Payslip[] = staff.map((st, idx) => {
      const b = calculatePayrollBreakdown(
        st.basicSalary,
        st.role === 'Head Teacher' ? 500000 : 300000
      );
      return {
        id: `pay-dec-${Date.now()}-${idx}`,
        staffId: st.id,
        staffName: st.fullName,
        department: st.department,
        month: 'December',
        year: 2026,
        basicSalary: b.basicSalary,
        allowances: b.allowances,
        nssfDeduction: b.nssfDeduction,
        payeeTax: b.payeeTax,
        netSalary: b.netSalary,
        status: 'Paid',
        dateIssued: new Date().toISOString().split('T')[0],
      };
    });
    setPayslips((prev) => [...generated, ...prev]);
    onAddAudit('Payroll generated', `December 2026 · ${generated.length} staff payslips`, 'Finance');
    onToast(`Generated ${generated.length} December 2026 payslips with NSSF & PAYE`);
  };

  const exportCashbookCsv = () => {
    const headers = ['Date', 'Type', 'Reference', 'Description', 'Inflow (UGX)', 'Outflow (UGX)'];
    const rows = [
      ...fees.map((f) => [
        formatDateDMY(f.date),
        'Fee Receipt',
        f.receiptNo,
        `${f.studentName} (${f.paymentMethod})`,
        String(f.amount),
        '0',
      ]),
      ...expenses.map((e) => [
        formatDateDMY(e.date),
        'Expense',
        e.voucherNo,
        `${e.title} (${e.category})`,
        '0',
        String(e.amount),
      ]),
    ];
    const csv = [headers.join(','), ...rows.map((r) => r.map((x) => `"${x}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `EduFlow_Cashbook_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Top Financial Forecast & Summary Strip */}
      {!isParent && !isHR && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div
            className={`rounded-2xl border p-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="text-xs text-slate-500">Expected to Collect</div>
            <div className="text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-1">
              {formatUGX(projection.totalExpectedToCollect)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">{students.length} billed learners</div>
          </div>
          <div
            className={`rounded-2xl border p-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="text-xs text-slate-500">Money Collected So Far</div>
            <div className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {formatUGX(totalCollected)}
            </div>
            <div className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5 tabular-nums">
              {projection.collectionRatePct}% recovery rate
            </div>
          </div>
          <div
            className={`rounded-2xl border p-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="text-xs text-slate-500">Total Balance Owed</div>
            <div className="text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
              {formatUGX(totalOwed)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {students.filter((s) => s.feesBalance > 0).length} learners owing
            </div>
          </div>
          <div
            className={`rounded-2xl border p-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="text-xs text-slate-500">Expenses &amp; Gross Payroll</div>
            <div className="text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-1">
              {formatUGX(totalSpent + projection.grossPayroll)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              Operating {formatUGX(totalSpent)} &bull; Payroll {formatUGX(projection.grossPayroll)}
            </div>
          </div>
          <div
            className={`rounded-2xl border p-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="text-xs text-slate-500">Unpaid Vendor Bills</div>
            <div className="text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-1">
              {formatUGX(projection.unpaidBills)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              {vendorBills.filter((b) => b.status !== 'Paid').length} open supplier bill(s)
            </div>
          </div>
        </div>
      )}

      {/* Sub-tabs + Generate Financial Report shortcut */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {onOpenFinancialReport && (isBursar || isHead) && (
          <button
            type="button"
            onClick={onOpenFinancialReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-600 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            Generate Full Financial Report
          </button>
        )}
      </div>

      {/* ALL STUDENTS FEE BALANCES LEDGER & DEBTORS */}
      {subTab === 'ledger' && (isBursar || isHead) && (
        <div
          className={`rounded-2xl border p-5 space-y-4 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-base">
                Student Fee Balances &amp; SchoolPay PRN Ledger
              </h3>
              <p className="text-xs text-slate-500">
                Complete term fees accountability, SchoolPay PRN codes, and one-click parent balance reminders
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="Search student, Adm No or PRN..."
                className={`px-3 py-1.5 rounded-xl border ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <select
                value={ledgerFilter}
                onChange={(e) => setLedgerFilter(e.target.value as 'all' | 'owing' | 'cleared')}
                aria-label="Filter fee ledger status"
                className={`px-3 py-1.5 rounded-xl border ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                <option value="all">All Students ({students.length})</option>
                <option value="owing">Owing Balance ({students.filter((s) => s.feesBalance > 0).length})</option>
                <option value="cleared">Fully Cleared ({students.filter((s) => s.feesBalance === 0).length})</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 pr-3">Student &amp; SchoolPay PRN</th>
                  <th className="py-2.5 pr-3">Class &amp; Section</th>
                  <th className="py-2.5 pr-3 text-right">Expected Billed</th>
                  <th className="py-2.5 pr-3 text-right">Amount Paid</th>
                  <th className="py-2.5 pr-3 text-right">Balance Owed</th>
                  <th className="py-2.5 pr-3">Progress</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {ledgerStudents.map((s) => {
                  const paid = Math.max(0, s.feesBilled - s.feesBalance);
                  const pct = s.feesBilled > 0 ? Math.min(100, Math.round((paid / s.feesBilled) * 100)) : 100;
                  const clsName = classes.find((c) => c.id === s.classId)?.name || s.classId;
                  const prn = s.schoolPayCode || generateSchoolPayCode(settings.schoolCode, s.admissionNo);
                  return (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{s.fullName}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {s.admissionNo} &middot; <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{prn}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {s.parentName} ({s.parentPhone})
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                        {clsName} &middot; {s.boardingStatus}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-medium whitespace-nowrap">{formatUGX(s.feesBilled)}</td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {formatUGX(paid)}
                      </td>
                      <td
                        className={`py-2.5 pr-3 text-right font-bold whitespace-nowrap ${
                          s.feesBalance > 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatUGX(s.feesBalance)}
                      </td>
                      <td className="py-2.5 pr-3 w-36">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${pct >= 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-semibold w-9 text-right">{pct}%</span>
                        </div>
                      </td>
                      <td className="py-2.5 text-right">
                        {s.feesBalance > 0 && isBursar ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onQueueSms([
                                  {
                                    recipientName: s.parentName,
                                    phone: s.parentPhone,
                                    studentId: s.id,
                                    channel: 'SMS',
                                    message: `${settings.schoolName}: Dear ${s.parentName}, ${s.fullName} has a balance of ${formatUGX(s.feesBalance)}. Pay via SchoolPay PRN ${prn}.`,
                                    category: 'Fee Reminder',
                                  },
                                ]);
                                setSmsSentTo((prev) => [...prev, s.id]);
                                onToast(`Fee reminder SMS queued for ${s.parentName} (${s.parentPhone})`);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                            >
                              <Send className="w-3 h-3" />
                              {smsSentTo.includes(s.id) ? 'Queued' : 'SMS'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPayStudentId(s.id);
                                setPayAmount(String(s.feesBalance));
                                setSubTab('receipts');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                            >
                              Collect
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            {s.feesBalance === 0 ? 'Cleared' : 'Active'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RECEIPTS & RECORD PAYMENT */}
      {subTab === 'receipts' && (
        <div className="space-y-6">
          {isParent && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {visibleStudents.map((child) => (
                <div
                  key={child.id}
                  className={`rounded-2xl border p-4 ${
                    darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="font-bold text-sm">{child.fullName}</div>
                  <div className="text-xs text-slate-500">
                    {classes.find((c) => c.id === child.classId)?.name} &bull; {child.boardingStatus}
                  </div>
                  <div className="mt-2 text-xs">
                    Billed: <span className="font-semibold tabular-nums">{formatUGX(child.feesBilled)}</span>
                  </div>
                  <div className="text-sm font-bold tabular-nums text-amber-600 dark:text-amber-400">
                    Balance: {formatUGX(child.feesBalance)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {isBursar && (
            <div
              className={`rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-500" />
                Record New Fee Payment &amp; Issue Receipt
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <select
                  value={payStudentId}
                  onChange={(e) => setPayStudentId(e.target.value)}
                  className={`lg:col-span-2 px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.admissionNo}) — Owes {formatUGX(s.feesBalance)}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="Amount (UGX)"
                  className={`px-3 py-2 rounded-xl border tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as FeeTransaction['paymentMethod'])}
                  className={`px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="MTN MoMo">MTN MoMo</option>
                  <option value="Airtel Money">Airtel Money</option>
                  <option value="Bank Deposit">Bank Deposit</option>
                  <option value="Cash">Cash</option>
                </select>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="Reference"
                    className={`w-full px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Number(payAmount);
                      if (!payStudentId || amt <= 0) return;
                      onRecordPayment(payStudentId, amt, payMethod, payRef);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold whitespace-nowrap shrink-0"
                  >
                    Post Payment
                  </button>
                </div>
              </div>
            </div>
          )}

          <div
            className={`rounded-2xl border p-5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base mb-3">Official Fee Receipts</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">Receipt No</th>
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Channel &amp; Ref</th>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3 text-right">Amount</th>
                    <th className="py-2 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                  {visibleFees.map((f) => (
                    <tr key={f.id}>
                      <td className="py-2.5 pr-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {f.receiptNo}
                      </td>
                      <td className="py-2.5 pr-3 font-medium">{f.studentName}</td>
                      <td className="py-2.5 pr-3">
                        {f.paymentMethod} <span className="text-xs text-slate-400">({f.referenceNo})</span>
                      </td>
                      <td className="py-2.5 pr-3">{formatDateDMY(f.date)}</td>
                      <td className="py-2.5 pr-3 text-right font-bold">{formatUGX(f.amount)}</td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setPrintableReceipt(f)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          View / Print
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

      {/* DEFAULTERS */}
      {subTab === 'defaulters' && isBursar && (
        <div
          className={`rounded-2xl border p-5 space-y-4 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <h3 className="font-semibold text-base">Students With Fee Balance Still Owed</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Class</th>
                  <th className="py-2 pr-3">Parent &amp; Phone</th>
                  <th className="py-2 pr-3 text-right">Balance Owed</th>
                  <th className="py-2 text-right">Reminder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {students
                  .filter((s) => s.feesBalance > 0)
                  .sort((a, b) => b.feesBalance - a.feesBalance)
                  .map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-3 font-semibold">{s.fullName}</td>
                      <td className="py-2.5 pr-3">{classes.find((c) => c.id === s.classId)?.name}</td>
                      <td className="py-2.5 pr-3">
                        {s.parentName} ({s.parentPhone})
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold text-amber-600">
                        {formatUGX(s.feesBalance)}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSmsSentTo((prev) => [...prev, s.id]);
                            onToast(`Fee reminder SMS drafted for ${s.parentName} (${s.parentPhone})`);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium"
                        >
                          <Send className="w-3 h-3" />
                          {smsSentTo.includes(s.id) ? 'Reminder Queued' : 'Send Reminder'}
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RECONCILIATION & BULK BANK / MOMO CSV IMPORT */}
      {subTab === 'reconcile' && isBursar && (
        <div className="space-y-5">
          <div
            className={`rounded-2xl border p-5 space-y-3 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-base">Import Bank / Mobile Money Statement CSV</h3>
                <p className="text-xs text-slate-500">
                  Columns: <code className="font-mono">Date, Channel, Reference, Payer, StudentRef_or_PRN, Amount</code>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const s1 = students[0];
                    const s2 = students[1] || students[0];
                    const s1Prn = s1?.schoolPayCode || generateSchoolPayCode(settings.schoolCode, s1?.admissionNo || 'GH-2026-001');
                    setCsvInput(
                      `2026-12-12,Stanbic Bank,STN-2026-8841,${s1?.parentName || 'Grace Nakato'},${s1Prn},450000\n2026-12-12,MTN MoMo,MOMO-MTN-5519,${s2?.parentName || 'Ronald Mugisha'},${s2?.admissionNo || 'GH-2026-002'},300000`
                    );
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  Load Sample Stanbic &amp; MoMo CSV
                </button>
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  Upload .csv File
                  <input
                    type="file"
                    accept=".csv,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => setCsvInput(String(reader.result || ''));
                      reader.readAsText(f);
                    }}
                  />
                </label>
              </div>
            </div>

            <textarea
              rows={3}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              placeholder="Paste Stanbic / Centenary / MTN MoMo / Airtel Money CSV lines here..."
              className={`w-full px-3 py-2 rounded-xl border font-mono text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleMatchCsvStatement}
                disabled={!csvInput.trim()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                Auto-Match CSV Rows
              </button>
              <button
                type="button"
                onClick={handlePostAllMatchedReconcile}
                className="px-4 py-2 rounded-xl border border-emerald-600 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-semibold"
              >
                Confirm &amp; Post All Matched
              </button>
            </div>
          </div>

          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base">Bank &amp; Mobile Money Statement Matching</h3>
            <div className="space-y-3">
              {reconciliation.map((item) => {
                const matchedStu = students.find(
                  (s) =>
                    s.id === item.matchedStudentId ||
                    s.admissionNo === item.admissionNoHint ||
                    s.schoolPayCode === item.admissionNoHint
                );
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-sm">{item.transactionRef}</div>
                      <div className="text-slate-500 mt-0.5">
                        {item.channel} &middot; {item.payerInfo} &middot; Ref: {item.admissionNoHint}{' '}
                        {matchedStu ? (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            &rarr; Matched: {matchedStu.fullName}
                          </span>
                        ) : (
                          <span className="font-semibold text-amber-600 dark:text-amber-400">
                            &rarr; Unmatched
                          </span>
                        )}{' '}
                        &middot; {formatDateDMY(item.date)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold tabular-nums text-sm">{formatUGX(item.amount)}</span>
                      {item.matchStatus === 'Confirmed' ? (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 font-semibold">
                          Matched &amp; Posted
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConfirmReconcile(item)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                        >
                          Confirm &amp; Post to Student
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* EXPENSES & BUDGETS (Unified for Bursar; Budgets also accessible separately) */}
      {(subTab === 'expenses' || subTab === 'budgets') && (
        <div className="space-y-6">
          {(subTab === 'expenses' || isBursar) && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div
                className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
                  darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <h3 className="font-semibold text-base">Record School Expense</h3>
                <input
                  type="text"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="What was paid for?"
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value as Expense['category'])}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="Food & Catering">Food &amp; Catering</option>
                  <option value="Utilities">Utilities</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Supplies">Supplies</option>
                  <option value="Transport & Fuel">Transport &amp; Fuel</option>
                  <option value="Co-curricular">Co-curricular</option>
                </select>
                <input
                  type="number"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <select
                  value={expSource}
                  onChange={(e) => setExpSource(e.target.value as 'Bank' | 'Petty Cash')}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="Bank">Bank Account</option>
                  <option value="Petty Cash">Petty Cash</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const amt = Number(expAmount);
                    if (!expTitle.trim() || amt <= 0) return;
                    const created: Expense = {
                      id: `exp-${Date.now()}`,
                      voucherNo: `EXP-2026-${String(expenses.length + 1).padStart(3, '0')}`,
                      title: expTitle.trim(),
                      category: expCategory,
                      amount: amt,
                      paidFrom: expSource,
                      date: new Date().toISOString().split('T')[0],
                      approvedBy: 'Ruth Nambi',
                    };
                    setExpenses((prev) => [created, ...prev]);
                    onAddAudit('Expense recorded', `${created.voucherNo} · ${formatUGX(created.amount)}`, 'Finance');
                    onToast(`Recorded ${created.voucherNo}`);
                    setExpTitle('');
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  Save Expense Voucher
                </button>
              </div>

              <div
                className={`lg:col-span-8 rounded-2xl border p-5 ${
                  darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <h3 className="font-semibold text-base mb-3">School Expenses &amp; Petty Cash</h3>
                <div className="space-y-2.5">
                  {expenses.map((e) => (
                    <div
                      key={e.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-sm">{e.title}</div>
                        <div className="text-slate-500">
                          {e.voucherNo} &middot; {e.category} &middot; {e.paidFrom} &middot; {formatDateDMY(e.date)}
                        </div>
                      </div>
                      <div className="font-bold tabular-nums text-sm">{formatUGX(e.amount)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Term Budgets vs Actual Spending */}
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base">Term Budgets vs Actual Spending</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {budgets.map((b) => {
                const spent = expenses
                  .filter((e) => e.category === b.category)
                  .reduce((s, e) => s + e.amount, 0);
                const pct = Math.min(100, Math.round((spent / Math.max(1, b.plannedAmount)) * 100));
                return (
                  <div
                    key={b.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">{b.category}</span>
                      <span className="font-semibold tabular-nums">{pct}% used</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex justify-between text-slate-500 tabular-nums">
                      <span>Spent: {formatUGX(spent)}</span>
                      <span>Budget: {formatUGX(b.plannedAmount)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* BILLS, LOANS & PAYMENT APPROVALS */}
      {(subTab === 'approvals' || subTab === 'bills') && (
        <div className="space-y-6">
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-base">Pending Payment Approvals</h3>
            {isBursar && (
              <div className="flex flex-wrap gap-2 text-xs">
                <input
                  type="text"
                  value={reqPayee}
                  onChange={(e) => setReqPayee(e.target.value)}
                  placeholder="Supplier / Payee"
                  className={`px-2.5 py-1.5 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="text"
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  placeholder="Reason"
                  className={`px-2.5 py-1.5 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="number"
                  value={reqAmount}
                  onChange={(e) => setReqAmount(e.target.value)}
                  className={`w-28 px-2.5 py-1.5 rounded-xl border tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!reqPayee.trim()) return;
                    setPendingPayments((prev) => [
                      {
                        id: `pp-${Date.now()}`,
                        payee: reqPayee.trim(),
                        reason: reqReason.trim() || 'School expense',
                        amount: Number(reqAmount) || 0,
                        dueDate: new Date().toISOString().split('T')[0],
                        requestedBy: 'Ruth Nambi',
                        status: 'Waiting Approval',
                      },
                      ...prev,
                    ]);
                    setReqPayee('');
                    setReqReason('');
                    onToast('Payment request sent to Head Teacher');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Request Approval
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {pendingPayments.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-sm">{p.payee}</div>
                  <div className="text-slate-500">
                    {p.reason} &bull; Requested by {p.requestedBy} &bull; Due {formatDateDMY(p.dueDate)}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-sm tabular-nums">{formatUGX(p.amount)}</span>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-semibold ${
                      p.status === 'Approved'
                        ? 'bg-emerald-500/15 text-emerald-600'
                        : p.status === 'Declined'
                        ? 'bg-rose-500/15 text-rose-600'
                        : 'bg-amber-500/15 text-amber-600'
                    }`}
                  >
                    {p.status}
                  </span>
                  {(isHead || userRole === 'admin') && p.status === 'Waiting Approval' && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPendingPayments((prev) =>
                            prev.map((x) => (x.id === p.id ? { ...x, status: 'Approved' } : x))
                          );
                          onAddAudit('Payment approved', `${p.payee} · ${formatUGX(p.amount)}`, 'Finance');
                          onToast(`Approved payment to ${p.payee}`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingPayments((prev) =>
                            prev.map((x) => (x.id === p.id ? { ...x, status: 'Declined' } : x))
                          );
                          onToast(`Declined payment to ${p.payee}`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {isBursar && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div
              className={`rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base">Unpaid &amp; Recent Vendor Bills</h3>
              {vendorBills.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm">{b.vendor}</div>
                    <div className="text-slate-500">
                      {b.billNo} &middot; Due {formatDateDMY(b.dueDate)} &middot; {b.status}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold tabular-nums">{formatUGX(b.amount)}</span>
                    {b.status !== 'Paid' && (
                      <button
                        type="button"
                        onClick={() => {
                          setVendorBills((prev) =>
                            prev.map((x) =>
                              x.id === b.id ? { ...x, paidAmount: x.amount, status: 'Paid' } : x
                            )
                          );
                          onToast(`Paid bill ${b.billNo} (${b.vendor})`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div
              className={`rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base">School Bank Loans</h3>
              {loans.map((ln) => (
                <div
                  key={ln.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{ln.lender}</span>
                    <span className="font-bold tabular-nums text-amber-600">
                      Balance: {formatUGX(ln.balance)}
                    </span>
                  </div>
                  <div className="text-slate-500">
                    {ln.purpose} &middot; Monthly Installment: {formatUGX(ln.monthlyInstallment)}
                  </div>
                  {ln.balance > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setLoans((prev) =>
                          prev.map((x) =>
                            x.id === ln.id
                              ? {
                                  ...x,
                                  balance: Math.max(0, x.balance - x.monthlyInstallment),
                                  status: x.balance - x.monthlyInstallment <= 0 ? 'Cleared' : 'Active',
                                }
                              : x
                          )
                        );
                        onToast(`Recorded installment for ${ln.lender}`);
                      }}
                      className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                    >
                      Record Monthly Installment
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      {/* FEE STRUCTURES */}
      {subTab === 'structures' && (
        <div
          className={`rounded-2xl border p-5 space-y-5 ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-base">School Term Fee Structures</h3>
              <p className="text-xs text-slate-500">
                Edit fee amounts directly or bill all students with one click.
              </p>
            </div>
            {isBursar && (
              <button
                type="button"
                onClick={() => {
                  setStudents((prev) =>
                    prev.map((s) => {
                      const cls = classes.find((c) => c.id === s.classId);
                      const matched = feeStructures.find(
                        (fs) => fs.levelGroup === cls?.levelGroup && fs.boardingStatus === s.boardingStatus
                      );
                      if (!matched) return s;
                      return { ...s, feesBilled: matched.total };
                    })
                  );
                  onAddAudit('Term fees billed', `Applied fee structure for ${settings.currentTerm}`, 'Finance');
                  onToast('Applied current term fee structure to student bills');
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Bill All Students for {settings.currentTerm}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {feeStructures.map((fs) => {
              const isEditing = editingFsId === fs.id;
              return (
                <div
                  key={fs.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{fs.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {fs.levelGroup} &bull; {fs.boardingStatus}
                      </div>
                    </div>
                    {canEditStructures && (
                      <button
                        type="button"
                        onClick={() => setEditingFsId(isEditing ? null : fs.id)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
                      >
                        {isEditing ? 'Done' : 'Edit Fees'}
                      </button>
                    )}
                  </div>

                  {isEditing && canEditStructures ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-0.5">Tuition</label>
                        <input
                          type="number"
                          value={fs.tuition}
                          onChange={(e) => {
                            const tuition = Math.max(0, Number(e.target.value) || 0);
                            setFeeStructures((prev) =>
                              prev.map((x) => {
                                if (x.id !== fs.id) return x;
                                const next = { ...x, tuition };
                                return { ...next, total: calculateFeeStructureTotal(next) };
                              })
                            );
                          }}
                          className={`w-full px-2 py-1.5 rounded-lg border tabular-nums ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-0.5">Boarding</label>
                        <input
                          type="number"
                          value={fs.boardingFee}
                          onChange={(e) => {
                            const boardingFee = Math.max(0, Number(e.target.value) || 0);
                            setFeeStructures((prev) =>
                              prev.map((x) => {
                                if (x.id !== fs.id) return x;
                                const next = { ...x, boardingFee };
                                return { ...next, total: calculateFeeStructureTotal(next) };
                              })
                            );
                          }}
                          className={`w-full px-2 py-1.5 rounded-lg border tabular-nums ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-0.5">PTA / Dev</label>
                        <input
                          type="number"
                          value={fs.developmentFee}
                          onChange={(e) => {
                            const developmentFee = Math.max(0, Number(e.target.value) || 0);
                            setFeeStructures((prev) =>
                              prev.map((x) => {
                                if (x.id !== fs.id) return x;
                                const next = { ...x, developmentFee };
                                return { ...next, total: calculateFeeStructureTotal(next) };
                              })
                            );
                          }}
                          className={`w-full px-2 py-1.5 rounded-lg border tabular-nums ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-0.5">UNEB Reg</label>
                        <input
                          type="number"
                          value={fs.unebFee || 0}
                          onChange={(e) => {
                            const unebFee = Math.max(0, Number(e.target.value) || 0);
                            setFeeStructures((prev) =>
                              prev.map((x) => {
                                if (x.id !== fs.id) return x;
                                const next = { ...x, unebFee };
                                return { ...next, total: calculateFeeStructureTotal(next) };
                              })
                            );
                          }}
                          className={`w-full px-2 py-1.5 rounded-lg border tabular-nums ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-0.5">Uniform</label>
                        <input
                          type="number"
                          value={fs.uniformFee || 0}
                          onChange={(e) => {
                            const uniformFee = Math.max(0, Number(e.target.value) || 0);
                            setFeeStructures((prev) =>
                              prev.map((x) => {
                                if (x.id !== fs.id) return x;
                                const next = { ...x, uniformFee };
                                return { ...next, total: calculateFeeStructureTotal(next) };
                              })
                            );
                          }}
                          className={`w-full px-2 py-1.5 rounded-lg border tabular-nums ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-0.5">Sickbay / Med</label>
                        <input
                          type="number"
                          value={fs.medicalFee || 0}
                          onChange={(e) => {
                            const medicalFee = Math.max(0, Number(e.target.value) || 0);
                            setFeeStructures((prev) =>
                              prev.map((x) => {
                                if (x.id !== fs.id) return x;
                                const next = { ...x, medicalFee };
                                return { ...next, total: calculateFeeStructureTotal(next) };
                              })
                            );
                          }}
                          className={`w-full px-2 py-1.5 rounded-lg border tabular-nums ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="text-slate-500 tabular-nums leading-relaxed">
                      Tuition: {formatUGX(fs.tuition)} &middot; Boarding: {formatUGX(fs.boardingFee)} &middot; Dev:{' '}
                      {formatUGX(fs.developmentFee)}
                      {(fs.unebFee || 0) > 0 && ` · UNEB: ${formatUGX(fs.unebFee || 0)}`}
                      {(fs.uniformFee || 0) > 0 && ` · Uniform: ${formatUGX(fs.uniformFee || 0)}`}
                      {(fs.medicalFee || 0) > 0 && ` · Medical: ${formatUGX(fs.medicalFee || 0)}`}
                    </div>
                  )}

                  <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    Total: {formatUGX(fs.total)}
                  </div>
                </div>
              );
            })}
          </div>

          {canEditStructures && (
            <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3 text-xs">
              <div className="font-semibold text-sm">Add New Fee Votehead Plan</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={newFsName}
                  onChange={(e) => setNewFsName(e.target.value)}
                  placeholder="Plan Name (e.g. S.4 Candidate Term 3)"
                  className={`lg:col-span-2 px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <select
                  value={newFsLevel}
                  onChange={(e) => setNewFsLevel(e.target.value as FeeStructure['levelGroup'])}
                  className={`px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="Primary">Primary</option>
                  <option value="O-Level">O-Level</option>
                  <option value="A-Level">A-Level</option>
                </select>
                <select
                  value={newFsBoarding}
                  onChange={(e) => setNewFsBoarding(e.target.value as FeeStructure['boardingStatus'])}
                  className={`px-3 py-2 rounded-xl border ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="Day">Day</option>
                  <option value="Boarding">Boarding</option>
                </select>
                <input
                  type="number"
                  value={newFsTuition}
                  onChange={(e) => setNewFsTuition(e.target.value)}
                  placeholder="Tuition UGX"
                  className={`px-3 py-2 rounded-xl border tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="number"
                  value={newFsBoardFee}
                  onChange={(e) => setNewFsBoardFee(e.target.value)}
                  placeholder="Boarding UGX"
                  className={`px-3 py-2 rounded-xl border tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="number"
                  value={newFsDevFee}
                  onChange={(e) => setNewFsDevFee(e.target.value)}
                  placeholder="PTA / Dev UGX"
                  className={`px-3 py-2 rounded-xl border tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="number"
                  value={newFsUnebFee}
                  onChange={(e) => setNewFsUnebFee(e.target.value)}
                  placeholder="UNEB Reg UGX"
                  className={`px-3 py-2 rounded-xl border tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="number"
                  value={newFsUniformFee}
                  onChange={(e) => setNewFsUniformFee(e.target.value)}
                  placeholder="Uniform UGX"
                  className={`px-3 py-2 rounded-xl border tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="number"
                  value={newFsMedicalFee}
                  onChange={(e) => setNewFsMedicalFee(e.target.value)}
                  placeholder="Sickbay / Medical UGX"
                  className={`px-3 py-2 rounded-xl border tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newFsName.trim()) return;
                    const draft = {
                      tuition: Number(newFsTuition) || 0,
                      boardingFee: Number(newFsBoardFee) || 0,
                      developmentFee: Number(newFsDevFee) || 0,
                      unebFee: Number(newFsUnebFee) || 0,
                      uniformFee: Number(newFsUniformFee) || 0,
                      medicalFee: Number(newFsMedicalFee) || 0,
                    };
                    const total = calculateFeeStructureTotal(draft);
                    setFeeStructures((prev) => [
                      ...prev,
                      {
                        id: `fs-${Date.now()}`,
                        name: newFsName.trim(),
                        levelGroup: newFsLevel,
                        boardingStatus: newFsBoarding,
                        ...draft,
                        total,
                      },
                    ]);
                    onAddAudit('Fee structure added', `${newFsName.trim()} · ${formatUGX(total)}`, 'Finance');
                    setNewFsName('');
                    onToast('Added new term fee structure');
                  }}
                  className="lg:col-span-2 px-3 py-2 rounded-xl bg-emerald-600 text-white font-semibold"
                >
                  + Add Itemized Fee Plan
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PAYROLL & CASHBOOK (Unified for Bursar; both also directly routable) */}
      {(subTab === 'payroll' || subTab === 'cashbook') && (
        <div className="space-y-6">
          {(subTab === 'payroll' || isBursar) && (
            <div
              className={`rounded-2xl border p-5 space-y-4 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-base">Staff Payroll &amp; Printable Payslips</h3>
                  <p className="text-xs text-slate-500">
                    Includes automatic 5% NSSF &amp; Uganda PAYE calculation
                  </p>
                </div>
                {(isBursar || isHR) && (
                  <button
                    type="button"
                    onClick={handleGenerateDecemberPayroll}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                  >
                    + Generate December 2026 Payslips
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 pr-3">Staff Member</th>
                      <th className="py-2 pr-3">Month</th>
                      <th className="py-2 pr-3 text-right">Basic + Allow.</th>
                      <th className="py-2 pr-3 text-right">NSSF (5%)</th>
                      <th className="py-2 pr-3 text-right">PAYE</th>
                      <th className="py-2 pr-3 text-right">Net Pay</th>
                      <th className="py-2 text-right">Payslip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                    {payslips.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3 font-medium">
                          {p.staffName} <span className="text-xs text-slate-400">({p.department})</span>
                        </td>
                        <td className="py-2.5 pr-3">
                          {p.month} {p.year}
                        </td>
                        <td className="py-2.5 pr-3 text-right">{formatUGX(p.basicSalary + p.allowances)}</td>
                        <td className="py-2.5 pr-3 text-right text-slate-500">{formatUGX(p.nssfDeduction)}</td>
                        <td className="py-2.5 pr-3 text-right text-slate-500">{formatUGX(p.payeeTax)}</td>
                        <td className="py-2.5 pr-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {formatUGX(p.netSalary)}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setPrintablePayslip(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Payslip
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(subTab === 'cashbook' || isBursar) && (
            <div
              className={`rounded-2xl border p-5 space-y-4 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-base">School Daily Cashbook</h3>
                <button
                  type="button"
                  onClick={exportCashbookCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Cashbook CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Reference</th>
                      <th className="py-2 pr-3">Description</th>
                      <th className="py-2 pr-3 text-right">Money In</th>
                      <th className="py-2 text-right">Money Out</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                    {fees.map((f) => (
                      <tr key={f.id}>
                        <td className="py-2 pr-3">{formatDateDMY(f.date)}</td>
                        <td className="py-2 pr-3 font-mono">{f.receiptNo}</td>
                        <td className="py-2 pr-3">Fee from {f.studentName} ({f.paymentMethod})</td>
                        <td className="py-2 pr-3 text-right font-semibold text-emerald-600">{formatUGX(f.amount)}</td>
                        <td className="py-2 text-right">—</td>
                      </tr>
                    ))}
                    {expenses.map((e) => (
                      <tr key={e.id}>
                        <td className="py-2 pr-3">{formatDateDMY(e.date)}</td>
                        <td className="py-2 pr-3 font-mono">{e.voucherNo}</td>
                        <td className="py-2 pr-3">{e.title} ({e.category})</td>
                        <td className="py-2 pr-3 text-right">—</td>
                        <td className="py-2 text-right font-semibold text-rose-500">{formatUGX(e.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Printable Fee Receipt Modal */}
      {printableReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div
            className={`print-area w-full max-w-md rounded-2xl border p-6 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xl'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <div className="text-xs font-bold uppercase text-emerald-600">{settings.schoolName}</div>
                <h4 className="font-bold text-lg">Official Fee Receipt</h4>
              </div>
              <button type="button" onClick={() => setPrintableReceipt(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-500">Receipt No:</span>
                <strong className="font-mono">{printableReceipt.receiptNo}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Student:</span>
                <strong>{printableReceipt.studentName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SchoolPay PRN:</span>
                <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                  {students.find((s) => s.id === printableReceipt.studentId)?.schoolPayCode ||
                    generateSchoolPayCode(
                      settings.schoolCode,
                      students.find((s) => s.id === printableReceipt.studentId)?.admissionNo ||
                        printableReceipt.studentId
                    )}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date Paid:</span>
                <strong>{formatDateDMY(printableReceipt.date)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Channel:</span>
                <strong>
                  {printableReceipt.paymentMethod} ({printableReceipt.referenceNo})
                </strong>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-base">
                <span className="font-semibold">Amount Paid:</span>
                <strong className="text-emerald-600">{formatUGX(printableReceipt.amount)}</strong>
              </div>
              {settings.receiptFooterNote && (
                <p className="text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {settings.receiptFooterNote}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
          </div>
        </div>
      )}

      {/* Printable Payslip Modal */}
      {printablePayslip && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div
            className={`print-area w-full max-w-md rounded-2xl border p-6 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xl'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <div className="text-xs font-bold uppercase text-emerald-600">{settings.schoolName}</div>
                <h4 className="font-bold text-lg">
                  Staff Payslip ({printablePayslip.month} {printablePayslip.year})
                </h4>
              </div>
              <button type="button" onClick={() => setPrintablePayslip(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-500">Employee:</span>
                <strong>{printablePayslip.staffName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Department:</span>
                <strong>{printablePayslip.department}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Basic Salary:</span>
                <span>{formatUGX(printablePayslip.basicSalary)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Allowances:</span>
                <span>{formatUGX(printablePayslip.allowances)}</span>
              </div>
              <div className="flex justify-between text-rose-500">
                <span>NSSF (5%):</span>
                <span>-{formatUGX(printablePayslip.nssfDeduction)}</span>
              </div>
              <div className="flex justify-between text-rose-500">
                <span>PAYE Tax:</span>
                <span>-{formatUGX(printablePayslip.payeeTax)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-base">
                <span className="font-semibold">Net Pay:</span>
                <strong className="text-emerald-600">{formatUGX(printablePayslip.netSalary)}</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Print Payslip
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
