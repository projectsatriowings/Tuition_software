import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/useAuth';
import { getRoleTheme } from '../utils/roleTheme';
import {
  Banknote,
  Calendar,
  Users,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Printer,
  Download,
  Plus,
  RefreshCw,
  Search,
  Filter,
  CreditCard,
  FileSpreadsheet,
  Settings,
  Layers,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Trash2,
  Edit2,
  Eye,
  ArrowRight,
  FileText,
  Sparkles,
} from 'lucide-react';

export const PayrollManagement: React.FC = () => {
  const { user, activeInstitute } = useAuth();
  const theme = getRoleTheme(user?.role);

  // Active Tab: 'overview' | 'salary_setup' | 'structures' | 'settings'
  const [activeTab, setActiveTab] = useState<'overview' | 'salary_setup' | 'structures' | 'settings'>('overview');

  // Month & Year Selector (defaults to current month)
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);

  // Overview / Dashboard State
  const [dashboardLoading, setDashboardLoading] = useState<boolean>(true);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING' | 'PARTIALLY_PAID'>('ALL');
  const [staffSearch, setStaffSearch] = useState<string>('');
  const [staffSetupFilter, setStaffSetupFilter] = useState<'ALL' | 'CONFIGURED' | 'UNCONFIGURED'>('ALL');
  const [simCtc, setSimCtc] = useState<number>(30000);
  const [simAbsences, setSimAbsences] = useState<number>(1);
  const [simHalfDays, setSimHalfDays] = useState<number>(1);
  const [simLates, setSimLates] = useState<number>(4);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Calculation & Run Processing State
  const [processingRun, setProcessingRun] = useState<boolean>(false);
  const [approvingRun, setApprovingRun] = useState<boolean>(false);
  const [ignoreMissingAttendance, setIgnoreMissingAttendance] = useState<boolean>(true);

  // Modals
  const [selectedRecordForDetails, setSelectedRecordForDetails] = useState<any | null>(null);
  const [selectedRecordForPayment, setSelectedRecordForPayment] = useState<any | null>(null);
  const [selectedRecordForAdjustment, setSelectedRecordForAdjustment] = useState<any | null>(null);
  const [selectedPayslipData, setSelectedPayslipData] = useState<any | null>(null);

  // Staff Salary Setup State
  const [staffSalaries, setStaffSalaries] = useState<any[]>([]);
  const [loadingStaffSalaries, setLoadingStaffSalaries] = useState<boolean>(false);
  const [selectedStaffForSalary, setSelectedStaffForSalary] = useState<any | null>(null);
  const [salaryHistory, setSalaryHistory] = useState<any[]>([]);
  const [viewingHistoryStaff, setViewingHistoryStaff] = useState<any | null>(null);

  // Structures State
  const [structures, setStructures] = useState<any[]>([]);
  const [loadingStructures, setLoadingStructures] = useState<boolean>(false);
  const [showStructureModal, setShowStructureModal] = useState<boolean>(false);
  const [editingStructure, setEditingStructure] = useState<any | null>(null);
  const [structName, setStructName] = useState<string>('');
  const [structDesc, setStructDesc] = useState<string>('');
  const [structIsDefault, setStructIsDefault] = useState<boolean>(false);
  const [structComponents, setStructComponents] = useState<Array<{
    name: string;
    type: 'EARNING' | 'DEDUCTION';
    calculationType: 'FLAT' | 'PERCENTAGE_OF_BASIC' | 'PERCENTAGE_OF_GROSS';
    amountOrPercent: number;
    isTaxable?: boolean;
    isStatutory?: boolean;
  }>>([]);
  const [savingStructure, setSavingStructure] = useState<boolean>(false);
  const [deletingStructureId, setDeletingStructureId] = useState<string | null>(null);

  // Settings / Policy State
  const [policy, setPolicy] = useState<any>(null);
  const [loadingPolicy, setLoadingPolicy] = useState<boolean>(false);
  const [savingPolicy, setSavingPolicy] = useState<boolean>(false);

  // Payment Form State
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('BANK_TRANSFER');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');
  const [recordingPayment, setRecordingPayment] = useState<boolean>(false);

  // Adjustment Form State
  const [adjType, setAdjType] = useState<'EARNING' | 'DEDUCTION'>('EARNING');
  const [adjTitle, setAdjTitle] = useState<string>('');
  const [adjAmount, setAdjAmount] = useState<string>('');
  const [adjReason, setAdjReason] = useState<string>('');
  const [savingAdjustment, setSavingAdjustment] = useState<boolean>(false);

  // Salary Setup Form State
  const [salaryBaseAmount, setSalaryBaseAmount] = useState<string>('');
  const [salaryStructureId, setSalaryStructureId] = useState<string>('');
  const [salaryEffectiveDate, setSalaryEffectiveDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [salaryNotes, setSalaryNotes] = useState<string>('');
  const [savingSalary, setSavingSalary] = useState<boolean>(false);

  // Currency Formatter
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const getMonthName = (m: number) => {
    const names = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    return names[m - 1] || `Month ${m}`;
  };

  // 1. Fetch Dashboard / Monthly Run
  const loadDashboard = async () => {
    try {
      setDashboardLoading(true);
      const res = await apiFetch(`/payroll/dashboard?year=${selectedYear}&month=${selectedMonth}`);
      if (res.success && res.data) {
        setDashboardData(res.data);
      }
    } catch (err: any) {
      console.error('[loadDashboard error]', err);
    } finally {
      setDashboardLoading(false);
    }
  };

  // 2. Fetch Staff Salaries
  const loadStaffSalaries = async () => {
    try {
      setLoadingStaffSalaries(true);
      const res = await apiFetch('/payroll/staff-salaries');
      if (res.success && res.data?.staffSalaries) {
        setStaffSalaries(res.data.staffSalaries);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStaffSalaries(false);
    }
  };

  // 3. Fetch Structures
  const loadStructures = async () => {
    try {
      setLoadingStructures(true);
      const res = await apiFetch('/payroll/structures');
      if (res.success && res.data?.structures) {
        setStructures(res.data.structures);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStructures(false);
    }
  };

  // Populate Structure Modal
  useEffect(() => {
    if (showStructureModal) {
      if (editingStructure) {
        setStructName(editingStructure.name || '');
        setStructDesc(editingStructure.description || '');
        setStructIsDefault(editingStructure.isDefault || false);
        setStructComponents(
          (editingStructure.components || []).map((c: any) => ({
            name: c.name,
            type: c.type,
            calculationType: c.calculationType,
            amountOrPercent: c.amountOrPercent,
            isTaxable: c.isTaxable,
            isStatutory: c.isStatutory,
          }))
        );
      } else {
        setStructName('');
        setStructDesc('');
        setStructIsDefault(false);
        setStructComponents([
          { name: 'Basic Pay', type: 'EARNING', calculationType: 'PERCENTAGE_OF_GROSS', amountOrPercent: 50, isTaxable: true, isStatutory: false },
          { name: 'House Rent Allowance (HRA)', type: 'EARNING', calculationType: 'PERCENTAGE_OF_BASIC', amountOrPercent: 40, isTaxable: true, isStatutory: false },
          { name: 'Special Allowance', type: 'EARNING', calculationType: 'PERCENTAGE_OF_GROSS', amountOrPercent: 30, isTaxable: true, isStatutory: false },
          { name: 'Provident Fund (PF)', type: 'DEDUCTION', calculationType: 'PERCENTAGE_OF_BASIC', amountOrPercent: 12, isTaxable: false, isStatutory: true },
        ]);
      }
    }
  }, [showStructureModal, editingStructure]);

  // Save Salary Structure (Create or Update)
  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!structName.trim()) {
      alert('Please enter a structure name');
      return;
    }
    if (structComponents.length === 0) {
      alert('Please add at least one salary component');
      return;
    }

    try {
      setSavingStructure(true);
      const payload = {
        name: structName.trim(),
        description: structDesc.trim() || undefined,
        isDefault: structIsDefault,
        components: structComponents.map((c, idx) => ({
          name: c.name.trim(),
          type: c.type,
          calculationType: c.calculationType,
          amountOrPercent: Number(compToAmount(c.amountOrPercent)),
          isTaxable: c.isTaxable ?? true,
          isStatutory: c.isStatutory ?? false,
          displayOrder: idx + 1,
        })),
      };

      const endpoint = editingStructure
        ? `/payroll/structures/${editingStructure.id}`
        : '/payroll/structures';
      const method = editingStructure ? 'PUT' : 'POST';

      const res = await apiFetch(endpoint, {
        method,
        body: JSON.stringify(payload),
      });

      if (res.success) {
        setShowStructureModal(false);
        setActionSuccess(editingStructure ? 'Salary structure updated successfully!' : 'Salary structure created successfully!');
        await loadStructures();
      } else {
        alert(res.error || 'Failed to save salary structure');
      }
    } catch (err: any) {
      alert(err.message || 'Error saving salary structure');
    } finally {
      setSavingStructure(false);
    }
  };

  const compToAmount = (val: any) => {
    const num = parseFloat(val);
    return isNaN(num) ? 0 : num;
  };

  // Delete Salary Structure
  const handleDeleteStructure = async (structureId: string) => {
    if (!window.confirm('Are you sure you want to delete this salary structure? Existing assignments may need updating.')) return;
    try {
      setDeletingStructureId(structureId);
      const res = await apiFetch(`/payroll/structures/${structureId}`, {
        method: 'DELETE',
      });
      if (res.success) {
        setActionSuccess('Salary structure deleted');
        await loadStructures();
      } else {
        alert(res.error || 'Failed to delete structure');
      }
    } catch (err: any) {
      alert(err.message || 'Error deleting structure');
    } finally {
      setDeletingStructureId(null);
    }
  };

  // 4. Fetch Policy Settings
  const loadPolicy = async () => {
    try {
      setLoadingPolicy(true);
      const res = await apiFetch('/payroll/policy');
      if (res.success && res.data?.policy) {
        setPolicy(res.data.policy);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPolicy(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    if (activeTab === 'salary_setup') loadStaffSalaries();
    if (activeTab === 'structures') loadStructures();
    if (activeTab === 'settings') loadPolicy();
  }, [activeTab]);

  // Generate / Recalculate Payroll
  const handleProcessPayroll = async (overrideIgnoreMissing?: boolean) => {
    const useIgnoreMissing =
      typeof overrideIgnoreMissing === 'boolean' ? overrideIgnoreMissing : ignoreMissingAttendance;
    try {
      setProcessingRun(true);
      setActionSuccess(null);
      setActionError(null);

      const canForceUnlock =
        (dashboardData?.records || []).length === 0 || Number(dashboardData?.metrics?.totalPaid || 0) === 0;

      const res = await apiFetch('/payroll/runs/generate', {
        method: 'POST',
        body: JSON.stringify({
          year: selectedYear,
          month: selectedMonth,
          forceUnlock: canForceUnlock,
          ignoreMissingAttendance: useIgnoreMissing,
        }),
      });

      if (res.success) {
        setActionSuccess(
          `Payroll calculated for ${getMonthName(selectedMonth)} ${selectedYear}${
            useIgnoreMissing ? ' (Full Salary mode — unmarked attendance days ignored)' : ''
          }!`
        );
        await loadDashboard();
      } else {
        setActionError(res.error || 'Failed to calculate payroll');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error processing payroll');
    } finally {
      setProcessingRun(false);
    }
  };

  // Approve Payroll Run
  const handleApprovePayroll = async () => {
    if (!dashboardData?.metrics?.runId) return;
    if (!window.confirm(`Are you sure you want to approve and finalize payroll for ${getMonthName(selectedMonth)} ${selectedYear}? Once approved, payslips will be generated and figures are locked.`)) {
      return;
    }

    try {
      setApprovingRun(true);
      setActionSuccess(null);
      setActionError(null);

      const res = await apiFetch(`/payroll/runs/${dashboardData.metrics.runId}/approve`, {
        method: 'POST',
      });

      if (res.success) {
        setActionSuccess('Payroll successfully approved! Immutable payslips generated for all staff.');
        await loadDashboard();
      } else {
        setActionError(res.error || 'Failed to approve payroll');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error approving payroll');
    } finally {
      setApprovingRun(false);
    }
  };

  // Save Salary Assignment
  const handleSaveSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaffForSalary) return;
    try {
      setSavingSalary(true);
      const res = await apiFetch('/payroll/staff-salaries', {
        method: 'POST',
        body: JSON.stringify({
          staffId: selectedStaffForSalary.staffId,
          baseMonthlySalary: parseFloat(salaryBaseAmount),
          structureId: salaryStructureId || null,
          effectiveFrom: salaryEffectiveDate,
          notes: salaryNotes || null,
        }),
      });

      if (res.success) {
        setSelectedStaffForSalary(null);
        await loadStaffSalaries();
        setActionSuccess('Staff salary configuration updated successfully.');
      } else {
        alert(res.error || 'Failed to assign salary');
      }
    } catch (err: any) {
      alert(err.message || 'Error assigning salary');
    } finally {
      setSavingSalary(false);
    }
  };

  // Record Payment
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecordForPayment) return;
    try {
      setRecordingPayment(true);
      const res = await apiFetch(`/payroll/records/${selectedRecordForPayment.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          amount: parseFloat(paymentAmount),
          paymentMethod,
          transactionReference: paymentRef || null,
          notes: paymentNotes || null,
        }),
      });

      if (res.success) {
        setSelectedRecordForPayment(null);
        await loadDashboard();
        setActionSuccess('Salary payment recorded successfully.');
      } else {
        alert(res.error || 'Failed to record payment');
      }
    } catch (err: any) {
      alert(err.message || 'Error recording payment');
    } finally {
      setRecordingPayment(false);
    }
  };

  // Add Adjustment
  const handleAddAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecordForAdjustment) return;
    try {
      setSavingAdjustment(true);
      const res = await apiFetch(`/payroll/records/${selectedRecordForAdjustment.id}/adjustments`, {
        method: 'POST',
        body: JSON.stringify({
          type: adjType,
          title: adjTitle,
          amount: parseFloat(adjAmount),
          reason: adjReason,
        }),
      });

      if (res.success) {
        setSelectedRecordForAdjustment(null);
        await loadDashboard();
        setActionSuccess('Manual payroll adjustment applied and logged.');
      } else {
        alert(res.error || 'Failed to add adjustment');
      }
    } catch (err: any) {
      alert(err.message || 'Error adding adjustment');
    } finally {
      setSavingAdjustment(false);
    }
  };

  // Open Payslip Modal
  const handleOpenPayslip = async (recordId: string) => {
    try {
      const res = await apiFetch(`/payroll/payslips/${recordId}`);
      if (res.success && res.data?.payslip) {
        setSelectedPayslipData(res.data.payslip);
      } else {
        alert('Payslip not available. Ensure the payroll run has been approved first.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to load payslip');
    }
  };

  // Month Stepper Helpers
  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const handleExportPayrollCsv = () => {
    if (filteredRecords.length === 0) return;
    const headers = ['Staff Name', 'Employee Code', 'Designation', 'Department', 'Worked Days', 'Gross Pay', 'Deductions', 'Net Payable', 'Paid', 'Status'];
    const escape = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredRecords.map((r: any) => [
      r.staffName || '',
      r.employeeCode || 'N/A',
      r.designation || 'Staff',
      r.department || 'General',
      r.workedDays ?? 0,
      Number(r.grossPay || 0).toFixed(2),
      Number(r.totalDeductions || 0).toFixed(2),
      Number(r.netPayable || 0).toFixed(2),
      Number(r.amountPaid || 0).toFixed(2),
      r.paymentStatus || 'PENDING',
    ]);
    const csv = [headers.map(escape).join(','), ...rows.map((row: any[]) => row.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `payroll-${selectedYear}-${String(selectedMonth).padStart(2, '0')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Filtered records
  const filteredRecords = (dashboardData?.records || []).filter((r: any) => {
    const effPayStatus = r.paymentStatus || 'UNPAID';
    if (paymentStatusFilter === 'PENDING') {
      if (effPayStatus !== 'UNPAID' && effPayStatus !== 'PENDING') return false;
    } else if (paymentStatusFilter !== 'ALL' && effPayStatus !== paymentStatusFilter) {
      return false;
    }
    const q = searchQuery.toLowerCase();
    return (
      r.staffName?.toLowerCase().includes(q) ||
      r.employeeCode?.toLowerCase().includes(q) ||
      r.designation?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Dark Executive Payroll Command Header */}
      <div className={`rounded-3xl bg-gradient-to-r ${theme.darkBgGradient} p-6 text-white shadow-lg overflow-hidden`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/15 text-blue-100 border border-white/20 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-300" /> Payroll Command Center
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                  dashboardData?.metrics?.runStatus === 'APPROVED' || dashboardData?.metrics?.runStatus === 'PAID'
                    ? 'bg-emerald-400/20 text-emerald-200 border-emerald-300/30'
                    : dashboardData?.metrics?.runStatus === 'CALCULATED'
                    ? 'bg-sky-400/20 text-sky-200 border-sky-300/30'
                    : 'bg-white/10 text-slate-200 border-white/20'
                }`}
              >
                {dashboardData?.metrics?.runStatus || 'NOT GENERATED'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2.5">
              <Banknote className="w-7 h-7 text-emerald-300" /> Staff Payroll Management
            </h1>
            <p className="text-xs sm:text-sm text-slate-200/90">
              Attendance-integrated monthly salary calculations, statutory deductions, disbursements, and verified payslips.
            </p>
          </div>

          {/* Month & Year Stepper Controls */}
          <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm p-1.5 rounded-2xl border border-white/20 self-start lg:self-auto">
            <button
              type="button"
              onClick={handlePrevMonth}
              title="Previous Month"
              className="p-2 rounded-xl hover:bg-white/15 text-white transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
              className="bg-white/15 border border-white/20 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none cursor-pointer [&>option]:text-slate-900"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {getMonthName(m)}
                </option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
              className="bg-white/15 border border-white/20 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none cursor-pointer [&>option]:text-slate-900"
            >
              {[2025, 2026, 2027, 2028].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleNextMonth}
              title="Next Month"
              className="p-2 rounded-xl hover:bg-white/15 text-white transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Integrated Segmented Navigation Tabs */}
        <div className="mt-6 pt-4 border-t border-white/15 flex items-center gap-2 overflow-x-auto text-xs font-bold">
          {[
            { id: 'overview', label: 'Monthly Register & Overview', icon: Calendar },
            { id: 'salary_setup', label: 'Staff Salary Setup', icon: Users },
            { id: 'structures', label: 'Salary Structures', icon: Layers },
            { id: 'settings', label: 'Payroll Policy Settings', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-md'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Alerts */}
      {actionSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {actionError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="text-rose-700 hover:text-rose-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: OVERVIEW & MONTHLY REGISTER */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Staff Salary Setup Readiness Alert */}
          {!dashboardLoading &&
            (dashboardData?.metrics?.totalActiveStaff || 0) > (dashboardData?.metrics?.configuredSalariesCount || 0) && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-amber-950">
                      {(dashboardData?.metrics?.totalActiveStaff || 0) - (dashboardData?.metrics?.configuredSalariesCount || 0)} active staff member
                      {(dashboardData?.metrics?.totalActiveStaff || 0) - (dashboardData?.metrics?.configuredSalariesCount || 0) === 1 ? ' has' : 's have'} no salary configured yet
                    </h4>
                    <p className="text-xs text-amber-800">
                      Assign a salary structure or monthly package before calculating payroll for {getMonthName(selectedMonth)} {selectedYear}.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('salary_setup')}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 self-start sm:self-auto shrink-0 cursor-pointer"
                >
                  Configure Salaries <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

          {/* KPI Summary Cards with Accent Borders */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 border-l-4 border-l-indigo-500 shadow-sm">
              <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">Active Staff</span>
              <span className="text-xl font-black text-slate-900 block mt-1">
                {dashboardData?.metrics?.totalActiveStaff || 0}
              </span>
              <span className="text-[11px] font-semibold text-indigo-700 mt-0.5 block">
                {dashboardData?.metrics?.configuredSalariesCount || 0} configured
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 border-l-4 border-l-slate-700 shadow-sm">
              <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">Gross CTC</span>
              <span className="text-xl font-black text-slate-900 block mt-1">
                {formatCurrency(dashboardData?.metrics?.totalGross || 0)}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">Pre-deduction</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-emerald-200 border-l-4 border-l-emerald-500 shadow-sm">
              <span className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider block">Net Payable</span>
              <span className="text-xl font-black text-emerald-700 block mt-1">
                {formatCurrency(dashboardData?.metrics?.totalNetPayable || 0)}
              </span>
              <span className="text-[11px] text-emerald-700 mt-0.5 block">Actual disbursements</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-sky-200 border-l-4 border-l-sky-500 shadow-sm">
              <span className="text-[10px] font-extrabold text-sky-800 uppercase tracking-wider block">Amount Paid</span>
              <span className="text-xl font-black text-sky-700 block mt-1">
                {formatCurrency(dashboardData?.metrics?.totalPaid || 0)}
              </span>
              <span className="text-[11px] text-sky-700 mt-0.5 block">Settled to staff</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 shadow-sm">
              <span className="text-[10px] font-extrabold text-amber-800 uppercase tracking-wider block">Pending Balance</span>
              <span className="text-xl font-black text-amber-700 block mt-1">
                {formatCurrency(dashboardData?.metrics?.totalPending || 0)}
              </span>
              <span className="text-[11px] text-amber-700 mt-0.5 block">Awaiting payment</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">Run Status</span>
              <span
                className={`text-[11px] font-extrabold uppercase tracking-wider inline-block px-2.5 py-1 rounded-full mt-2 w-fit ${
                  dashboardData?.metrics?.runStatus === 'APPROVED' || dashboardData?.metrics?.runStatus === 'PAID'
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    : dashboardData?.metrics?.runStatus === 'CALCULATED'
                    ? 'bg-sky-100 text-sky-900 border border-sky-300'
                    : 'bg-slate-100 text-slate-700 border border-slate-300'
                }`}
              >
                {dashboardData?.metrics?.runStatus || 'NOT GENERATED'}
              </span>
            </div>
          </div>

          {/* Action & Filter Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search staff, code, or designation..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Attendance Calculation Mode Toggle */}
                <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setIgnoreMissingAttendance(false)}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      !ignoreMissingAttendance ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Deducts salary for unmarked attendance days"
                  >
                    Attendance-Based
                  </button>
                  <button
                    type="button"
                    onClick={() => setIgnoreMissingAttendance(true)}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      ignoreMissingAttendance ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Pays full monthly salary even if attendance was not marked in portal"
                  >
                    Full Salary (Skip Unmarked)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleProcessPayroll()}
                  disabled={processingRun}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 shadow-xs transition disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${processingRun ? 'animate-spin' : ''}`} />
                  <span>{processingRun ? 'Calculating...' : 'Calculate Monthly Payroll'}</span>
                </button>

                {dashboardData?.metrics?.runStatus === 'CALCULATED' && (
                  <button
                    type="button"
                    onClick={handleApprovePayroll}
                    disabled={approvingRun}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 text-white text-xs font-bold rounded-xl hover:bg-emerald-800 shadow-xs transition disabled:opacity-50 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{approvingRun ? 'Approving...' : 'Approve & Lock Run'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleExportPayrollCsv}
                  disabled={filteredRecords.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-xs font-bold rounded-xl transition disabled:opacity-40 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Payment Status Filter Pills */}
            <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
              {[
                { value: 'ALL', label: 'All Staff' },
                { value: 'PAID', label: 'Paid' },
                { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
                { value: 'PENDING', label: 'Pending' },
              ].map((pill) => (
                <button
                  key={pill.value}
                  type="button"
                  onClick={() => setPaymentStatusFilter(pill.value as any)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                    paymentStatusFilter === pill.value
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Unmarked Attendance Explanation & 1-Click Fix Banner */}
          {!dashboardLoading &&
            (dashboardData?.records || []).some((r: any) => Number(r.missingAttendanceDays || 0) > 0 && Number(r.workedDays || 0) === 0) && (
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                    <HelpCircle className="w-5 h-5" />
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="text-xs sm:text-sm font-extrabold text-sky-950">
                      High deductions because staff attendance wasn&apos;t marked in the portal
                    </h4>
                    <p className="text-xs text-sky-900">
                      Unmarked working days are automatically deducted in <strong>Attendance-Based</strong> mode. If attendance tracking was missed for {getMonthName(selectedMonth)} {selectedYear}, recalculate using <strong>Full Salary (Skip Unmarked)</strong> to pay full salary minus statutory deductions (like PF).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={processingRun}
                  onClick={() => {
                    setIgnoreMissingAttendance(true);
                    handleProcessPayroll(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold shadow-xs shrink-0 self-start lg:self-auto cursor-pointer disabled:opacity-50"
                >
                  {processingRun ? 'Recalculating...' : 'Recalculate Full Salary (Skip Unmarked)'}
                </button>
              </div>
            )}

          {/* Payroll Register Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto min-h-[360px]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-[#FAF8F5] uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4 font-bold">Staff Member</th>
                    <th className="py-3 px-3 font-bold">Designation</th>
                    <th className="py-3 px-3 font-bold text-center">Attendance</th>
                    <th className="py-3 px-3 font-bold text-right">Gross Pay</th>
                    <th className="py-3 px-3 font-bold text-right">Deductions</th>
                    <th className="py-3 px-3 font-bold text-right">Net Payable</th>
                    <th className="py-3 px-3 font-bold text-center">Payment</th>
                    <th className="py-3 px-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dashboardLoading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        <div className="inline-block w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                        <div>Loading monthly payroll register...</div>
                      </td>
                    </tr>
                  ) : filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        <div className="max-w-md mx-auto space-y-3">
                          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center">
                            <Banknote className="w-6 h-6" />
                          </div>
                          <div className="font-extrabold text-sm text-slate-900">
                            No Payroll Records For {getMonthName(selectedMonth)} {selectedYear}
                          </div>
                          <p className="text-xs text-slate-500">
                            Ensure staff salaries are configured, then click <strong>&quot;Calculate Monthly Payroll&quot;</strong> to aggregate attendance and compute payouts.
                          </p>
                          <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setActiveTab('salary_setup')}
                              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                            >
                              1. Staff Salary Setup
                            </button>
                            <button
                              type="button"
                              onClick={() => handleProcessPayroll()}
                              disabled={processingRun}
                              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                            >
                              2. {processingRun ? 'Calculating...' : 'Calculate Monthly Payroll'}
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((r: any) => {
                      const isApproved = ['APPROVED', 'PAID', 'PARTIALLY_PAID'].includes(dashboardData?.metrics?.runStatus);
                      return (
                        <tr key={r.id} className="hover:bg-[#FAF8F5] transition">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 text-sm">{r.staffName}</div>
                            <div className="font-mono text-[11px] text-slate-500">{r.employeeCode || 'N/A'}</div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="font-medium text-slate-900 block">{r.designation || 'Staff'}</span>
                            <span className="text-[11px] text-slate-400">{r.department || 'General'}</span>
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <div className="inline-flex items-center gap-1 font-semibold text-[11px]">
                              <span className="text-emerald-800">{r.workedDays}d worked</span>
                              {r.wfhDays > 0 && <span className="text-cyan-800 text-[10px]">({r.wfhDays} WFH)</span>}
                            </div>
                            {Number(r.missingAttendanceDays || 0) > 0 && (
                              <div className="text-[10px] text-rose-700 font-semibold">{r.missingAttendanceDays}d unmarked</div>
                            )}
                            {r.lateDays > 0 && (
                              <div className="text-[10px] text-amber-800 font-medium">{r.lateDays} late</div>
                            )}
                          </td>
                          <td className="py-3.5 px-3 text-right font-semibold text-slate-900">
                            {formatCurrency(r.grossPay)}
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <span className="font-bold text-rose-700 block">
                              {r.totalDeductions > 0 ? `-${formatCurrency(r.totalDeductions)}` : '₹0'}
                            </span>
                            {Array.isArray(r.calculationBreakdownJson?.deductions) &&
                              r.calculationBreakdownJson.deductions.length > 0 && (
                                <span className="text-[10px] text-slate-500 block max-w-[190px] ml-auto truncate" title={r.calculationBreakdownJson.deductions.map((d: any) => `${d.name}: -₹${d.amount}`).join(', ')}>
                                  {r.calculationBreakdownJson.deductions
                                    .map((d: any) => `${d.type === 'ATTENDANCE_ABSENCE' ? 'Unmarked Days' : d.name.split('(')[0].trim()}: ₹${Math.round(d.amount)}`)
                                    .join(' + ')}
                                </span>
                              )}
                          </td>
                          <td className="py-3.5 px-3 text-right font-black text-sm text-emerald-800">
                            {formatCurrency(r.netPayable)}
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                r.paymentStatus === 'PAID'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : r.paymentStatus === 'PARTIAL'
                                  ? 'bg-sky-100 text-sky-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {r.paymentStatus}
                            </span>
                            {r.paidAmount > 0 && r.paymentStatus !== 'PAID' && (
                              <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                                Paid: {formatCurrency(r.paidAmount)}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => setSelectedRecordForDetails(r)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
                                title="View Calculation Breakdown"
                              >
                                <Eye className="w-3.5 h-3.5" /> Breakdown
                              </button>

                              {dashboardData?.metrics?.runStatus !== 'PAID' && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedRecordForAdjustment(r)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-bold transition cursor-pointer"
                                  title="Manual Bonus or Deduction Adjustment"
                                >
                                  <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Adjust
                                </button>
                              )}

                              {r.paymentStatus !== 'PAID' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedRecordForPayment(r);
                                    setPaymentAmount(String(r.pendingAmount ?? r.netPayable));
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer"
                                  title="Record Salary Payment"
                                >
                                  <CreditCard className="w-3.5 h-3.5" /> Pay Salary
                                </button>
                              )}

                              {isApproved && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenPayslip(r.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-blue-700 bg-blue-50 hover:bg-blue-600 hover:text-white rounded-xl border border-blue-200 text-xs font-bold transition cursor-pointer"
                                  title="Print Payslip"
                                >
                                  <Printer className="w-3.5 h-3.5" /> Payslip
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: STAFF SALARY SETUP (COMPENSATION DIRECTORY) */}
      {/* ========================================================================= */}
      {activeTab === 'salary_setup' && (() => {
        const configuredCount = staffSalaries.filter((s) => s.hasSalarySetup).length;
        const unconfiguredCount = staffSalaries.length - configuredCount;
        const totalMonthlyBase = staffSalaries.reduce((acc, s) => acc + Number(s.assignment?.baseMonthlySalary || 0), 0);
        const filteredStaff = staffSalaries.filter((s) => {
          if (staffSetupFilter === 'CONFIGURED' && !s.hasSalarySetup) return false;
          if (staffSetupFilter === 'UNCONFIGURED' && s.hasSalarySetup) return false;
          if (!staffSearch) return true;
          const q = staffSearch.toLowerCase();
          return (
            s.fullName?.toLowerCase().includes(q) ||
            s.employeeCode?.toLowerCase().includes(q) ||
            s.designation?.toLowerCase().includes(q)
          );
        });

        return (
          <div className="space-y-4">
            {/* Compensation Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 border-l-4 border-l-indigo-500 shadow-sm">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">Total Staff</span>
                <span className="text-xl font-black text-slate-900 block mt-0.5">{staffSalaries.length}</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-emerald-200 border-l-4 border-l-emerald-500 shadow-sm">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 block">Configured</span>
                <span className="text-xl font-black text-emerald-700 block mt-0.5">{configuredCount}</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 shadow-sm">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 block">Pending Setup</span>
                <span className="text-xl font-black text-amber-700 block mt-0.5">{unconfiguredCount}</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 border-l-4 border-l-blue-600 shadow-sm">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">Monthly Base CTC</span>
                <span className="text-xl font-black text-slate-900 block mt-0.5">{formatCurrency(totalMonthlyBase)}</span>
              </div>
            </div>

            {/* Search & Filter Toolbar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Staff Compensation &amp; CTC Configuration</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Assign monthly base pay, associate reusable salary structures, and manage revision history.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search staff, code, role..."
                      value={staffSearch}
                      onChange={(e) => setStaffSearch(e.target.value)}
                      className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={loadStaffSalaries}
                    className="px-3 py-1.5 text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await handleProcessPayroll();
                      setActiveTab('overview');
                    }}
                    disabled={processingRun}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    <Banknote className="w-3.5 h-3.5" />
                    <span>{processingRun ? 'Calculating...' : `Calculate ${getMonthName(selectedMonth)} & Pay`}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                {[
                  { value: 'ALL', label: `All (${staffSalaries.length})` },
                  { value: 'CONFIGURED', label: `Configured (${configuredCount})` },
                  { value: 'UNCONFIGURED', label: `Needs Setup (${unconfiguredCount})` },
                ].map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setStaffSetupFilter(f.value as any)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      staffSetupFilter === f.value
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto min-h-[280px]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 bg-slate-50 uppercase tracking-wider text-[11px]">
                      <th className="py-3.5 px-4 font-bold">Staff Member</th>
                      <th className="py-3.5 px-3 font-bold">Code</th>
                      <th className="py-3.5 px-3 font-bold">Designation</th>
                      <th className="py-3.5 px-3 font-bold">Salary Structure</th>
                      <th className="py-3.5 px-3 font-bold text-right">Base Monthly Pay</th>
                      <th className="py-3.5 px-3 font-bold">Effective Since</th>
                      <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loadingStaffSalaries ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">Loading staff directory...</td>
                      </tr>
                    ) : filteredStaff.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-500">No matching staff members found.</td>
                      </tr>
                    ) : filteredStaff.map((s) => (
                      <tr key={s.staffId} className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 px-4 font-bold text-slate-900 text-sm">{s.fullName}</td>
                        <td className="py-3.5 px-3 font-mono font-semibold text-blue-600">{s.employeeCode}</td>
                        <td className="py-3.5 px-3 text-slate-600">{s.designation}</td>
                        <td className="py-3.5 px-3">
                          <span className="font-semibold text-slate-900 block">
                            {s.assignment?.structureName || 'Direct Base (No Template)'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          {s.assignment ? (
                            <span className="font-black text-sm text-emerald-700">{formatCurrency(s.assignment.baseMonthlySalary)}</span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              Not Configured
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-slate-500">
                          {s.assignment?.effectiveFrom
                            ? new Date(s.assignment.effectiveFrom).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStaffForSalary(s);
                              setSalaryBaseAmount(s.assignment?.baseMonthlySalary ? String(s.assignment.baseMonthlySalary) : '');
                              setSalaryStructureId(s.assignment?.structureId || '');
                            }}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                              s.hasSalarySetup
                                ? 'bg-slate-100 hover:bg-blue-600 text-slate-800 hover:text-white border border-slate-200'
                                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                            }`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>{s.hasSalarySetup ? 'Update Salary' : 'Configure'}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* TAB 3: SALARY STRUCTURES & TEMPLATES */}
      {/* ========================================================================= */}
      {activeTab === 'structures' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Reusable Salary Templates</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Define pre-set packages for Faculty, Lab Assistants, Support Staff with automatic Basic, HRA, and statutory percentages.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingStructure(null);
                setShowStructureModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition"
            >
              <Plus className="w-4 h-4" /> Create Structure
            </button>
          </div>

          {loadingStructures ? (
            <div className="py-12 text-center text-xs text-slate-500">Loading salary structures...</div>
          ) : structures.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FAF8F5] border border-slate-200 flex items-center justify-center mx-auto text-slate-500">
                <Layers className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">No Salary Structures Created Yet</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Create structured salary packages (e.g. 50% Basic, 40% HRA, 12% PF) to automatically break down employee gross pay on official payslips.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingStructure(null);
                  setShowStructureModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition shadow-sm"
              >
                <Plus className="w-4 h-4" /> Create First Structure
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {structures.map((st) => {
                const sampleGross = 30000;
                const basicComp = (st.components || []).find((c: any) => c.name?.toLowerCase().includes('basic'));
                const sampleBasic = basicComp
                  ? basicComp.calculationType === 'PERCENTAGE_OF_GROSS'
                    ? (sampleGross * Number(basicComp.amountOrPercent || 0)) / 100
                    : Number(basicComp.amountOrPercent || 0)
                  : sampleGross * 0.5;
                const sampleDed = (st.components || [])
                  .filter((c: any) => c.type === 'DEDUCTION')
                  .reduce((sum: number, c: any) => {
                    if (c.calculationType === 'PERCENTAGE_OF_GROSS') return sum + (sampleGross * Number(c.amountOrPercent || 0)) / 100;
                    if (c.calculationType === 'PERCENTAGE_OF_BASIC') return sum + (sampleBasic * Number(c.amountOrPercent || 0)) / 100;
                    return sum + Number(c.amountOrPercent || 0);
                  }, 0);
                const sampleNet = Math.max(0, sampleGross - sampleDed);

                return (
                  <div key={st.id} className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition">
                    <div>
                      <div className="p-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex justify-between items-start gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-extrabold text-base text-white">{st.name}</h4>
                            {st.isDefault && (
                              <span className="text-[10px] bg-amber-400/20 text-amber-200 border border-amber-300/30 font-extrabold px-2 py-0.5 rounded-full">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-300 mt-0.5">{st.description || 'Standard compensation template'}</p>
                        </div>
                        <span className="text-[10px] font-extrabold text-emerald-200 bg-white/10 border border-white/15 px-2.5 py-1 rounded-full shrink-0">
                          {st._count?.assignments || 0} Assigned
                        </span>
                      </div>

                      <div className="p-4 space-y-3">
                        <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between text-xs">
                          <span className="font-bold text-emerald-900">Sample ₹30,000 CTC Net</span>
                          <span className="text-sm font-black text-emerald-800">{formatCurrency(sampleNet)}</span>
                        </div>

                        <div className="space-y-1.5 text-xs">
                          <span className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider block">
                            Component Breakdown ({(st.components || []).length})
                          </span>
                          {(st.components || []).map((c: any) => (
                            <div key={c.id} className="flex justify-between items-center py-1.5 px-2.5 rounded-xl bg-slate-50 border border-slate-100">
                              <span className="font-medium text-slate-800">{c.name}</span>
                              <span className={`font-mono font-bold ${c.type === 'EARNING' ? 'text-emerald-700' : 'text-rose-700'}`}>
                                {c.type === 'DEDUCTION' ? '− ' : ''}
                                {c.calculationType === 'PERCENTAGE_OF_BASIC'
                                  ? `${c.amountOrPercent}% of Basic`
                                  : c.calculationType === 'PERCENTAGE_OF_GROSS'
                                  ? `${c.amountOrPercent}% of Gross`
                                  : `₹${c.amountOrPercent}`}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3 bg-slate-50/80 flex items-center justify-end gap-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStructure(st);
                          setShowStructureModal(true);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-blue-600 hover:text-white border border-slate-200 rounded-xl transition cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStructure(st.id)}
                        disabled={deletingStructureId === st.id}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 rounded-xl transition disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: PAYROLL POLICY SETTINGS + LIVE IMPACT SIMULATOR */}
      {/* ========================================================================= */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Policy Rules */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Institute Payroll Policies</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure attendance rules, unpaid leave deductions, and late penalty grace periods.
              </p>
            </div>

            {loadingPolicy ? (
              <div className="py-8 text-center text-xs text-slate-500">Loading policy rules...</div>
            ) : policy ? (
              <div className="space-y-4 text-sm">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block">
                    Salary Calculation Basis
                  </label>
                  <select
                    value={policy.calculationBasis}
                    onChange={(e) => setPolicy({ ...policy, calculationBasis: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="CALENDAR_DAYS">Actual Calendar Days (28-31 Days in Month)</option>
                    <option value="FIXED_30_DAYS">Fixed 30-Day Commercial Month</option>
                    <option value="WORKING_DAYS_EXCL_SUNDAYS">Working Days (Excluding Sundays)</option>
                  </select>
                  <p className="text-xs text-slate-500">
                    Determines the daily pay rate denominator for prorated earnings and absence deductions.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block">
                    Unpaid Leave &amp; Absence Treatment
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={policy.unpaidLeaveDeduction}
                      onChange={(e) => setPolicy({ ...policy, unpaidLeaveDeduction: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600"
                    />
                    <span className="text-sm font-semibold text-slate-900">
                      Deduct salary for unapproved absences and unpaid leave
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block">
                      Half-Day Deduction Factor
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="1"
                      value={policy.halfDayDeductionFactor}
                      onChange={(e) => setPolicy({ ...policy, halfDayDeductionFactor: parseFloat(e.target.value) || 0.5 })}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                    <p className="text-[11px] text-slate-500">
                      0.5 deducts 50% of single daily rate.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block">
                      Work From Home (WFH)
                    </label>
                    <select
                      value={policy.wfhSalaryTreatment}
                      onChange={(e) => setPolicy({ ...policy, wfhSalaryTreatment: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="FULL_PAY">Full Pay (Identical to On-site)</option>
                      <option value="CONDITIONAL">Conditional (Prorated WFH)</option>
                    </select>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div>
                    <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block mb-1.5">
                      Late Arrival Deduction Policy
                    </label>
                    <select
                      value={policy.lateDeductionPolicy}
                      onChange={(e) => setPolicy({ ...policy, lateDeductionPolicy: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="NONE">No penalty (Late marked for records only)</option>
                      <option value="AFTER_GRACE_PERIOD">Penalize after monthly grace occurrences</option>
                      <option value="FLAT_PER_OCCURRENCE">Flat deduction per late arrival</option>
                    </select>
                  </div>

                  {policy.lateDeductionPolicy !== 'NONE' && (
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                      {policy.lateDeductionPolicy === 'AFTER_GRACE_PERIOD' && (
                        <div>
                          <label className="font-bold text-slate-800 block mb-1 text-xs">Grace Occurrences</label>
                          <input
                            type="number"
                            value={policy.lateGraceOccurrences}
                            onChange={(e) => setPolicy({ ...policy, lateGraceOccurrences: parseInt(e.target.value, 10) || 0 })}
                            className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900"
                          />
                        </div>
                      )}
                      <div>
                        <label className="font-bold text-slate-800 block mb-1 text-xs">Penalty Per Late (₹)</label>
                        <input
                          type="number"
                          value={policy.lateDeductionAmount}
                          onChange={(e) => setPolicy({ ...policy, lateDeductionAmount: parseFloat(e.target.value) || 0 })}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        setSavingPolicy(true);
                        const res = await apiFetch('/payroll/policy', {
                          method: 'PUT',
                          body: JSON.stringify(policy),
                        });
                        if (res.success) {
                          setActionSuccess('Payroll policy settings saved successfully.');
                        }
                      } catch (err: any) {
                        alert(err.message || 'Failed to save settings');
                      } finally {
                        setSavingPolicy(false);
                      }
                    }}
                    disabled={savingPolicy}
                    className="px-6 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 shadow-sm transition disabled:opacity-50 cursor-pointer"
                  >
                    {savingPolicy ? 'Saving...' : 'Save Policy Settings'}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Right Column: Live Policy Impact Simulator */}
          <div className="lg:col-span-5">
            {policy && (() => {
              const denom = policy.calculationBasis === 'WORKING_DAYS_EXCL_SUNDAYS' ? 26 : 30;
              const dailyRate = simCtc / denom;
              const absDed = policy.unpaidLeaveDeduction ? simAbsences * dailyRate : 0;
              const halfDed = simHalfDays * dailyRate * (policy.halfDayDeductionFactor ?? 0.5);
              const latePenalty =
                policy.lateDeductionPolicy === 'NONE'
                  ? 0
                  : policy.lateDeductionPolicy === 'FLAT_PER_OCCURRENCE'
                  ? simLates * (policy.lateDeductionAmount || 0)
                  : Math.max(0, simLates - (policy.lateGraceOccurrences || 0)) * (policy.lateDeductionAmount || 0);
              const netSimulated = Math.max(0, simCtc - absDed - halfDed - latePenalty);

              return (
                <div className="p-6 rounded-3xl bg-slate-900 text-white shadow-lg space-y-5 sticky top-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" /> Live Policy Impact Simulator
                      </span>
                      <p className="text-xs text-slate-300 mt-0.5">Preview how these rules affect a sample monthly salary.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Sample Monthly CTC (₹)</label>
                      <input
                        type="number"
                        step="1000"
                        value={simCtc}
                        onChange={(e) => setSimCtc(parseFloat(e.target.value) || 0)}
                        className="w-full bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-sm font-black text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Unpaid Absences (Days)</label>
                      <input
                        type="number"
                        min="0"
                        value={simAbsences}
                        onChange={(e) => setSimAbsences(parseInt(e.target.value, 10) || 0)}
                        className="w-full bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-sm font-black text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Half-Days</label>
                      <input
                        type="number"
                        min="0"
                        value={simHalfDays}
                        onChange={(e) => setSimHalfDays(parseInt(e.target.value, 10) || 0)}
                        className="w-full bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-sm font-black text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Late Arrivals</label>
                      <input
                        type="number"
                        min="0"
                        value={simLates}
                        onChange={(e) => setSimLates(parseInt(e.target.value, 10) || 0)}
                        className="w-full bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-sm font-black text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/10 border border-white/10 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-300">
                      <span>Daily Rate ({denom}-day basis)</span>
                      <span className="font-bold text-white">{formatCurrency(dailyRate)}/day</span>
                    </div>
                    <div className="flex justify-between text-rose-300">
                      <span>Absence Deduction</span>
                      <span className="font-bold">− {formatCurrency(absDed)}</span>
                    </div>
                    <div className="flex justify-between text-rose-300">
                      <span>Half-Day Deduction</span>
                      <span className="font-bold">− {formatCurrency(halfDed)}</span>
                    </div>
                    <div className="flex justify-between text-amber-300">
                      <span>Late Arrival Penalty</span>
                      <span className="font-bold">− {formatCurrency(latePenalty)}</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-200">
                      Simulated Net Pay
                    </span>
                    <span className="text-2xl font-black text-emerald-300">{formatCurrency(netSimulated)}</span>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: CALCULATION DETAILS & ATTENDANCE BREAKDOWN */}
      {/* ========================================================================= */}
      {selectedRecordForDetails && (() => {
        const bd = selectedRecordForDetails.calculationBreakdownJson || {};
        const earningsList = Array.isArray(bd.earnings) ? bd.earnings : [];
        const deductionsList = Array.isArray(bd.deductions) ? bd.deductions : [];

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
              <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} text-white flex items-center justify-between gap-4 shrink-0`}>
                <div>
                  <h3 className="text-lg font-black">{selectedRecordForDetails.staffName}</h3>
                  <p className="text-xs text-slate-200 mt-0.5">
                    Salary &amp; Attendance Breakdown &bull; {getMonthName(selectedMonth)} {selectedYear}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right px-3.5 py-1.5 rounded-2xl bg-white/15 border border-white/20">
                    <span className="text-[10px] uppercase font-bold text-slate-200 block">Net Payable</span>
                    <span className="text-base font-black text-emerald-300">
                      {formatCurrency(selectedRecordForDetails.netPayable)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRecordForDetails(null)}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
                {/* Attendance Formula Strip */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase font-extrabold text-slate-600 tracking-wider">Attendance Summary</span>
                    {bd.dailyRate && (
                      <span className="text-[11px] font-bold text-slate-700">
                        Daily Rate: {formatCurrency(bd.dailyRate)}/day
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-500 block text-[10px] font-bold">Calendar Days</span>
                      <span className="font-black text-sm text-slate-900">{selectedRecordForDetails.calendarDays}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-500 block text-[10px] font-bold">Sundays / Off</span>
                      <span className="font-black text-sm text-slate-900">{selectedRecordForDetails.weeklyOffDays || 0}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-emerald-200">
                      <span className="text-emerald-700 block text-[10px] font-bold">Worked Days</span>
                      <span className="font-black text-sm text-emerald-800">{selectedRecordForDetails.workedDays}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-rose-200">
                      <span className="text-rose-700 block text-[10px] font-bold">Unmarked / Absent</span>
                      <span className="font-black text-sm text-rose-700">{selectedRecordForDetails.missingAttendanceDays || 0}</span>
                    </div>
                  </div>
                </div>

                {/* Warnings */}
                {Array.isArray(selectedRecordForDetails.warnings) && selectedRecordForDetails.warnings.length > 0 && (
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl space-y-1 text-amber-900">
                    <div className="font-extrabold flex items-center gap-1.5 text-xs">
                      <AlertTriangle className="w-4 h-4 text-amber-700" />
                      <span>Calculation Notices</span>
                    </div>
                    <ul className="list-disc list-inside text-xs space-y-0.5">
                      {selectedRecordForDetails.warnings.map((w: string, idx: number) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Itemized Earnings & Deductions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-emerald-200 overflow-hidden">
                    <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 font-extrabold text-emerald-900 flex justify-between">
                      <span>Earnings</span>
                      <span>{formatCurrency(selectedRecordForDetails.grossPay)}</span>
                    </div>
                    <div className="p-3 space-y-2 bg-white">
                      {earningsList.length > 0 ? (
                        earningsList.map((e: any, idx: number) => (
                          <div key={idx} className="flex justify-between text-xs">
                            <span className="text-slate-700 font-medium">{e.name}</span>
                            <span className="font-mono font-bold text-slate-900">{formatCurrency(e.amount)}</span>
                          </div>
                        ))
                      ) : (
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-700 font-medium">Base Monthly CTC</span>
                          <span className="font-mono font-bold text-slate-900">{formatCurrency(selectedRecordForDetails.grossPay)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-rose-200 overflow-hidden">
                    <div className="px-4 py-2.5 bg-rose-50 border-b border-rose-200 font-extrabold text-rose-900 flex justify-between">
                      <span>Deductions</span>
                      <span>− {formatCurrency(selectedRecordForDetails.totalDeductions)}</span>
                    </div>
                    <div className="p-3 space-y-2 bg-white">
                      {deductionsList.length > 0 ? (
                        deductionsList.map((d: any, idx: number) => (
                          <div key={idx} className="flex justify-between gap-2 text-xs">
                            <span className="text-slate-700 font-medium">{d.name}</span>
                            <span className="font-mono font-bold text-rose-700 shrink-0">− {formatCurrency(d.amount)}</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-slate-400 italic text-center py-2">No deductions applied</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0 flex-wrap">
                {Number(selectedRecordForDetails.missingAttendanceDays || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRecordForDetails(null);
                      setIgnoreMissingAttendance(true);
                      handleProcessPayroll(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Recalculate Full Pay (Skip Unmarked)
                  </button>
                )}
                <div className="flex items-center gap-2 ml-auto">
                  {selectedRecordForDetails.paymentStatus !== 'PAID' && (
                    <button
                      type="button"
                      onClick={() => {
                        const rec = selectedRecordForDetails;
                        setSelectedRecordForDetails(null);
                        setSelectedRecordForPayment(rec);
                        setPaymentAmount(String(rec.pendingAmount ?? rec.netPayable));
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Pay Salary
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedRecordForDetails(null)}
                    className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 2: RECORD SALARY PAYMENT */}
      {/* ========================================================================= */}
      {selectedRecordForPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} text-white flex items-center justify-between gap-4 shrink-0`}>
              <div>
                <h3 className="text-lg font-black flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-emerald-300" /> Record Salary Payment
                </h3>
                <p className="text-xs text-slate-200 mt-0.5">
                  {selectedRecordForPayment.staffName} &bull; {getMonthName(selectedMonth)} {selectedYear}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="hidden sm:block text-right px-3 py-1 rounded-2xl bg-white/15 border border-white/20">
                  <span className="text-[10px] uppercase font-bold text-slate-200 block">Pending Payout</span>
                  <span className="text-sm font-black text-amber-300">
                    {formatCurrency(selectedRecordForPayment.pendingAmount)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRecordForPayment(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleRecordPayment} className="flex-1 flex flex-col min-h-0 text-sm">
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="space-y-2.5">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block">
                    Payment Amount (₹) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max={selectedRecordForPayment.pendingAmount}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 text-xl font-mono font-black text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-500">Quick Fill:</span>
                    {[
                      { label: 'Full Salary (100%)', val: Number(selectedRecordForPayment.pendingAmount || 0) },
                      { label: 'Half (50%)', val: Math.round(Number(selectedRecordForPayment.pendingAmount || 0) * 0.5) },
                    ]
                      .filter((p) => p.val > 0)
                      .map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setPaymentAmount(String(preset.val))}
                          className="px-3 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-xs font-bold cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block">
                    Disbursement Method
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
                      { value: 'UPI', label: 'UPI' },
                      { value: 'CHEQUE', label: 'Cheque' },
                      { value: 'CASH', label: 'Cash' },
                    ].map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => setPaymentMethod(m.value)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          paymentMethod === m.value
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1.5">UTR / Transaction Reference</label>
                    <input
                      type="text"
                      placeholder="e.g. UTR-202611039842"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1.5">Internal Notes</label>
                    <input
                      type="text"
                      placeholder="Notes for audit record"
                      value={paymentNotes}
                      onChange={(e) => setPaymentNotes(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedRecordForPayment(null)}
                  className="px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={recordingPayment || !paymentAmount}
                  className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  {recordingPayment ? 'Recording...' : 'Confirm Salary Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ========================================================================= */}
      {/* MODAL 3: MANUAL CALCULATION / ADJUSTMENT */}
      {/* ========================================================================= */}
      {selectedRecordForAdjustment && (() => {
        const adjAmtNum = parseFloat(adjAmount) || 0;
        const currentNet = Number(selectedRecordForAdjustment.netPayable || 0);
        const projectedNet =
          adjType === 'EARNING' ? currentNet + adjAmtNum : Math.max(0, currentNet - adjAmtNum);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
              <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} text-white flex items-center justify-between gap-4 shrink-0`}>
                <div>
                  <h3 className="text-lg font-black flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-300" /> Manual Salary Adjustment
                  </h3>
                  <p className="text-xs text-slate-200 mt-0.5">
                    {selectedRecordForAdjustment.staffName} &bull; Current Net: {formatCurrency(currentNet)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRecordForAdjustment(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddAdjustment} className="flex-1 flex flex-col min-h-0 text-sm">
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  <div>
                    <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block mb-1.5">
                      Adjustment Type
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAdjType('EARNING')}
                        className={`p-2.5 rounded-xl border text-center text-xs font-bold transition cursor-pointer ${
                          adjType === 'EARNING'
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-emerald-300'
                        }`}
                      >
                        + Add Earning / Bonus
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdjType('DEDUCTION')}
                        className={`p-2.5 rounded-xl border text-center text-xs font-bold transition cursor-pointer ${
                          adjType === 'DEDUCTION'
                            ? 'bg-rose-600 border-rose-600 text-white shadow-xs'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-rose-300'
                        }`}
                      >
                        − Add Deduction / Advance
                      </button>
                    </div>
                  </div>

                  {/* Quick Presets */}
                  <div className="flex items-center gap-1.5 flex-wrap text-xs">
                    <span className="font-bold text-slate-500">Quick Presets:</span>
                    {[
                      { label: '+ ₹1,000 Bonus', type: 'EARNING' as const, title: 'Performance Bonus', amt: 1000, reason: 'Monthly performance bonus' },
                      { label: '+ ₹2,000 Allowance', type: 'EARNING' as const, title: 'Special Allowance', amt: 2000, reason: 'Additional classes / duty' },
                      { label: '− ₹500 Advance', type: 'DEDUCTION' as const, title: 'Salary Advance Recovery', amt: 500, reason: 'Recovery of cash advance' },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setAdjType(p.type);
                          setAdjTitle(p.title);
                          setAdjAmount(String(p.amt));
                          setAdjReason(p.reason);
                        }}
                        className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-[11px] font-bold cursor-pointer"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-xs font-bold text-slate-800 block mb-1.5">Title / Component *</label>
                      <input
                        type="text"
                        placeholder="e.g. Performance Bonus"
                        value={adjTitle}
                        onChange={(e) => setAdjTitle(e.target.value)}
                        required
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-800 block mb-1.5">Amount (₹) *</label>
                      <input
                        type="number"
                        step="1"
                        min="1"
                        value={adjAmount}
                        onChange={(e) => setAdjAmount(e.target.value)}
                        required
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-black text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1.5">Reason for Audit Log *</label>
                    <textarea
                      placeholder="Explain why this manual adjustment is applied..."
                      value={adjReason}
                      onChange={(e) => setAdjReason(e.target.value)}
                      required
                      rows={2}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-900 text-white flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                      New Net Payable
                    </span>
                    <span className="text-lg font-black text-emerald-300">{formatCurrency(projectedNet)}</span>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedRecordForAdjustment(null)}
                    className="px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingAdjustment || !adjAmount || !adjTitle || !adjReason}
                    className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition disabled:opacity-50 cursor-pointer"
                  >
                    {savingAdjustment ? 'Applying...' : 'Apply Adjustment'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 4: STAFF SALARY SETUP (2-COLUMN CTC & BREAKDOWN PREVIEW) */}
      {/* ========================================================================= */}
      {selectedStaffForSalary && (() => {
        const grossNum = parseFloat(salaryBaseAmount) || 0;
        const chosenStruct = structures.find((st) => st.id === salaryStructureId);
        const basicComp = (chosenStruct?.components || []).find((c: any) => c.name?.toLowerCase().includes('basic'));
        const basicAmt = basicComp
          ? basicComp.calculationType === 'PERCENTAGE_OF_GROSS'
            ? (grossNum * Number(basicComp.amountOrPercent || 0)) / 100
            : Number(basicComp.amountOrPercent || 0)
          : grossNum * 0.5;
        const calcVal = (c: any) => {
          if (c.calculationType === 'PERCENTAGE_OF_GROSS') return (grossNum * Number(c.amountOrPercent || 0)) / 100;
          if (c.calculationType === 'PERCENTAGE_OF_BASIC') return (basicAmt * Number(c.amountOrPercent || 0)) / 100;
          return Number(c.amountOrPercent || 0);
        };
        const earningsList = (chosenStruct?.components || []).filter((c: any) => c.type === 'EARNING');
        const deductionsList = (chosenStruct?.components || []).filter((c: any) => c.type === 'DEDUCTION');
        const totalDed = deductionsList.reduce((sum: number, c: any) => sum + calcVal(c), 0);
        const netTakeHome = Math.max(0, grossNum - totalDed);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
              <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} text-white flex items-center justify-between gap-3 shrink-0`}>
                <div>
                  <h3 className="text-lg font-black">Configure Staff CTC &amp; Salary</h3>
                  <p className="text-xs text-slate-200 mt-0.5">
                    {selectedStaffForSalary.fullName} &bull; {selectedStaffForSalary.employeeCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStaffForSalary(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveSalary} className="flex-1 flex flex-col min-h-0 text-sm">
                <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
                  <div className="md:col-span-7 space-y-4">
                    <div>
                      <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block mb-1.5">
                        Monthly Base CTC (₹) <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="number"
                        step="100"
                        min="1000"
                        placeholder="e.g. 40000"
                        value={salaryBaseAmount}
                        onChange={(e) => setSalaryBaseAmount(e.target.value)}
                        required
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-base font-mono font-black text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-500">Quick CTC:</span>
                        {[15000, 25000, 40000, 60000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setSalaryBaseAmount(String(amt))}
                            className="px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-xs font-bold cursor-pointer"
                          >
                            ₹{amt.toLocaleString('en-IN')}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block mb-1.5">
                        Salary Template / Structure
                      </label>
                      <select
                        value={salaryStructureId}
                        onChange={(e) => setSalaryStructureId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                      >
                        <option value="">Direct Base Salary (No Component Splits)</option>
                        {structures.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name} ({st.components?.length || 0} components)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-slate-800 block mb-1.5">Effective Date</label>
                        <input
                          type="date"
                          value={salaryEffectiveDate}
                          onChange={(e) => setSalaryEffectiveDate(e.target.value)}
                          required
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-800 block mb-1.5">Notes / Increment Reason</label>
                        <input
                          type="text"
                          placeholder="e.g. Annual Appraisal"
                          value={salaryNotes}
                          onChange={(e) => setSalaryNotes(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Live Monthly Breakdown Preview */}
                  <div className="md:col-span-5">
                    <div className="p-5 rounded-2xl bg-slate-900 text-white h-full flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-blue-300 block border-b border-white/10 pb-2">
                          Live Salary Breakdown
                        </span>
                        {chosenStruct ? (
                          <div className="space-y-2 text-xs">
                            {earningsList.map((c: any) => (
                              <div key={c.id} className="flex justify-between text-slate-200">
                                <span>{c.name}</span>
                                <span className="font-mono font-bold text-emerald-300">{formatCurrency(calcVal(c))}</span>
                              </div>
                            ))}
                            {deductionsList.map((c: any) => (
                              <div key={c.id} className="flex justify-between text-rose-300">
                                <span>{c.name}</span>
                                <span className="font-mono font-bold">− {formatCurrency(calcVal(c))}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-300">
                            Direct base salary mode: full {formatCurrency(grossNum)} paid as base monthly pay with no template splits.
                          </p>
                        )}
                      </div>

                      <div className="p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">Est. Take-Home</span>
                        <span className="text-lg font-black text-emerald-300">{formatCurrency(netTakeHome)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedStaffForSalary(null)}
                    className="px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingSalary || !salaryBaseAmount}
                    className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition disabled:opacity-50 cursor-pointer"
                  >
                    {savingSalary ? 'Saving...' : 'Save Configuration'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 5: PRINTABLE FORMAL PAYSLIP */}
      {/* ========================================================================= */}
      {selectedPayslipData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm print:p-0 print:bg-white">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6 print:border-none print:shadow-none print:max-h-none print:p-0">
            {/* Modal Controls */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 print:hidden">
              <span className="text-xs font-bold text-slate-500">Verified Institute Payslip</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 transition"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPayslipData(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-900 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Formal Payslip Template */}
            <div className="space-y-6 font-sans">
              <div className="flex flex-col sm:flex-row justify-between items-start border-b-2 border-blue-600 pb-4 gap-2">
                <div>
                  <h2 className="text-xl font-black text-slate-900">
                    {selectedPayslipData.snapshotJson?.institute?.name || activeInstitute?.name || 'Tuition Institute'}
                  </h2>
                  <p className="text-xs text-slate-500">{selectedPayslipData.snapshotJson?.institute?.address || 'Tuition Center'}</p>
                </div>
                <div className="sm:text-right">
                  <span className="text-xs font-mono font-bold text-blue-600 block">{selectedPayslipData.payslipNumber}</span>
                  <span className="text-[11px] text-slate-500 block">
                    Period: {getMonthName(selectedPayslipData.month)} {selectedPayslipData.year}
                  </span>
                </div>
              </div>

              {/* Staff Details Card */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#FAF8F5] p-3.5 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Staff Name</span>
                  <span className="font-bold text-slate-900">{selectedPayslipData.snapshotJson?.staff?.name}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Employee Code</span>
                  <span className="font-mono font-bold text-slate-900">{selectedPayslipData.snapshotJson?.staff?.employeeCode || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Designation</span>
                  <span className="font-medium text-slate-900">{selectedPayslipData.snapshotJson?.staff?.designation || 'Faculty'}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Department</span>
                  <span className="font-medium text-slate-900">{selectedPayslipData.snapshotJson?.staff?.department || 'General'}</span>
                </div>
              </div>

              {/* Attendance Breakdown */}
              <div className="border border-slate-100 rounded-xl p-3 bg-white text-xs">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Attendance Record</span>
                <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                  <div className="bg-[#FAF8F5] p-1.5 rounded-lg border border-slate-100">
                    <span className="text-slate-500 block text-[10px]">Calendar Days</span>
                    <span className="font-bold text-slate-900">{selectedPayslipData.snapshotJson?.attendance?.calendarDays || 30}</span>
                  </div>
                  <div className="bg-[#FAF8F5] p-1.5 rounded-lg border border-slate-100">
                    <span className="text-slate-500 block text-[10px]">Worked Days</span>
                    <span className="font-bold text-emerald-800">{selectedPayslipData.snapshotJson?.attendance?.workedDays || 0}</span>
                  </div>
                  <div className="bg-[#FAF8F5] p-1.5 rounded-lg border border-slate-100">
                    <span className="text-slate-500 block text-[10px]">On-site Days</span>
                    <span className="font-bold text-slate-900">{selectedPayslipData.snapshotJson?.attendance?.onSiteDays || 0}</span>
                  </div>
                  <div className="bg-[#FAF8F5] p-1.5 rounded-lg border border-slate-100">
                    <span className="text-slate-500 block text-[10px]">WFH Days</span>
                    <span className="font-bold text-cyan-800">{selectedPayslipData.snapshotJson?.attendance?.wfhDays || 0}</span>
                  </div>
                </div>
              </div>

              {/* Earnings & Deductions Tables */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {/* Earnings */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-[#FAF8F5] px-3 py-2 border-b border-slate-200 font-bold text-blue-600 flex justify-between">
                    <span>Earnings</span>
                    <span>Amount (₹)</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {(selectedPayslipData.snapshotJson?.financials?.calculationBreakdown?.earnings || []).map((e: any, idx: number) => (
                      <div key={idx} className="px-3 py-1.5 flex justify-between">
                        <span className="text-slate-900">{e.name}</span>
                        <span className="font-mono font-bold text-slate-900">{formatCurrency(e.amount)}</span>
                      </div>
                    ))}
                    <div className="px-3 py-2 bg-[#FAF8F5] font-bold text-slate-900 flex justify-between border-t border-slate-200">
                      <span>Gross Salary</span>
                      <span>{formatCurrency(selectedPayslipData.snapshotJson?.financials?.grossPay)}</span>
                    </div>
                  </div>
                </div>

                {/* Deductions */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-[#FAF8F5] px-3 py-2 border-b border-slate-200 font-bold text-blue-600 flex justify-between">
                    <span>Deductions</span>
                    <span>Amount (₹)</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {(selectedPayslipData.snapshotJson?.financials?.calculationBreakdown?.deductions || []).length === 0 ? (
                      <div className="px-3 py-3 text-center text-slate-400 italic">Zero Deductions</div>
                    ) : (
                      (selectedPayslipData.snapshotJson?.financials?.calculationBreakdown?.deductions || []).map((d: any, idx: number) => (
                        <div key={idx} className="px-3 py-1.5 flex justify-between">
                          <span className="text-slate-900">{d.name}</span>
                          <span className="font-mono font-bold text-rose-700">-{formatCurrency(d.amount)}</span>
                        </div>
                      ))
                    )}
                    <div className="px-3 py-2 bg-[#FAF8F5] font-bold text-slate-900 flex justify-between border-t border-slate-200">
                      <span>Total Deductions</span>
                      <span className="text-rose-700">-{formatCurrency(selectedPayslipData.snapshotJson?.financials?.totalDeductions)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Net Pay Banner */}
              <div className="p-4 bg-[#FAF8F5] border-2 border-blue-600 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Net Salary Payable</span>
                  <span className="text-2xl font-black text-emerald-800">
                    {formatCurrency(selectedPayslipData.snapshotJson?.financials?.netPayable)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5" /> Approved
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-400">
                <div>Verified TuitionOS System Generated Payslip</div>
                <div>Page 1 of 1</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: CREATE / EDIT SALARY STRUCTURE (2-COLUMN TEMPLATE STUDIO) */}
      {/* ========================================================================= */}
      {showStructureModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            {/* Dark Executive Header */}
            <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} text-white flex items-center justify-between gap-4 shrink-0`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <h3 className="text-lg font-black">
                    {editingStructure ? 'Edit Salary Structure' : 'Create Salary Structure'}
                  </h3>
                  <p className="text-xs text-slate-200/90">
                    Configure earnings, allowances, and statutory deductions for reusable payroll templates.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowStructureModal(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSaveStructure} className="flex-1 flex flex-col min-h-0 text-sm">
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block mb-1.5">
                      Structure Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Senior Faculty / Standard Staff"
                      value={structName}
                      onChange={(e) => setStructName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block mb-1.5">
                      Description (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 50% Basic, 40% HRA, 12% PF deduction"
                      value={structDesc}
                      onChange={(e) => setStructDesc(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={structIsDefault}
                      onChange={(e) => setStructIsDefault(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    <span>Set as default template for new staff</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setStructComponents([
                        { name: 'Basic Pay', type: 'EARNING', calculationType: 'PERCENTAGE_OF_GROSS', amountOrPercent: 50, isTaxable: true, isStatutory: false },
                        { name: 'House Rent Allowance (HRA)', type: 'EARNING', calculationType: 'PERCENTAGE_OF_BASIC', amountOrPercent: 40, isTaxable: true, isStatutory: false },
                        { name: 'Special Allowance', type: 'EARNING', calculationType: 'PERCENTAGE_OF_GROSS', amountOrPercent: 30, isTaxable: true, isStatutory: false },
                        { name: 'Provident Fund (PF)', type: 'DEDUCTION', calculationType: 'PERCENTAGE_OF_BASIC', amountOrPercent: 12, isTaxable: false, isStatutory: true },
                      ]);
                    }}
                    className="text-xs text-blue-700 hover:text-blue-800 font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 cursor-pointer self-start sm:self-auto"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    Load Standard 50-40-12 Template
                  </button>
                </div>

                {/* Components List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                      Salary Components ({structComponents.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setStructComponents([
                          ...structComponents,
                          {
                            name: '',
                            type: 'EARNING',
                            calculationType: 'PERCENTAGE_OF_GROSS',
                            amountOrPercent: 10,
                            isTaxable: true,
                            isStatutory: false,
                          },
                        ]);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Component
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {structComponents.map((comp, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-2.5">
                        <div className="flex-1">
                          <input
                            type="text"
                            required
                            placeholder="Component Name (e.g. Basic Pay, HRA)"
                            value={comp.name}
                            onChange={(e) => {
                              const updated = [...structComponents];
                              updated[idx].name = e.target.value;
                              setStructComponents(updated);
                            }}
                            className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={comp.type}
                            onChange={(e) => {
                              const updated = [...structComponents];
                              updated[idx].type = e.target.value as any;
                              setStructComponents(updated);
                            }}
                            className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                          >
                            <option value="EARNING">Earning (+)</option>
                            <option value="DEDUCTION">Deduction (-)</option>
                          </select>

                          <select
                            value={comp.calculationType}
                            onChange={(e) => {
                              const updated = [...structComponents];
                              updated[idx].calculationType = e.target.value as any;
                              setStructComponents(updated);
                            }}
                            className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900"
                          >
                            <option value="PERCENTAGE_OF_GROSS">% of Gross</option>
                            <option value="PERCENTAGE_OF_BASIC">% of Basic</option>
                            <option value="FLAT">Flat Amount (₹)</option>
                          </select>

                          <input
                            type="number"
                            step="0.01"
                            required
                            value={comp.amountOrPercent}
                            onChange={(e) => {
                              const updated = [...structComponents];
                              updated[idx].amountOrPercent = parseFloat(e.target.value) || 0;
                              setStructComponents(updated);
                            }}
                            className="w-24 bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-sm text-center font-mono font-black text-slate-900"
                          />

                          <button
                            type="button"
                            onClick={() => {
                              setStructComponents(structComponents.filter((_, i) => i !== idx));
                            }}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                            title="Remove Component"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sticky Footer Actions */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
                <span className="text-xs font-bold text-slate-600">
                  {structComponents.filter((c) => c.type === 'EARNING').length} earnings •{' '}
                  {structComponents.filter((c) => c.type === 'DEDUCTION').length} deductions
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowStructureModal(false)}
                    className="px-4 py-2.5 border border-slate-300 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-200/60 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingStructure}
                    className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    {savingStructure ? 'Saving...' : editingStructure ? 'Update Structure' : 'Create Structure'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

