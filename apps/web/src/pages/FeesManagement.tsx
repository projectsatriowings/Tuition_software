import React, { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/useAuth';
import { getRoleTheme } from '../utils/roleTheme';
import { exportStyledExcel } from '../utils/excelExport';
import {
  CreditCard,
  Plus,
  Search,
  Filter,
  DollarSign,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
  Printer,
  RotateCcw,
  Receipt,
  Users,
  Layers,
  ArrowRight,
  ShieldCheck,
  FileText,
  Calendar,
  X,
  RefreshCw,
  Building2,
  Edit2,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Sparkles,
  BookOpen,
  GraduationCap,
  Check,
  Info,
  Download,
} from 'lucide-react';

export const FeesManagement: React.FC = () => {
  const { user } = useAuth();
  const theme = getRoleTheme(user?.role);
  const isAdmin = user?.role === 'ACADEMIC_ADMIN' || user?.role === 'SUPER_ADMIN';

  const [activeTab, setActiveTab] = useState<'dashboard' | 'assignments' | 'structures' | 'payments' | 'adjustments'>('dashboard');

  // Dashboard state
  const [summary, setSummary] = useState<any>(null);
  const [collectionsReport, setCollectionsReport] = useState<any>(null);
  const [outstandingReport, setOutstandingReport] = useState<any>(null);
  const [loadingDashboard, setLoadingDashboard] = useState<boolean>(true);

  // Fee Structures state
  interface FeeComponentItem {
    name: string;
    amount: number;
    category?: string;
  }

  interface InstallmentItem {
    installmentNo: number;
    label: string;
    percentage?: number;
    amount: number;
    dueOffsetDays?: number;
  }

  const [feeStructures, setFeeStructures] = useState<any[]>([]);
  const [loadingStructures, setLoadingStructures] = useState<boolean>(false);
  const [showCreateStructureModal, setShowCreateStructureModal] = useState<boolean>(false);
  const [editingStructure, setEditingStructure] = useState<any | null>(null);
  const [structureSearch, setStructureSearch] = useState<string>('');
  const [structureFreqFilter, setStructureFreqFilter] = useState<string>('ALL');

  const [structureForm, setStructureForm] = useState({
    batchId: '',
    classGrade: '',
    courseName: '',
    name: '',
    description: '',
    academicYear: '2026-2027',
    frequency: 'MONTHLY',
    amount: 4500,
    dueDay: 10,
    isActive: true,
    components: [
      { name: 'Tuition & Live Classes', amount: 3500, category: 'TUITION' },
      { name: 'Study Material & Notes', amount: 500, category: 'MATERIALS' },
      { name: 'Mock Test Series', amount: 500, category: 'EXAMINATION' },
    ] as FeeComponentItem[],
    installments: [] as InstallmentItem[],
  });

  const [selectedStructureForAssign, setSelectedStructureForAssign] = useState<any | null>(null);

  // Assignments state
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loadingAssignments, setLoadingAssignments] = useState<boolean>(false);
  const [assignmentSearch, setAssignmentSearch] = useState<string>('');
  const [assignmentStatusFilter, setAssignmentStatusFilter] = useState<string>('');
  const [showAssignModal, setShowAssignModal] = useState<boolean>(false);
  const [showBatchAssignModal, setShowBatchAssignModal] = useState<boolean>(false);

  // Payments & Receipts state
  const [payments, setPayments] = useState<any[]>([]);
  const [loadingPayments, setLoadingPayments] = useState<boolean>(false);
  const [paymentSearch, setPaymentSearch] = useState<string>('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>('ALL');
  const [activeReceipt, setActiveReceipt] = useState<any>(null);
  const [showReceiptModal, setShowReceiptModal] = useState<boolean>(false);
  const [showRecordPaymentModal, setShowRecordPaymentModal] = useState<boolean>(false);
  const [selectedAssignmentForPayment, setSelectedAssignmentForPayment] = useState<any>(null);

  // Refunds state
  const [showRefundModal, setShowRefundModal] = useState<boolean>(false);
  const [selectedPaymentForRefund, setSelectedPaymentForRefund] = useState<any>(null);
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [refundReason, setRefundReason] = useState<string>('');
  const [processingRefund, setProcessingRefund] = useState<boolean>(false);

  // Adjustments state
  const [adjustments, setAdjustments] = useState<any[]>([]);
  const [loadingAdjustments, setLoadingAdjustments] = useState<boolean>(false);
  const [adjustmentSearch, setAdjustmentSearch] = useState<string>('');
  const [adjustmentTypeFilter, setAdjustmentTypeFilter] = useState<string>('ALL');

  // Common metadata
  const [batches, setBatches] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);

  // Form states
  const [newAssignment, setNewAssignment] = useState({
    studentId: '',
    feeStructureId: '',
    termLabel: '',
    academicYear: '2026-2027',
    baseAmount: 0,
    discountAmount: 0,
    discountReason: '',
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    installmentNo: null as number | null,
    components: [] as FeeComponentItem[],
  });

  const [newBatchAssignment, setNewBatchAssignment] = useState({
    batchId: '',
    feeStructureId: '',
    termLabel: '',
    academicYear: '2026-2027',
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    defaultDiscount: 0,
  });

  const [newPayment, setNewPayment] = useState({
    amountPaid: 0,
    method: 'CASH',
    transactionReference: '',
    remarks: '',
  });

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Initial load
  useEffect(() => {
    if (!isAdmin) return;
    loadDashboardData();
    loadBatches();
    loadStudents();
    loadFeeStructures();
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    if (activeTab === 'structures') loadFeeStructures();
    if (activeTab === 'assignments') loadAssignments();
    if (activeTab === 'payments') loadPayments();
    if (activeTab === 'adjustments') loadAdjustments();
  }, [activeTab, isAdmin]);

  const loadDashboardData = async () => {
    try {
      setLoadingDashboard(true);
      const [sumRes, colRes, outRes] = await Promise.all([
        apiFetch('/fees/reports/summary'),
        apiFetch('/fees/reports/collections'),
        apiFetch('/fees/reports/outstanding'),
      ]);
      if (sumRes.success) setSummary(sumRes.data);
      if (colRes.success) setCollectionsReport(colRes.data);
      if (outRes.success) setOutstandingReport(outRes.data);
    } catch (err: any) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setLoadingDashboard(false);
    }
  };

  const loadBatches = async () => {
    try {
      const res = await apiFetch('/academics/batches');
      if (res.success && res.data?.batches) setBatches(res.data.batches);
    } catch (e) {
      console.error(e);
    }
  };

  const loadStudents = async () => {
    try {
      const res = await apiFetch('/students');
      if (res.success && res.data?.students) setStudents(res.data.students);
    } catch (e) {
      console.error(e);
    }
  };

  const loadFeeStructures = async () => {
    try {
      setLoadingStructures(true);
      const res = await apiFetch('/fees/structures');
      if (res.success && res.data?.feeStructures) setFeeStructures(res.data.feeStructures);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingStructures(false);
    }
  };

  const loadAssignments = async () => {
    try {
      setLoadingAssignments(true);
      let query = '/fees/assignments?limit=100';
      if (assignmentStatusFilter) query += `&status=${assignmentStatusFilter}`;
      const res = await apiFetch(query);
      if (res.success && res.data?.assignments) setAssignments(res.data.assignments);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAssignments(false);
    }
  };

  const loadPayments = async () => {
    try {
      setLoadingPayments(true);
      const res = await apiFetch('/fees/payments?limit=100');
      if (res.success && res.data?.payments) setPayments(res.data.payments);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingPayments(false);
    }
  };

  const loadAdjustments = async () => {
    try {
      setLoadingAdjustments(true);
      const res = await apiFetch('/fees/adjustments?limit=100');
      if (res.success && res.data?.adjustments) setAdjustments(res.data.adjustments);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAdjustments(false);
    }
  };

  const openReceipt = async (paymentIdOrReceipt: string) => {
    try {
      const res = await apiFetch(`/fees/payments/${paymentIdOrReceipt}/receipt`);
      if (res.success && res.data?.receipt) {
        setActiveReceipt(res.data.receipt);
        setShowReceiptModal(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const openCreateStructureModal = (initialBatchId?: string) => {
    setEditingStructure(null);
    setStructureForm({
      batchId: initialBatchId || '',
      classGrade: '',
      courseName: '',
      name: '',
      description: '',
      academicYear: '2026-2027',
      frequency: 'MONTHLY',
      amount: 4500,
      dueDay: 10,
      isActive: true,
      components: [
        { name: 'Tuition & Live Classes', amount: 3500, category: 'TUITION' },
        { name: 'Study Material & Worksheets', amount: 500, category: 'MATERIALS' },
        { name: 'Monthly Mock Test Series', amount: 500, category: 'EXAMINATION' },
      ],
      installments: [],
    });
    setShowCreateStructureModal(true);
  };

  const openEditStructureModal = (fs: any) => {
    setEditingStructure(fs);
    setStructureForm({
      batchId: fs.batchId || '',
      classGrade: fs.classGrade || '',
      courseName: fs.courseName || '',
      name: fs.name || '',
      description: fs.description || '',
      academicYear: fs.academicYear || '2026-2027',
      frequency: fs.frequency || 'MONTHLY',
      amount: Number(fs.amount) || 0,
      dueDay: fs.dueDay || 10,
      isActive: fs.isActive !== false,
      components: Array.isArray(fs.componentsJson) && fs.componentsJson.length > 0
        ? fs.componentsJson
        : [{ name: 'Tuition Fee', amount: Number(fs.amount) || 0, category: 'TUITION' }],
      installments: Array.isArray(fs.installmentsJson) ? fs.installmentsJson : [],
    });
    setShowCreateStructureModal(true);
  };

  const handleToggleStructureActive = async (fs: any) => {
    try {
      setActionError(null);
      const res = await apiFetch(`/fees/structures/${fs.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !fs.isActive }),
      });
      if (res.success) {
        setActionSuccess(`Fee structure "${fs.name}" ${!fs.isActive ? 'activated' : 'deactivated'} successfully.`);
        loadFeeStructures();
      } else {
        setActionError(res.error || 'Failed to update fee structure status');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error updating status');
    }
  };

  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    // Calculate total from components if components exist
    let totalAmount = structureForm.amount;
    if (structureForm.components && structureForm.components.length > 0) {
      const componentSum = structureForm.components.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
      if (componentSum > 0) {
        totalAmount = componentSum;
      }
    }

    const payload: any = {
      ...structureForm,
      amount: totalAmount,
      batchId: structureForm.batchId ? structureForm.batchId : null,
      classGrade: structureForm.classGrade.trim() || null,
      courseName: structureForm.courseName.trim() || null,
      components: structureForm.components.filter(c => c.name.trim() && Number(c.amount) > 0),
      installments: structureForm.installments.filter(i => i.label.trim() && Number(i.amount) > 0),
    };

    try {
      const url = editingStructure ? `/fees/structures/${editingStructure.id}` : '/fees/structures';
      const method = editingStructure ? 'PATCH' : 'POST';

      const res = await apiFetch(url, {
        method,
        body: JSON.stringify(payload),
      });

      if (res.success) {
        setActionSuccess(editingStructure ? 'Fee structure updated successfully.' : 'Fee structure created successfully.');
        setShowCreateStructureModal(false);
        setEditingStructure(null);
        loadFeeStructures();
        loadDashboardData();
      } else {
        setActionError(res.error || 'Failed to save fee structure');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error saving fee structure');
    }
  };

  const onSelectStructureForAssign = (fsId: string) => {
    const fs = feeStructures.find(f => f.id === fsId);
    setSelectedStructureForAssign(fs || null);

    if (fs) {
      const baseAmt = Number(fs.amount) || 0;
      let defaultTerm = 'Term 1';
      const now = new Date();
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const curMonth = monthNames[now.getMonth()];
      const curYear = now.getFullYear();

      if (fs.frequency === 'MONTHLY') {
        defaultTerm = `${curMonth} ${curYear}`;
      } else if (fs.frequency === 'QUARTERLY') {
        const q = Math.floor(now.getMonth() / 3) + 1;
        defaultTerm = `Q${q} (${curYear})`;
      } else if (fs.frequency === 'TERM_WISE') {
        defaultTerm = 'Term 1';
      } else if (fs.frequency === 'ANNUAL') {
        defaultTerm = `Annual Fee ${fs.academicYear || curYear}`;
      } else if (fs.frequency === 'INSTALLMENT_BASED') {
        defaultTerm = 'Installment 1';
      } else if (fs.frequency === 'ONE_TIME') {
        defaultTerm = 'Admission & Registration Fee';
      }

      // Calculate reasonable due date
      const dueDay = fs.dueDay || 10;
      const targetDate = new Date();
      if (targetDate.getDate() > dueDay) {
        targetDate.setMonth(targetDate.getMonth() + 1);
      }
      targetDate.setDate(dueDay);
      const dueDateStr = targetDate.toISOString().split('T')[0];

      setNewAssignment(prev => ({
        ...prev,
        feeStructureId: fsId,
        termLabel: defaultTerm,
        academicYear: fs.academicYear || '2026-2027',
        baseAmount: baseAmt,
        dueDate: dueDateStr,
        components: Array.isArray(fs.componentsJson) ? fs.componentsJson : [{ name: 'Tuition Fee', amount: baseAmt }],
      }));
    } else {
      setNewAssignment(prev => ({
        ...prev,
        feeStructureId: '',
        baseAmount: 0,
        components: [],
      }));
    }
  };

  const handleAssignIndividual = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    if (newAssignment.discountAmount > 0 && !newAssignment.discountReason.trim()) {
      setActionError('A clear justification / reason is mandatory when granting a concession or discount.');
      return;
    }

    try {
      const res = await apiFetch('/fees/assignments', {
        method: 'POST',
        body: JSON.stringify(newAssignment),
      });
      if (res.success) {
        setActionSuccess('Fee assigned successfully to student.');
        setShowAssignModal(false);
        setSelectedStructureForAssign(null);
        setNewAssignment({
          studentId: '',
          feeStructureId: '',
          termLabel: '',
          academicYear: '2026-2027',
          baseAmount: 0,
          discountAmount: 0,
          discountReason: '',
          dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
          installmentNo: null,
          components: [],
        });
        loadAssignments();
        loadDashboardData();
      } else {
        setActionError(res.error || 'Failed to assign fee');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error assigning fee');
    }
  };

  const handleAssignBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    try {
      const res = await apiFetch('/fees/assignments/batch', {
        method: 'POST',
        body: JSON.stringify(newBatchAssignment),
      });
      if (res.success) {
        const { assignedCount, skippedCount } = res.data || {};
        setActionSuccess(`Batch fee assignment complete: ${assignedCount} assigned, ${skippedCount} skipped.`);
        setShowBatchAssignModal(false);
        setNewBatchAssignment({
          batchId: '',
          feeStructureId: '',
          termLabel: '',
          academicYear: '2026-2027',
          dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
          defaultDiscount: 0,
        });
        loadAssignments();
        loadDashboardData();
      } else {
        setActionError(res.error || 'Failed to assign batch fee');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error running batch assignment');
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignmentForPayment) return;
    setActionError(null);

    try {
      const res = await apiFetch(`/fees/assignments/${selectedAssignmentForPayment.id}/payments`, {
        method: 'POST',
        body: JSON.stringify(newPayment),
      });

      if (res.success) {
        setActionSuccess('Payment recorded and receipt generated.');
        setShowRecordPaymentModal(false);
        setSelectedAssignmentForPayment(null);
        loadAssignments();
        loadPayments();
        loadDashboardData();

        if (res.data?.payment?.id) {
          openReceipt(res.data.payment.id);
        }
      } else {
        setActionError(res.error || 'Failed to record payment');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error recording payment');
    }
  };

  const handleProcessRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPaymentForRefund) return;
    setProcessingRefund(true);
    setActionError(null);

    try {
      const res = await apiFetch(`/fees/payments/${selectedPaymentForRefund.id}/refunds`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(refundAmount),
          reason: refundReason,
        }),
      });

      if (res.success) {
        setActionSuccess(`Refund of ₹${refundAmount} recorded successfully.`);
        setShowRefundModal(false);
        setSelectedPaymentForRefund(null);
        setRefundAmount(0);
        setRefundReason('');
        loadPayments();
        loadAdjustments();
        loadDashboardData();
      } else {
        setActionError(res.error || 'Failed to process refund');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error processing refund');
    } finally {
      setProcessingRefund(false);
    }
  };

  const formatCurrency = (val: number | string | undefined) => {
    const num = Number(val || 0);
    return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-300 flex items-center gap-1 w-fit">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Fully Paid
          </span>
        );
      case 'PARTIALLY_PAID':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300 flex items-center gap-1 w-fit">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> Partially Paid
          </span>
        );
      case 'OVERDUE':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-300 flex items-center gap-1 w-fit">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" /> Overdue
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-50 text-slate-500 border border-slate-200 flex items-center gap-1 w-fit">
            <Clock className="w-3.5 h-3.5 text-slate-400" /> Pending
          </span>
        );
    }
  };

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Dark Executive Treasury Command Header */}
      <div className={`rounded-3xl bg-gradient-to-r ${theme.darkBgGradient} p-6 text-white shadow-lg overflow-hidden relative`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/15 text-blue-100 border border-white/20 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-300" /> Treasury &amp; Collections
              </span>
              {summary && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                  {Number(summary.totalAssigned || 0) > 0
                    ? `${Math.round((Number(summary.totalCollected || 0) / Number(summary.totalAssigned || 1)) * 100)}% Realized`
                    : '0% Realized'}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2.5">
              <CreditCard className="w-7 h-7 text-blue-200" /> Fees, Payments &amp; Financial Operations
            </h1>
            <p className="text-xs sm:text-sm text-slate-200/90">
              Exact-decimal financial tracking, instant receipt generation, batch fee rollouts, and audit-safe refunds.
            </p>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                onClick={() => {
                  setActionError(null);
                  openCreateStructureModal();
                }}
                className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-sm flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" /> New Fee Structure
              </button>
              <button
                onClick={() => {
                  setActionError(null);
                  loadFeeStructures();
                  setShowAssignModal(true);
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-slate-900 hover:bg-blue-50 shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 text-blue-600" /> Assign Fee to Student
              </button>
              <button
                onClick={() => {
                  setActionError(null);
                  loadFeeStructures();
                  setShowBatchAssignModal(true);
                }}
                className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Layers className="w-4 h-4" /> Assign to Batch
              </button>
            </div>
          )}
        </div>

        {/* Integrated Segmented Navigation Pill Bar */}
        <div className="mt-6 pt-4 border-t border-white/15 flex items-center gap-2 overflow-x-auto">
          {[
            { id: 'dashboard', label: 'Financial Dashboard', icon: TrendingUp },
            { id: 'assignments', label: 'Student Fee Assignments', icon: FileText, count: assignments.length },
            { id: 'payments', label: 'Payments & Receipts', icon: Receipt, count: payments.length },
            { id: 'structures', label: 'Fee Structures', icon: Layers, count: feeStructures.length },
            ...(isAdmin ? [{ id: 'adjustments', label: 'Refunds & Adjustments', icon: RotateCcw, count: adjustments.length }] : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-md'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-600' : ''}`} />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      isActive ? 'bg-blue-100 text-blue-700' : 'bg-white/15 text-white'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Global Alerts */}
      {actionSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {actionError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="text-rose-700 hover:text-rose-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-VIEW 1: FINANCIAL DASHBOARD (TREASURY OVERVIEW) */}
      {/* ========================================================================= */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {loadingDashboard ? (
            <div className="p-12 text-center text-slate-400 text-sm flex items-center justify-center gap-2 bg-white rounded-3xl border border-slate-200">
              <RefreshCw className="w-4 h-4 animate-spin text-slate-500" /> Loading financial reports...
            </div>
          ) : (
            (() => {
              const totalAssignedNum = Number(summary?.totalAssigned || 0);
              const totalCollectedNum = Number(summary?.totalCollected || 0);
              const totalOutstandingNum = Number(summary?.totalOutstanding || 0);
              const totalOverdueNum = Number(summary?.totalOverdue || 0);
              const collectedPct = totalAssignedNum > 0 ? Math.min(100, Math.round((totalCollectedNum / totalAssignedNum) * 100)) : 0;
              const overduePct = totalAssignedNum > 0 ? Math.min(100 - collectedPct, Math.round((totalOverdueNum / totalAssignedNum) * 100)) : 0;
              const pendingPct = Math.max(0, 100 - collectedPct - overduePct);
              const totalAccounts =
                (summary?.counts?.fullyPaid || 0) +
                (summary?.counts?.partiallyPaid || 0) +
                (summary?.counts?.pending || 0) +
                (summary?.counts?.overdue || 0);
              const overdueItems: any[] = Array.isArray(outstandingReport?.overdueAssignments)
                ? outstandingReport.overdueAssignments
                : Array.isArray(outstandingReport?.assignments)
                ? outstandingReport.assignments
                : [];

              return (
                <>
                  {/* Collection Health Progress Strip */}
                  <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                          <TrendingUp className="w-4 h-4 text-blue-600" /> Collection Health &amp; Realization
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {totalAssignedNum > 0
                            ? `${collectedPct}% of assigned fees realized across ${totalAccounts} student account${totalAccounts === 1 ? '' : 's'}.`
                            : 'Assign a fee structure to students or batches to start tracking live collection health.'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setAssignmentStatusFilter('OVERDUE');
                            setActiveTab('assignments');
                          }}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition cursor-pointer"
                        >
                          View Overdue ({summary?.counts?.overdue || 0})
                        </button>
                        <button
                          onClick={loadDashboardData}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Sync
                        </button>
                      </div>
                    </div>

                    <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex">
                      {totalAssignedNum > 0 ? (
                        <>
                          <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${collectedPct}%` }} title={`Collected: ${collectedPct}%`} />
                          <div className="bg-amber-400 h-full transition-all duration-500" style={{ width: `${pendingPct}%` }} title={`Pending: ${pendingPct}%`} />
                          <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${overduePct}%` }} title={`Overdue: ${overduePct}%`} />
                        </>
                      ) : (
                        <div className="bg-slate-200 h-full w-full" />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600">
                      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Collected ({collectedPct}%)</span>
                      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Pending / Partial ({totalAssignedNum > 0 ? pendingPct : 0}%)</span>
                      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Overdue ({overduePct}%)</span>
                    </div>
                  </div>

                  {/* Primary KPIs with Left Accent Bars */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-5 rounded-3xl bg-white border border-slate-200 border-l-4 border-l-slate-700 shadow-sm space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Total Fees Assigned</span>
                        <DollarSign className="w-4 h-4 text-slate-400" />
                      </div>
                      <div className="text-2xl font-black text-slate-900">{formatCurrency(summary?.totalAssigned)}</div>
                      <div className="text-[11px] text-slate-500">{totalAccounts} active ledger accounts</div>
                    </div>

                    <div className="p-5 rounded-3xl bg-white border border-emerald-200 border-l-4 border-l-emerald-500 shadow-sm space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">Net Fees Collected</span>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="text-2xl font-black text-emerald-700">{formatCurrency(summary?.totalCollected)}</div>
                      <div className="text-[11px] text-emerald-700">Realized collections ({collectedPct}%)</div>
                    </div>

                    <div className="p-5 rounded-3xl bg-white border border-amber-200 border-l-4 border-l-amber-500 shadow-sm space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">Total Outstanding</span>
                        <Clock className="w-4 h-4 text-amber-600" />
                      </div>
                      <div className="text-2xl font-black text-amber-700">{formatCurrency(summary?.totalOutstanding)}</div>
                      <div className="text-[11px] text-amber-700">Pending &amp; partial student dues</div>
                    </div>

                    <div className="p-5 rounded-3xl bg-white border border-rose-200 border-l-4 border-l-rose-500 shadow-sm space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-800">Overdue Dues</span>
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                      </div>
                      <div className="text-2xl font-black text-rose-700">{formatCurrency(summary?.totalOverdue)}</div>
                      <div className="text-[11px] text-rose-700">{summary?.counts?.overdue || 0} overdue student accounts</div>
                    </div>
                  </div>

                  {/* Interactive Status Breakdown & Payment Channel Mix */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Clickable Account Status Breakdown */}
                    <div className="lg:col-span-5 p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">Account Status Breakdown</h3>
                        <span className="text-[10px] font-bold text-slate-400">Click to filter</span>
                      </div>
                      <div className="space-y-2.5">
                        {[
                          { key: 'PAID', label: 'Fully Paid Accounts', count: summary?.counts?.fullyPaid || 0, icon: CheckCircle2, bar: 'bg-emerald-500', box: 'bg-emerald-50/70 border-emerald-200 hover:bg-emerald-50 text-emerald-900' },
                          { key: 'PARTIALLY_PAID', label: 'Partially Paid Accounts', count: summary?.counts?.partiallyPaid || 0, icon: Clock, bar: 'bg-amber-500', box: 'bg-amber-50/70 border-amber-200 hover:bg-amber-50 text-amber-900' },
                          { key: 'PENDING', label: 'Pending Accounts', count: summary?.counts?.pending || 0, icon: Clock, bar: 'bg-slate-400', box: 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800' },
                          { key: 'OVERDUE', label: 'Overdue Accounts', count: summary?.counts?.overdue || 0, icon: AlertCircle, bar: 'bg-rose-500', box: 'bg-rose-50/70 border-rose-200 hover:bg-rose-50 text-rose-900' },
                        ].map((row) => {
                          const Icon = row.icon;
                          const pct = totalAccounts > 0 ? Math.round((row.count / totalAccounts) * 100) : 0;
                          return (
                            <button
                              key={row.key}
                              type="button"
                              onClick={() => {
                                setAssignmentStatusFilter(row.key);
                                setActiveTab('assignments');
                              }}
                              className={`w-full text-left p-3 rounded-2xl border transition cursor-pointer space-y-1.5 ${row.box}`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold flex items-center gap-2">
                                  <Icon className="w-4 h-4" /> {row.label}
                                </span>
                                <span className="text-sm font-black">
                                  {row.count} <span className="text-[10px] font-semibold opacity-70">({pct}%)</span>
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-white/80 overflow-hidden">
                                <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${pct}%` }} />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Collections by Payment Method + Priority Dues */}
                    <div className="lg:col-span-7 space-y-5">
                      <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">Payment Channel Distribution</h3>
                          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                            {collectionsReport?.transactionCount || 0} Transactions
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
                          {[
                            { id: 'CASH', label: 'Cash', accent: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700' },
                            { id: 'UPI', label: 'UPI', accent: 'bg-indigo-500', pill: 'bg-indigo-50 text-indigo-700' },
                            { id: 'BANK_TRANSFER', label: 'Bank Transfer', accent: 'bg-blue-500', pill: 'bg-blue-50 text-blue-700' },
                            { id: 'CHEQUE', label: 'Cheque', accent: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700' },
                            { id: 'ONLINE', label: 'Online', accent: 'bg-purple-500', pill: 'bg-purple-50 text-purple-700' },
                          ].map((ch) => {
                            const data = collectionsReport?.methodBreakdown?.[ch.id] || { count: 0, total: 0 };
                            const sharePct = totalCollectedNum > 0 ? Math.round((Number(data.total || 0) / totalCollectedNum) * 100) : 0;
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => {
                                  setPaymentMethodFilter(ch.id);
                                  setActiveTab('payments');
                                }}
                                title={`Filter Payments & Receipts by ${ch.label}`}
                                className="text-left p-3.5 rounded-2xl bg-slate-50/80 hover:bg-white border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all flex flex-col justify-between gap-2.5 cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-1.5 w-full">
                                  <span className="text-[10px] uppercase font-extrabold text-slate-600 tracking-wider whitespace-nowrap truncate">
                                    {ch.label}
                                  </span>
                                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black shrink-0 ${ch.pill}`}>
                                    {sharePct}%
                                  </span>
                                </div>
                                <span className="text-base font-black text-slate-900 block tracking-tight">
                                  {formatCurrency(data.total)}
                                </span>
                                <div className="space-y-1.5 w-full">
                                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                                    <div className={`h-full rounded-full ${ch.accent}`} style={{ width: `${sharePct}%` }} />
                                  </div>
                                  <span className="text-[10px] font-semibold text-slate-500 block">{data.count} receipts</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {summary?.totalRefunds > 0 && (
                          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between">
                            <span className="font-semibold">Total Authorized Refunds Processed</span>
                            <span className="font-black">{formatCurrency(summary.totalRefunds)}</span>
                          </div>
                        )}
                      </div>

                      {/* Priority Overdue Watchlist */}
                      <div className="p-5 rounded-3xl bg-slate-900 text-white shadow-sm space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" /> Priority Collections Watchlist
                          </h4>
                          <button
                            onClick={() => setActiveTab('assignments')}
                            className="text-[11px] font-bold text-blue-300 hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            Open Ledger <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>

                        {overdueItems.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {overdueItems.slice(0, 4).map((item: any) => (
                              <div key={item.id} className="p-3 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="text-xs font-bold truncate">
                                    {item.student?.firstName} {item.student?.lastName}
                                  </div>
                                  <div className="text-[10px] text-slate-300 truncate">{item.termLabel}</div>
                                </div>
                                <span className="text-xs font-black text-rose-300 shrink-0">
                                  {formatCurrency(item.remainingBalance)}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-1">
                            <p className="text-xs text-slate-300">
                              No overdue accounts flagged. Use quick actions to configure fee plans or roll out batch dues.
                            </p>
                            <button
                              onClick={() => {
                                loadFeeStructures();
                                setShowBatchAssignModal(true);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white shrink-0 cursor-pointer"
                            >
                              Roll Out Batch Fees
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              );
            })()
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-VIEW 2: STUDENT FEE ASSIGNMENTS (LEDGER & QUICK COLLECT) */}
      {/* ========================================================================= */}
      {activeTab === 'assignments' && (() => {
        const filteredAssignments = assignments.filter((a) => {
          const effStatus = a.calculatedStatus || a.status;
          if (assignmentStatusFilter && effStatus !== assignmentStatusFilter) return false;
          if (!assignmentSearch) return true;
          const s = a.student;
          const fullName = `${s?.firstName || ''} ${s?.lastName || ''}`.toLowerCase();
          const adm = (s?.admissionNumber || '').toLowerCase();
          const term = (a.termLabel || '').toLowerCase();
          return (
            fullName.includes(assignmentSearch.toLowerCase()) ||
            adm.includes(assignmentSearch.toLowerCase()) ||
            term.includes(assignmentSearch.toLowerCase())
          );
        });

        const totalPayable = filteredAssignments.reduce((acc, a) => acc + Number(a.finalAmount || 0), 0);
        const totalPaid = filteredAssignments.reduce((acc, a) => acc + Number(a.netPaid || 0), 0);
        const totalBalance = filteredAssignments.reduce((acc, a) => acc + Number(a.remainingBalance || 0), 0);

        return (
          <div className="space-y-4">
            {/* Filter & Action Toolbar */}
            <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search student, admission no, or term..."
                    value={assignmentSearch}
                    onChange={(e) => setAssignmentSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() =>
                      exportStyledExcel({
                        filename: `student-fee-assignments-${new Date().toISOString().slice(0, 10)}.xlsx`,
                        sheetName: 'Fee Assignments',
                        title: 'TuitionOS — Student Fee Assignments & Dues Report',
                        subtitle: assignmentStatusFilter
                          ? `Filter: ${assignmentStatusFilter.replace(/_/g, ' ')}`
                          : 'All Student Fee Accounts',
                        columns: [
                          { header: 'Student Name', key: 'student', type: 'text', minWidth: 22 },
                          { header: 'Admission No', key: 'admissionNo', type: 'code', minWidth: 16 },
                          { header: 'Fee Structure', key: 'feeStructure', type: 'text', minWidth: 22 },
                          { header: 'Term & Academic Year', key: 'term', type: 'text', minWidth: 24 },
                          { header: 'Payable (₹)', key: 'payable', type: 'currency', summarize: true },
                          { header: 'Paid (₹)', key: 'paid', type: 'currency', summarize: true },
                          { header: 'Balance (₹)', key: 'balance', type: 'currency', summarize: true },
                          { header: 'Due Date', key: 'dueDate', type: 'date', minWidth: 16 },
                          { header: 'Status', key: 'status', type: 'status', minWidth: 16 },
                        ],
                        rows: filteredAssignments.map((a) => ({
                          student: `${a.student?.firstName || ''} ${a.student?.lastName || ''}`.trim(),
                          admissionNo: a.student?.admissionNumber || '',
                          feeStructure: a.feeStructure?.name || '',
                          term: `${a.termLabel} (${a.academicYear})`,
                          payable: Number(a.finalAmount || 0),
                          paid: Number(a.netPaid || 0),
                          balance: Number(a.remainingBalance || 0),
                          dueDate: a.dueDate,
                          status: a.calculatedStatus || a.status,
                        })),
                      })
                    }
                    disabled={filteredAssignments.length === 0}
                    className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Excel
                  </button>
                  <button
                    onClick={loadAssignments}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                    title="Refresh assignments"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh
                  </button>
                </div>
              </div>

              {/* Status Pill Filters + Live Totals */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { value: '', label: 'All Accounts' },
                    { value: 'PAID', label: 'Fully Paid' },
                    { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
                    { value: 'PENDING', label: 'Pending' },
                    { value: 'OVERDUE', label: 'Overdue' },
                  ].map((pill) => (
                    <button
                      key={pill.value || 'ALL'}
                      type="button"
                      onClick={() => setAssignmentStatusFilter(pill.value)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        assignmentStatusFilter === pill.value
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                {filteredAssignments.length > 0 && (
                  <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600 flex-wrap">
                    <span>{filteredAssignments.length} accounts</span>
                    <span className="text-slate-300">•</span>
                    <span>Payable: <strong className="text-slate-900">{formatCurrency(totalPayable)}</strong></span>
                    <span className="text-slate-300">•</span>
                    <span>Paid: <strong className="text-emerald-700">{formatCurrency(totalPaid)}</strong></span>
                    <span className="text-slate-300">•</span>
                    <span>Due: <strong className="text-amber-700">{formatCurrency(totalBalance)}</strong></span>
                  </div>
                )}
              </div>
            </div>

            {loadingAssignments ? (
              <div className="p-12 text-center text-slate-400 text-sm bg-white rounded-3xl border border-slate-200">Loading fee assignments...</div>
            ) : filteredAssignments.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 text-slate-500 text-sm shadow-sm space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="font-bold text-slate-900">No student fee assignments match your filter</div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Assign a fee structure to an individual student or roll out dues to an entire batch in one click.
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      loadFeeStructures();
                      setShowAssignModal(true);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer"
                  >
                    + Assign to Student
                  </button>
                  <button
                    onClick={() => {
                      loadFeeStructures();
                      setShowBatchAssignModal(true);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                  >
                    Assign to Batch
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-bold">
                      <tr>
                        <th className="py-3.5 px-4">Student</th>
                        <th className="py-3.5 px-4">Fee Structure &amp; Term</th>
                        <th className="py-3.5 px-4">Progress</th>
                        <th className="py-3.5 px-4">Payable</th>
                        <th className="py-3.5 px-4">Paid</th>
                        <th className="py-3.5 px-4">Balance</th>
                        <th className="py-3.5 px-4">Due Date</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAssignments.map((a) => {
                        const finalAmt = Number(a.finalAmount || 0);
                        const paidAmt = Number(a.netPaid || 0);
                        const pct = finalAmt > 0 ? Math.min(100, Math.round((paidAmt / finalAmt) * 100)) : 0;
                        return (
                          <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900">
                                {a.student?.firstName} {a.student?.lastName}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                Adm: {a.student?.admissionNumber}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">{a.feeStructure?.name}</div>
                              <div className="text-[11px] text-slate-500 font-medium">{a.termLabel} ({a.academicYear})</div>
                            </td>
                            <td className="py-3 px-4 min-w-[110px]">
                              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
                                <span>{pct}%</span>
                                {Number(a.discountAmount || 0) > 0 && (
                                  <span className="text-emerald-700">-{formatCurrency(a.discountAmount)}</span>
                                )}
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                              </div>
                            </td>
                            <td className="py-3 px-4 font-bold text-slate-900">{formatCurrency(a.finalAmount)}</td>
                            <td className="py-3 px-4 text-emerald-800 font-semibold">{formatCurrency(a.netPaid)}</td>
                            <td className="py-3 px-4 font-black text-amber-800">{formatCurrency(a.remainingBalance)}</td>
                            <td className="py-3 px-4 text-slate-500">
                              {new Date(a.dueDate).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </td>
                            <td className="py-3 px-4">{getStatusBadge(a.calculatedStatus || a.status)}</td>
                            <td className="py-3 px-4 text-right">
                              {a.remainingBalance > 0 ? (
                                <button
                                  onClick={() => {
                                    setSelectedAssignmentForPayment(a);
                                    setNewPayment({
                                      amountPaid: a.remainingBalance,
                                      method: 'CASH',
                                      transactionReference: '',
                                      remarks: `Payment for ${a.termLabel}`,
                                    });
                                    setActionError(null);
                                    setShowRecordPaymentModal(true);
                                  }}
                                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all cursor-pointer"
                                >
                                  Collect
                                </button>
                              ) : (
                                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">Settled</span>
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
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* SUB-VIEW 3: PAYMENTS & RECEIPTS */}
      {/* ========================================================================= */}
      {activeTab === 'payments' && (() => {
        const filteredPayments = payments.filter((p) => {
          if (paymentMethodFilter !== 'ALL' && p.method !== paymentMethodFilter) return false;
          if (!paymentSearch) return true;
          const q = paymentSearch.toLowerCase();
          const studentName = `${p.student?.firstName || ''} ${p.student?.lastName || ''}`.toLowerCase();
          const receipt = (p.receiptNumber || '').toLowerCase();
          const ref = (p.transactionReference || '').toLowerCase();
          return studentName.includes(q) || receipt.includes(q) || ref.includes(q);
        });

        const totalFilteredPaid = filteredPayments.reduce((acc, p) => acc + Number(p.amountPaid || 0), 0);

        return (
          <div className="space-y-4">
            <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-blue-600" /> Authoritative Payment History
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {filteredPayments.length} receipt{filteredPayments.length === 1 ? '' : 's'} totaling{' '}
                    <strong className="text-emerald-700">{formatCurrency(totalFilteredPaid)}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Receipt #, student, or ref..."
                      value={paymentSearch}
                      onChange={(e) => setPaymentSearch(e.target.value)}
                      className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <button
                    onClick={() =>
                      exportStyledExcel({
                        filename: `payments-receipts-${new Date().toISOString().slice(0, 10)}.xlsx`,
                        sheetName: 'Payment Receipts',
                        title: 'TuitionOS — Fee Payments & Receipts Ledger',
                        subtitle: 'Verified Collections & Transaction References',
                        columns: [
                          { header: 'Receipt No', key: 'receiptNo', type: 'code', minWidth: 20 },
                          { header: 'Student Name', key: 'student', type: 'text', minWidth: 22 },
                          { header: 'Fee Period', key: 'period', type: 'text', minWidth: 26 },
                          { header: 'Amount Paid (₹)', key: 'amount', type: 'currency', summarize: true },
                          { header: 'Method', key: 'method', type: 'code', minWidth: 14 },
                          { header: 'Reference', key: 'reference', type: 'text', minWidth: 20 },
                          { header: 'Payment Date', key: 'paidAt', type: 'date', minWidth: 16 },
                          { header: 'Recorded By', key: 'recordedBy', type: 'text', minWidth: 18 },
                        ],
                        rows: filteredPayments.map((p) => ({
                          receiptNo: p.receiptNumber,
                          student: `${p.student?.firstName || ''} ${p.student?.lastName || ''}`.trim(),
                          period: `${p.feeAssignment?.feeStructure?.name || ''} (${p.feeAssignment?.termLabel || ''})`,
                          amount: Number(p.amountPaid || 0),
                          method: p.method,
                          reference: p.transactionReference || 'N/A',
                          paidAt: p.paidAt,
                          recordedBy: p.recordedBy?.fullName || '',
                        })),
                      })
                    }
                    disabled={filteredPayments.length === 0}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Excel
                  </button>
                  <button
                    onClick={loadPayments}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
                {['ALL', 'CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'ONLINE'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethodFilter(m)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      paymentMethodFilter === m
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {m === 'ALL' ? 'All Methods' : m.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {loadingPayments ? (
              <div className="p-12 text-center text-slate-400 text-sm bg-white rounded-3xl border border-slate-200">Loading payments...</div>
            ) : filteredPayments.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 text-slate-500 text-sm shadow-sm space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center">
                  <Receipt className="w-6 h-6" />
                </div>
                <div className="font-bold text-slate-900">No payments recorded yet</div>
                <p className="text-xs text-slate-500">Collect fees from Student Fee Assignments to generate official receipts.</p>
              </div>
            ) : (
              <div className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-bold">
                      <tr>
                        <th className="py-3.5 px-4">Receipt No</th>
                        <th className="py-3.5 px-4">Student</th>
                        <th className="py-3.5 px-4">Fee Period</th>
                        <th className="py-3.5 px-4">Amount Paid</th>
                        <th className="py-3.5 px-4">Method</th>
                        <th className="py-3.5 px-4">Reference</th>
                        <th className="py-3.5 px-4">Recorded Date</th>
                        <th className="py-3.5 px-4">Recorded By</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPayments.map((p) => {
                        const refundedTotal = (p.adjustments || [])
                          .filter((adj: any) => adj.adjustmentType === 'REFUND')
                          .reduce((acc: number, cur: any) => acc + Number(cur.amount), 0);
                        const netRetained = Number(p.amountPaid) - refundedTotal;

                        return (
                          <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4 font-mono font-bold text-blue-600">{p.receiptNumber}</td>
                            <td className="py-3 px-4 font-semibold text-slate-900">
                              {p.student?.firstName} {p.student?.lastName}
                            </td>
                            <td className="py-3 px-4 text-slate-500">
                              {p.feeAssignment?.feeStructure?.name} ({p.feeAssignment?.termLabel})
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-bold text-emerald-800">{formatCurrency(p.amountPaid)}</span>
                              {refundedTotal > 0 && (
                                <span className="block text-[10px] text-rose-800">
                                  Refunded: {formatCurrency(refundedTotal)}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                {p.method}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                              {p.transactionReference || 'N/A'}
                            </td>
                            <td className="py-3 px-4 text-slate-500">
                              {new Date(p.paidAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="py-3 px-4 text-slate-900">{p.recordedBy?.fullName}</td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => openReceipt(p.id)}
                                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-600/10 hover:bg-blue-600 text-blue-600 hover:text-white border border-slate-200 transition-all flex items-center gap-1 shadow-sm cursor-pointer"
                                >
                                  <Printer className="w-3 h-3" /> Receipt
                                </button>

                                {isAdmin && netRetained > 0 && (
                                  <button
                                    onClick={() => {
                                      setSelectedPaymentForRefund(p);
                                      setRefundAmount(netRetained);
                                      setRefundReason('');
                                      setShowRefundModal(true);
                                    }}
                                    className="px-2 py-1 rounded-lg text-xs font-semibold bg-rose-50 hover:bg-rose-600 text-rose-800 hover:text-white border border-rose-200 transition-all shadow-sm cursor-pointer"
                                    title="Authorized Refund"
                                  >
                                    Refund
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* SUB-VIEW 4: FEE STRUCTURES (PLAN BLUEPRINTS) */}
      {/* ========================================================================= */}
      {activeTab === 'structures' && (
        <div className="space-y-4">
          <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" /> Institute Fee Configurations &amp; Templates
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Standard reusable fee plans, itemized breakdowns, installment schedules, and billing cycles.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => openCreateStructureModal()}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Fee Structure
                </button>
              </div>
            </div>

            {/* Search & Frequency Pill Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search structures by name, class, or course..."
                  value={structureSearch}
                  onChange={(e) => setStructureSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { value: 'ALL', label: 'All' },
                  { value: 'MONTHLY', label: 'Monthly' },
                  { value: 'QUARTERLY', label: 'Quarterly' },
                  { value: 'TERM_WISE', label: 'Term-wise' },
                  { value: 'ANNUAL', label: 'Annual' },
                  { value: 'COURSE_BASED', label: 'Course' },
                  { value: 'INSTALLMENT_BASED', label: 'Installment' },
                  { value: 'ONE_TIME', label: 'One-time' },
                ].map((freq) => (
                  <button
                    key={freq.value}
                    type="button"
                    onClick={() => setStructureFreqFilter(freq.value)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      structureFreqFilter === freq.value
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {freq.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loadingStructures ? (
            <div className="p-12 text-center text-slate-400 text-sm animate-pulse bg-white rounded-3xl border border-slate-200">Loading fee structures...</div>
          ) : feeStructures.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 text-slate-400 text-sm shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 mx-auto flex items-center justify-center text-blue-600">
                <Layers className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-900">No Fee Structures Configured Yet</h4>
              <p className="text-xs max-w-md mx-auto text-slate-500">
                Define reusable fee templates with itemized components (tuition, materials, exams) for monthly, term, or installment billing.
              </p>
              <button
                onClick={() => openCreateStructureModal()}
                className="mt-2 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Create First Fee Structure
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {feeStructures
                .filter((fs) => {
                  if (structureFreqFilter !== 'ALL' && fs.frequency !== structureFreqFilter) return false;
                  if (structureSearch) {
                    const q = structureSearch.toLowerCase();
                    const matchName = fs.name?.toLowerCase().includes(q);
                    const matchGrade = fs.classGrade?.toLowerCase().includes(q);
                    const matchCourse = fs.courseName?.toLowerCase().includes(q);
                    const matchBatch = fs.batch?.name?.toLowerCase().includes(q);
                    return matchName || matchGrade || matchCourse || matchBatch;
                  }
                  return true;
                })
                .map((fs) => {
                  const comps = Array.isArray(fs.componentsJson) ? fs.componentsJson : [];
                  const installments = Array.isArray(fs.installmentsJson) ? fs.installmentsJson : [];

                  return (
                    <div
                      key={fs.id}
                      className={`rounded-3xl bg-white border shadow-sm overflow-hidden transition-all flex flex-col justify-between hover:shadow-md ${
                        fs.isActive ? 'border-slate-200' : 'border-gray-200 opacity-75 bg-gray-50/50'
                      }`}
                    >
                      {/* Blueprint Price Header */}
                      <div>
                        <div className="p-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-white/15 text-blue-200 uppercase">
                                {fs.frequency?.replace('_', ' ')}
                              </span>
                              {fs.classGrade && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white/10 text-slate-200">
                                  {fs.classGrade}
                                </span>
                              )}
                              {fs.courseName && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-400/20 text-indigo-200">
                                  {fs.courseName}
                                </span>
                              )}
                            </div>
                            <h4 className="text-base font-extrabold text-white leading-tight truncate pt-0.5">{fs.name}</h4>
                            <p className="text-[11px] text-slate-300">
                              {fs.batch?.name ? (
                                <span>Batch: <strong className="text-white">{fs.batch.name}</strong></span>
                              ) : (
                                <span className="text-emerald-300 font-semibold">Institute-Wide (All Batches)</span>
                              )}
                              {' • '}{fs.academicYear}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-lg font-black text-emerald-300 block">{formatCurrency(fs.amount)}</span>
                            {fs.dueDay && (
                              <span className="text-[10px] text-slate-300 block">Due: {fs.dueDay}th</span>
                            )}
                          </div>
                        </div>

                        <div className="p-4 space-y-3">
                          {fs.description && (
                            <p className="text-xs text-slate-500">{fs.description}</p>
                          )}

                          {/* Component Breakdown Pills */}
                          {comps.length > 0 && (
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                Fee Components ({comps.length}):
                              </span>
                              <div className="space-y-1">
                                {comps.map((c: any, cIdx: number) => (
                                  <div key={cIdx} className="flex items-center justify-between text-xs text-slate-700 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-100">
                                    <span className="truncate pr-2 font-medium">{c.name}</span>
                                    <span className="font-bold text-slate-900 shrink-0">{formatCurrency(c.amount)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Installments Schedule Preview */}
                          {installments.length > 0 && (
                            <div className="pt-2 border-t border-slate-100 space-y-1">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                Installments Schedule ({installments.length}):
                              </span>
                              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                                {installments.map((inst: any, iIdx: number) => (
                                  <div key={iIdx} className="p-2 rounded-xl bg-amber-50/70 border border-amber-200/70 text-amber-900">
                                    <div className="font-semibold truncate">{inst.label}</div>
                                    <div className="font-bold text-amber-800">{formatCurrency(inst.amount)}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-[11px] font-semibold text-slate-500">
                          {fs._count?.assignments || 0} active assignments
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleToggleStructureActive(fs)}
                            className={`px-2 py-1 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1 cursor-pointer ${
                              fs.isActive
                                ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            }`}
                            title={fs.isActive ? 'Deactivate this template' : 'Activate this template'}
                          >
                            {fs.isActive ? <ToggleRight className="w-3.5 h-3.5 text-emerald-700" /> : <ToggleLeft className="w-3.5 h-3.5 text-gray-500" />}
                            {fs.isActive ? 'Active' : 'Inactive'}
                          </button>

                          <button
                            onClick={() => openEditStructureModal(fs)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white hover:bg-blue-600 text-blue-600 hover:text-white border border-slate-200 transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" /> Edit
                          </button>

                          <button
                            onClick={() => {
                              onSelectStructureForAssign(fs.id);
                              setShowAssignModal(true);
                            }}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Assign
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-VIEW 5: REFUNDS & ADJUSTMENTS AUDIT */}
      {/* ========================================================================= */}
      {activeTab === 'adjustments' && isAdmin && (() => {
        const filteredAdjustments = adjustments.filter((adj) => {
          if (adjustmentTypeFilter !== 'ALL' && adj.adjustmentType !== adjustmentTypeFilter) return false;
          if (!adjustmentSearch) return true;
          const q = adjustmentSearch.toLowerCase();
          const stName = adj.payment?.student
            ? `${adj.payment.student.firstName} ${adj.payment.student.lastName}`.toLowerCase()
            : adj.feeAssignment?.student
            ? `${adj.feeAssignment.student.firstName} ${adj.feeAssignment.student.lastName}`.toLowerCase()
            : '';
          const ref = (adj.payment?.receiptNumber || adj.feeAssignment?.termLabel || '').toLowerCase();
          const reason = (adj.reason || '').toLowerCase();
          return stName.includes(q) || ref.includes(q) || reason.includes(q);
        });

        return (
          <div className="space-y-4">
            <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-rose-600" /> Financial Adjustments &amp; Audit Trail
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Immutable record of authorized refunds, fee waivers, and manual adjustments.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search student, receipt, reason..."
                      value={adjustmentSearch}
                      onChange={(e) => setAdjustmentSearch(e.target.value)}
                      className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <button
                    onClick={() =>
                      exportStyledExcel({
                        filename: `financial-adjustments-${new Date().toISOString().slice(0, 10)}.xlsx`,
                        sheetName: 'Financial Adjustments',
                        title: 'TuitionOS — Financial Adjustments & Waivers Audit',
                        subtitle: 'Authorized Discounts, Waivers & Refunds Log',
                        columns: [
                          { header: 'Date', key: 'date', type: 'date', minWidth: 16 },
                          { header: 'Adjustment Type', key: 'type', type: 'status', minWidth: 18 },
                          { header: 'Student Name', key: 'student', type: 'text', minWidth: 22 },
                          { header: 'Reference', key: 'reference', type: 'code', minWidth: 20 },
                          { header: 'Amount (₹)', key: 'amount', type: 'currency', summarize: true },
                          { header: 'Reason', key: 'reason', type: 'text', minWidth: 28 },
                          { header: 'Authorized By', key: 'authorizedBy', type: 'text', minWidth: 18 },
                        ],
                        rows: filteredAdjustments.map((adj) => ({
                          date: adj.createdAt,
                          type: adj.adjustmentType,
                          student: adj.payment?.student
                            ? `${adj.payment.student.firstName} ${adj.payment.student.lastName}`
                            : adj.feeAssignment?.student
                            ? `${adj.feeAssignment.student.firstName} ${adj.feeAssignment.student.lastName}`
                            : 'N/A',
                          reference: adj.payment?.receiptNumber || adj.feeAssignment?.termLabel || 'N/A',
                          amount: Number(adj.amount || 0),
                          reason: adj.reason || '',
                          authorizedBy: adj.authorizedBy?.fullName || '',
                        })),
                      })
                    }
                    disabled={filteredAdjustments.length === 0}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Excel Audit
                  </button>
                  <button
                    onClick={loadAdjustments}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
                {[
                  { value: 'ALL', label: 'All Entries' },
                  { value: 'REFUND', label: 'Refunds' },
                  { value: 'DISCOUNT', label: 'Discounts / Waivers' },
                ].map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setAdjustmentTypeFilter(t.value)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      adjustmentTypeFilter === t.value
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {loadingAdjustments ? (
              <div className="p-12 text-center text-slate-400 text-sm bg-white rounded-3xl border border-slate-200">Loading adjustments...</div>
            ) : filteredAdjustments.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 text-slate-500 text-sm shadow-sm space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="font-bold text-slate-900">No adjustments or refunds recorded</div>
                <p className="text-xs text-slate-500">All authorized refunds and fee adjustments appear here with full audit attribution.</p>
              </div>
            ) : (
              <div className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-bold">
                      <tr>
                        <th className="py-3.5 px-4">Date</th>
                        <th className="py-3.5 px-4">Type</th>
                        <th className="py-3.5 px-4">Student</th>
                        <th className="py-3.5 px-4">Reference / Receipt</th>
                        <th className="py-3.5 px-4">Amount</th>
                        <th className="py-3.5 px-4">Reason</th>
                        <th className="py-3.5 px-4">Authorized By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAdjustments.map((adj) => (
                        <tr key={adj.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4 text-slate-500">
                            {new Date(adj.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                adj.adjustmentType === 'REFUND'
                                  ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                  : 'bg-slate-200/40 text-blue-600 border border-slate-300'
                              }`}
                            >
                              {adj.adjustmentType}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {adj.payment?.student
                              ? `${adj.payment.student.firstName} ${adj.payment.student.lastName}`
                              : adj.feeAssignment?.student
                              ? `${adj.feeAssignment.student.firstName} ${adj.feeAssignment.student.lastName}`
                              : 'N/A'}
                          </td>
                          <td className="py-3 px-4 font-mono text-blue-600">
                            {adj.payment?.receiptNumber || adj.feeAssignment?.termLabel || 'N/A'}
                          </td>
                          <td className="py-3 px-4 font-bold text-rose-800">{formatCurrency(adj.amount)}</td>
                          <td className="py-3 px-4 text-slate-500">{adj.reason}</td>
                          <td className="py-3 px-4 text-slate-900">{adj.authorizedBy?.fullName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 1: RECORD PAYMENT */}
      {/* ========================================================================= */}
      {showRecordPaymentModal && selectedAssignmentForPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Dark Executive Header */}
            <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} text-white flex items-center justify-between gap-4 shrink-0`}>
              <div>
                <h3 className="text-lg font-black flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-emerald-300" /> Record Offline / Manual Fee Payment
                </h3>
                <p className="text-xs text-slate-200/90 mt-0.5">
                  {selectedAssignmentForPayment.student?.firstName} {selectedAssignmentForPayment.student?.lastName} • {selectedAssignmentForPayment.termLabel}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="hidden sm:block text-right px-3.5 py-1.5 rounded-2xl bg-white/15 border border-white/20">
                  <span className="text-[10px] uppercase font-bold text-slate-200 block">Outstanding Due</span>
                  <span className="text-base font-black text-amber-300">
                    {formatCurrency(selectedAssignmentForPayment.remainingBalance)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRecordPaymentModal(false)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleRecordPayment} className="flex-1 flex flex-col min-h-0 text-sm">
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {/* Amount + Quick Presets */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Amount Received (₹) <span className="text-rose-600">*</span>
                    </label>
                    <span className="text-xs text-slate-500">
                      Max: <strong className="text-slate-900">{formatCurrency(selectedAssignmentForPayment.remainingBalance)}</strong>
                    </span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={selectedAssignmentForPayment.remainingBalance}
                    required
                    value={newPayment.amountPaid}
                    onChange={(e) => setNewPayment({ ...newPayment, amountPaid: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 text-slate-900 font-black text-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-500">Quick Fill:</span>
                    {[
                      { label: 'Full Balance (100%)', val: Number(selectedAssignmentForPayment.remainingBalance || 0) },
                      { label: 'Half (50%)', val: Math.round(Number(selectedAssignmentForPayment.remainingBalance || 0) * 0.5) },
                      { label: 'Quarter (25%)', val: Math.round(Number(selectedAssignmentForPayment.remainingBalance || 0) * 0.25) },
                    ]
                      .filter((p) => p.val > 0)
                      .map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setNewPayment({ ...newPayment, amountPaid: preset.val })}
                          className="px-3 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-xs font-bold transition cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                  </div>
                </div>

                {/* Visual Payment Method Pill Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {[
                      { value: 'CASH', label: 'Cash' },
                      { value: 'UPI', label: 'UPI' },
                      { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
                      { value: 'CHEQUE', label: 'Cheque' },
                      { value: 'ONLINE', label: 'Online' },
                    ].map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => setNewPayment({ ...newPayment, method: m.value })}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          newPayment.method === m.value
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Transaction / Cheque Reference (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., UPI ID or Bank Ref No"
                      value={newPayment.transactionReference}
                      onChange={(e) => setNewPayment({ ...newPayment, transactionReference: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">Remarks / Note</label>
                    <input
                      type="text"
                      placeholder="Optional notes for receipt"
                      value={newPayment.remarks}
                      onChange={(e) => setNewPayment({ ...newPayment, remarks: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Live Post-Payment Balance Preview */}
                {(() => {
                  const rem = Math.max(0, Number(selectedAssignmentForPayment.remainingBalance || 0) - Number(newPayment.amountPaid || 0));
                  const isSettled = rem <= 0.01;
                  return (
                    <div className={`p-4 rounded-2xl border flex items-center justify-between ${isSettled ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                      <div>
                        <span className={`text-xs font-extrabold uppercase tracking-wider block ${isSettled ? 'text-emerald-900' : 'text-amber-900'}`}>
                          Balance After Payment
                        </span>
                        <span className={`text-xs ${isSettled ? 'text-emerald-700' : 'text-amber-800'}`}>
                          {isSettled ? 'Account will be marked Fully Paid' : 'Account will be marked Partially Paid'}
                        </span>
                      </div>
                      <span className={`text-xl font-black ${isSettled ? 'text-emerald-900' : 'text-amber-900'}`}>
                        {formatCurrency(rem)}
                      </span>
                    </div>
                  );
                })()}
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowRecordPaymentModal(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-200/70 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Confirm &amp; Generate Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: PRINT-FRIENDLY RECEIPT PREVIEW */}
      {/* ========================================================================= */}
      {showReceiptModal && activeReceipt && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl p-6 sm:p-8 space-y-6 shadow-2xl relative my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 no-print">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-slate-500" /> Official Fee Receipt
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                >
                  <Printer className="w-4 h-4" /> Print / Save PDF
                </button>
                <button
                  onClick={() => setShowReceiptModal(false)}
                  className="text-slate-400 hover:text-slate-900 p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Receipt Box */}
            <div id="tuition-receipt" className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 space-y-6">
              {/* Receipt Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between border-b border-slate-200 pb-4 gap-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900">{activeReceipt.institute?.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{activeReceipt.institute?.address || 'Tuition Center'}</p>
                  <p className="text-xs text-slate-500">
                    Phone: {activeReceipt.institute?.phone || 'N/A'} &bull; Email: {activeReceipt.institute?.email || 'N/A'}
                  </p>
                </div>
                <div className="sm:text-right">
                  <span className="text-xs font-mono uppercase tracking-widest text-blue-600 font-bold block">
                    {activeReceipt.receiptNumber}
                  </span>
                  <span className="text-xs text-slate-400 mt-1 block">
                    Date: {new Date(activeReceipt.receiptDate).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>

              {/* Student Details */}
              <div className="grid grid-cols-2 gap-4 text-xs bg-white p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Student Name</span>
                  <span className="text-slate-900 font-bold text-sm">{activeReceipt.student?.fullName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Admission No</span>
                  <span className="text-slate-900 font-mono font-bold text-sm">{activeReceipt.student?.admissionNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Batch / Section</span>
                  <span className="text-slate-900 font-medium">{activeReceipt.student?.batchName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Academic Year</span>
                  <span className="text-slate-900 font-medium">{activeReceipt.student?.academicYear}</span>
                </div>
              </div>

              {/* Fee Transaction Ledger */}
              <div className="space-y-3">
                <table className="w-full text-xs text-left bg-white rounded-xl overflow-hidden border border-slate-200">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3 text-right">Total Payable</th>
                      <th className="py-2.5 px-3 text-right">Prior Paid</th>
                      <th className="py-2.5 px-3 text-right">Current Paid</th>
                      <th className="py-2.5 px-3 text-right">Remaining Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-900 block">{activeReceipt.feeDetails?.feeName}</span>
                        <span className="text-[11px] text-slate-500">{activeReceipt.feeDetails?.termLabel}</span>
                      </td>
                      <td className="py-3 px-3 text-right text-slate-900">
                        {formatCurrency(activeReceipt.feeDetails?.totalPayable)}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-500">
                        {formatCurrency(activeReceipt.feeDetails?.priorPaid)}
                      </td>
                      <td className="py-3 px-3 text-right font-black text-emerald-800 text-sm">
                        {formatCurrency(activeReceipt.feeDetails?.amountPaid)}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-amber-800">
                        {formatCurrency(activeReceipt.feeDetails?.remainingBalanceAfter)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Payment Details */}
              <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Payment Method</span>
                  <span className="text-slate-900 font-semibold">{activeReceipt.payment?.method}</span>
                  {activeReceipt.payment?.transactionReference && (
                    <span className="text-[11px] font-mono text-slate-500 block mt-0.5">
                      Ref: {activeReceipt.payment.transactionReference}
                    </span>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Issued By</span>
                  <span className="text-slate-900 font-semibold">{activeReceipt.payment?.recordedBy}</span>
                  <span className="text-[10px] text-emerald-800 font-medium block mt-0.5">Payment Verified</span>
                </div>
              </div>

              {/* Disclaimer */}
              <div className="text-[10px] text-slate-400 text-center pt-3 border-t border-slate-200">
                {activeReceipt.disclaimer}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: CREATE / EDIT FEE STRUCTURE (2-COLUMN PLAN STUDIO) */}
      {/* ========================================================================= */}
      {showCreateStructureModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Sticky Dark Header */}
            <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} text-white flex items-center justify-between gap-4 shrink-0`}>
              <div>
                <h3 className="text-lg sm:text-xl font-black flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                  {editingStructure ? 'Edit Fee Structure' : 'Create New Fee Structure'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-200/90 mt-0.5">
                  Configure reusable tuition plans, itemized components, installment schedules, and billing cycles.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="hidden sm:block text-right px-4 py-1.5 rounded-2xl bg-white/15 border border-white/20">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-slate-200 block">Plan Total</span>
                  <span className="text-base font-black text-emerald-300">
                    {formatCurrency(
                      structureForm.components.reduce((sum, c) => sum + (Number(c.amount) || 0), 0) || structureForm.amount
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateStructureModal(false);
                    setEditingStructure(null);
                  }}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveStructure} className="flex-1 flex flex-col min-h-0 text-sm">
              {/* 2-Column Scrollable Studio Body */}
              <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* LEFT COLUMN: Plan Identity & Billing Cycle */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-blue-600" /> 1. Plan Identity &amp; Scope
                    </h4>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1.5">
                        Fee Structure Name <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Class 10 Board Comprehensive Package"
                        value={structureForm.name}
                        onChange={(e) => setStructureForm({ ...structureForm, name: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1.5">Academic Year</label>
                        <input
                          type="text"
                          required
                          placeholder="2026-2027"
                          value={structureForm.academicYear}
                          onChange={(e) => setStructureForm({ ...structureForm, academicYear: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1.5">Default Due Day</label>
                        <input
                          type="number"
                          min="1"
                          max="31"
                          placeholder="10"
                          value={structureForm.dueDay}
                          onChange={(e) => setStructureForm({ ...structureForm, dueDay: parseInt(e.target.value) || 10 })}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1.5">Class / Grade</label>
                        <input
                          type="text"
                          placeholder="e.g., Class 10"
                          value={structureForm.classGrade}
                          onChange={(e) => setStructureForm({ ...structureForm, classGrade: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1.5">Course / Stream</label>
                        <input
                          type="text"
                          placeholder="e.g., Science & Math"
                          value={structureForm.courseName}
                          onChange={(e) => setStructureForm({ ...structureForm, courseName: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1.5">Applicable Batch</label>
                      <select
                        value={structureForm.batchId}
                        onChange={(e) => setStructureForm({ ...structureForm, batchId: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-semibold focus:border-blue-500 focus:outline-none"
                      >
                        <option value="">Institute-Wide (All Batches)</option>
                        {batches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.academicYear})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Visual Billing Frequency Pill Selector */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      2. Billing Frequency <span className="text-rose-600">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { value: 'MONTHLY', label: 'Monthly' },
                        { value: 'QUARTERLY', label: 'Quarterly' },
                        { value: 'TERM_WISE', label: 'Term-wise' },
                        { value: 'ANNUAL', label: 'Annual' },
                        { value: 'COURSE_BASED', label: 'Course Package' },
                        { value: 'INSTALLMENT_BASED', label: 'Installments' },
                        { value: 'ONE_TIME', label: 'One-Time' },
                      ].map((freq) => (
                        <button
                          key={freq.value}
                          type="button"
                          onClick={() => setStructureForm({ ...structureForm, frequency: freq.value })}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border text-left transition cursor-pointer ${
                            structureForm.frequency === freq.value
                              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          {freq.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Description &amp; Academy Notes</label>
                    <textarea
                      rows={2}
                      placeholder="Includes laboratory access, mock exam evaluations, and doubt clearing sessions..."
                      value={structureForm.description}
                      onChange={(e) => setStructureForm({ ...structureForm, description: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* RIGHT COLUMN: Configurable Fee Components & Installment Builder */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                          <BookOpen className="w-4 h-4 text-blue-600" /> 3. Itemized Fee Components
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Breakdown shown on student invoices and official receipts.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setStructureForm({
                            ...structureForm,
                            components: [
                              ...structureForm.components,
                              { name: 'Special Coaching', amount: 1000, category: 'OTHER' },
                            ],
                          });
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> Add Component
                      </button>
                    </div>

                    {/* Quick Preset Buttons */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-slate-500 font-bold">Quick Add:</span>
                      {[
                        { label: '+ Tuition', match: 'Tuition', item: { name: 'Tuition & Lectures', amount: 3000, category: 'TUITION' } },
                        { label: '+ Study Materials', match: 'Material', item: { name: 'Study Materials & Books', amount: 500, category: 'MATERIALS' } },
                        { label: '+ Test Series', match: 'Test', item: { name: 'Test Series & Exams', amount: 500, category: 'EXAMINATION' } },
                        { label: '+ Registration', match: 'Registration', item: { name: 'Registration & Kit', amount: 1000, category: 'ADMISSION' } },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            if (!structureForm.components.some((c) => c.name.includes(preset.match))) {
                              const updated = [...structureForm.components, preset.item];
                              const newTotal = updated.reduce((s, c) => s + (Number(c.amount) || 0), 0);
                              setStructureForm({ ...structureForm, components: updated, amount: newTotal });
                            }
                          }}
                          className="px-3 py-1 rounded-full bg-white border border-slate-300 text-xs font-bold text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    {/* Full-Height Component Rows */}
                    <div className="space-y-2.5">
                      {structureForm.components.map((comp, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                          <input
                            type="text"
                            placeholder="Component Name (e.g., Tuition)"
                            value={comp.name}
                            onChange={(e) => {
                              const updated = [...structureForm.components];
                              updated[idx].name = e.target.value;
                              setStructureForm({ ...structureForm, components: updated });
                            }}
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <select
                              value={comp.category || 'OTHER'}
                              onChange={(e) => {
                                const updated = [...structureForm.components];
                                updated[idx].category = e.target.value;
                                setStructureForm({ ...structureForm, components: updated });
                              }}
                              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-900"
                            >
                              <option value="TUITION">Tuition</option>
                              <option value="MATERIALS">Study Materials</option>
                              <option value="EXAMINATION">Examinations</option>
                              <option value="ADMISSION">Admission</option>
                              <option value="LAB">Lab / Tech</option>
                              <option value="OTHER">Other</option>
                            </select>
                            <div className="relative w-32">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-sm">₹</span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="Amount"
                                value={comp.amount}
                                onChange={(e) => {
                                  const updated = [...structureForm.components];
                                  updated[idx].amount = parseFloat(e.target.value) || 0;
                                  const newTotal = updated.reduce((s, c) => s + (Number(c.amount) || 0), 0);
                                  setStructureForm({ ...structureForm, components: updated, amount: newTotal });
                                }}
                                className="w-full pl-7 pr-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-black text-slate-900"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = structureForm.components.filter((_, i) => i !== idx);
                                const newTotal = updated.reduce((s, c) => s + (Number(c.amount) || 0), 0);
                                setStructureForm({ ...structureForm, components: updated, amount: newTotal });
                              }}
                              className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Remove component"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Dark Live Total Summary Strip */}
                    <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300 block">
                          Calculated Plan Total
                        </span>
                        <span className="text-xs text-slate-400">
                          {structureForm.components.length} itemized component{structureForm.components.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      <span className="text-xl font-black text-emerald-300">
                        {formatCurrency(
                          structureForm.components.reduce((sum, c) => sum + (Number(c.amount) || 0), 0) || structureForm.amount
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Installment Schedules Builder (if Installment-based or Term-wise) */}
                  {(structureForm.frequency === 'INSTALLMENT_BASED' || structureForm.frequency === 'TERM_WISE') && (
                    <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-extrabold text-amber-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                            <Layers className="w-4 h-4 text-amber-800" /> Installment Schedules
                          </h4>
                          <p className="text-xs text-amber-800">
                            Define milestone payments (e.g. 2 terms or 3 installments).
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const nextNo = structureForm.installments.length + 1;
                            setStructureForm({
                              ...structureForm,
                              installments: [
                                ...structureForm.installments,
                                {
                                  installmentNo: nextNo,
                                  label: `Installment ${nextNo}`,
                                  amount: Math.round(structureForm.amount / (nextNo || 1)),
                                  dueOffsetDays: (nextNo - 1) * 90,
                                },
                              ],
                            });
                          }}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-200/70 hover:bg-amber-300 text-amber-950 border border-amber-300 transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Installment
                        </button>
                      </div>

                      <div className="space-y-2">
                        {structureForm.installments.map((inst, idx) => (
                          <div key={idx} className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-amber-200">
                            <span className="font-black text-amber-900 w-7 text-xs">#{inst.installmentNo}</span>
                            <input
                              type="text"
                              placeholder="Label (e.g., 1st Term at Admission)"
                              value={inst.label}
                              onChange={(e) => {
                                const updated = [...structureForm.installments];
                                updated[idx].label = e.target.value;
                                setStructureForm({ ...structureForm, installments: updated });
                              }}
                              className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-slate-900"
                            />
                            <div className="relative w-28">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                              <input
                                type="number"
                                min="0"
                                placeholder="Amount"
                                value={inst.amount}
                                onChange={(e) => {
                                  const updated = [...structureForm.installments];
                                  updated[idx].amount = parseFloat(e.target.value) || 0;
                                  setStructureForm({ ...structureForm, installments: updated });
                                }}
                                className="w-full pl-6 pr-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-900"
                              />
                            </div>
                            <input
                              type="number"
                              placeholder="Days"
                              title="Days after admission"
                              value={inst.dueOffsetDays || 0}
                              onChange={(e) => {
                                const updated = [...structureForm.installments];
                                updated[idx].dueOffsetDays = parseInt(e.target.value) || 0;
                                setStructureForm({ ...structureForm, installments: updated });
                              }}
                              className="w-20 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center text-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const updated = structureForm.installments.filter((_, i) => i !== idx);
                                setStructureForm({ ...structureForm, installments: updated });
                              }}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Sticky Modal Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
                <div className="text-xs sm:text-sm font-bold text-slate-600">
                  {structureForm.components.length} component{structureForm.components.length === 1 ? '' : 's'} •{' '}
                  <span className="text-emerald-700 font-black">
                    {formatCurrency(
                      structureForm.components.reduce((sum, c) => sum + (Number(c.amount) || 0), 0) || structureForm.amount
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateStructureModal(false);
                      setEditingStructure(null);
                    }}
                    className="px-4 py-2.5 rounded-xl text-sm text-slate-600 font-bold hover:bg-slate-200/70 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    {editingStructure ? 'Update Fee Structure' : 'Save Fee Structure'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: ASSIGN FEE TO INDIVIDUAL STUDENT (2-COLUMN INVOICE PREVIEW) */}
      {/* ========================================================================= */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Sticky Dark Header */}
            <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} text-white flex items-center justify-between gap-3 shrink-0`}>
              <div>
                <h3 className="text-lg sm:text-xl font-black flex items-center gap-2">
                  <Plus className="w-5 h-5 text-emerald-300" /> Assign Fee to Student
                </h3>
                <p className="text-xs sm:text-sm text-slate-200/90 mt-0.5">
                  Generate tuition fee obligations with live component breakdown, scholarships &amp; concessions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAssignModal(false);
                  setSelectedStructureForAssign(null);
                }}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAssignIndividual} className="flex-1 flex flex-col min-h-0 text-sm">
              <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* LEFT COLUMN: Assignment Form Controls */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Select Student */}
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                      1. Select Student <span className="text-rose-600">*</span>
                    </label>
                    <select
                      required
                      value={newAssignment.studentId}
                      onChange={(e) => setNewAssignment({ ...newAssignment, studentId: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                    >
                      <option value="">Select Student...</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.firstName} {s.lastName} (Adm: {s.admissionNumber})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Select Fee Structure with Empty State Protection */}
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                      2. Fee Structure Template <span className="text-rose-600">*</span>
                    </label>

                    {loadingStructures ? (
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-sm text-slate-400 animate-pulse">
                        Loading fee structures...
                      </div>
                    ) : feeStructures.length === 0 ? (
                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2.5">
                        <div className="flex items-center gap-2 text-sm font-extrabold text-amber-900">
                          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                          No Fee Structures Configured Yet
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Create an active fee structure template first so you can assign itemized dues to students.
                        </p>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowAssignModal(false);
                              openCreateStructureModal();
                            }}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm inline-flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <Plus className="w-4 h-4" /> Create Fee Structure Now
                          </button>
                        )}
                      </div>
                    ) : (
                      <>
                        <select
                          required
                          value={newAssignment.feeStructureId}
                          onChange={(e) => onSelectStructureForAssign(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                        >
                          <option value="">Select Fee Structure...</option>
                          {feeStructures
                            .filter((fs) => fs.isActive)
                            .map((fs) => (
                              <option key={fs.id} value={fs.id}>
                                {fs.classGrade ? `[${fs.classGrade}] ` : ''}{fs.name} — ₹{fs.amount} ({fs.frequency?.replace('_', ' ')}) {fs.batch ? '• ' + fs.batch.name : '• Institute-wide'}
                              </option>
                            ))}
                        </select>

                        <div className="flex items-center justify-between mt-1.5 text-xs text-slate-500">
                          <span>Need a custom plan for another class?</span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAssignModal(false);
                              openCreateStructureModal();
                            }}
                            className="text-blue-600 font-bold hover:underline cursor-pointer"
                          >
                            + Create New Plan
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Installment Selector if Structure has Installments */}
                  {selectedStructureForAssign && Array.isArray(selectedStructureForAssign.installmentsJson) && selectedStructureForAssign.installmentsJson.length > 0 && (
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                        Select Scheduled Installment
                      </label>
                      <select
                        value={newAssignment.installmentNo || ''}
                        onChange={(e) => {
                          const val = e.target.value ? parseInt(e.target.value) : null;
                          const inst = selectedStructureForAssign.installmentsJson.find((i: any) => i.installmentNo === val);
                          if (inst) {
                            setNewAssignment({
                              ...newAssignment,
                              installmentNo: val,
                              termLabel: inst.label,
                              baseAmount: Number(inst.amount) || newAssignment.baseAmount,
                            });
                          } else {
                            setNewAssignment({
                              ...newAssignment,
                              installmentNo: null,
                              termLabel: 'Full Course Package',
                              baseAmount: Number(selectedStructureForAssign.amount),
                            });
                          }
                        }}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-semibold focus:border-blue-500 focus:outline-none"
                      >
                        <option value="">Full Course Fee (All Installments Combined)</option>
                        {selectedStructureForAssign.installmentsJson.map((inst: any) => (
                          <option key={inst.installmentNo} value={inst.installmentNo}>
                            Installment #{inst.installmentNo}: {inst.label} — ₹{inst.amount}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Term Label & Due Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1.5">
                        Term / Invoice Label <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., November 2026 or Term 1"
                        value={newAssignment.termLabel}
                        onChange={(e) => setNewAssignment({ ...newAssignment, termLabel: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-medium focus:border-blue-500 focus:outline-none"
                      />
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        {['Term 1', 'Monthly Fee', 'Full Course'].map((lbl) => (
                          <button
                            key={lbl}
                            type="button"
                            onClick={() => setNewAssignment({ ...newAssignment, termLabel: lbl })}
                            className="px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-blue-50 text-[11px] font-bold text-slate-600 hover:text-blue-700 border border-slate-200 cursor-pointer"
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1.5">Due Date</label>
                      <input
                        type="date"
                        required
                        value={newAssignment.dueDate}
                        onChange={(e) => setNewAssignment({ ...newAssignment, dueDate: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-medium focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Student Concession / Scholarship & Mandatory Reason */}
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1.5">
                          Concession / Scholarship (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={newAssignment.baseAmount || 999999}
                          step="0.01"
                          value={newAssignment.discountAmount}
                          onChange={(e) => setNewAssignment({ ...newAssignment, discountAmount: parseFloat(e.target.value) || 0 })}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-bold focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1.5">
                          Discount Reason {newAssignment.discountAmount > 0 ? <span className="text-rose-600 font-bold">* (Required)</span> : '(Optional)'}
                        </label>
                        <input
                          type="text"
                          required={newAssignment.discountAmount > 0}
                          placeholder={newAssignment.discountAmount > 0 ? "e.g., Merit scholarship" : "Reason if discount applied"}
                          value={newAssignment.discountReason}
                          onChange={(e) => setNewAssignment({ ...newAssignment, discountReason: e.target.value })}
                          className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none ${
                            newAssignment.discountAmount > 0 && !newAssignment.discountReason.trim()
                              ? 'border-rose-400 bg-rose-50/30'
                              : 'border-slate-300'
                          }`}
                        />
                      </div>
                    </div>

                    {newAssignment.baseAmount > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap text-xs">
                        <span className="text-slate-500 font-bold">Quick Concession:</span>
                        {[
                          { label: 'None', amt: 0, reason: '' },
                          { label: '₹500', amt: Math.min(500, newAssignment.baseAmount), reason: 'Fee Concession' },
                          { label: '10% Merit', amt: Math.round(newAssignment.baseAmount * 0.1), reason: '10% Merit Scholarship' },
                          { label: '25% Waiver', amt: Math.round(newAssignment.baseAmount * 0.25), reason: '25% Financial Aid Waiver' },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() =>
                              setNewAssignment({
                                ...newAssignment,
                                discountAmount: preset.amt,
                                discountReason: preset.amt > 0 ? newAssignment.discountReason || preset.reason : '',
                              })
                            }
                            className="px-3 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 font-bold transition cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT COLUMN: Live Student Fee Slip Preview */}
                <div className="lg:col-span-5">
                  <div className="p-5 rounded-3xl bg-slate-900 text-white h-full flex flex-col justify-between space-y-5 shadow-inner">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-blue-300 flex items-center gap-1.5">
                          <Receipt className="w-4 h-4" /> Live Fee Slip Preview
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-slate-200">
                          Draft Obligation
                        </span>
                      </div>

                      {/* Student Summary */}
                      <div className="p-3.5 rounded-2xl bg-white/10 border border-white/10 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Student</span>
                        {(() => {
                          const st = students.find((s) => s.id === newAssignment.studentId);
                          return st ? (
                            <div className="text-sm font-black text-white">
                              {st.firstName} {st.lastName}{' '}
                              <span className="text-xs font-mono text-blue-300">({st.admissionNumber})</span>
                            </div>
                          ) : (
                            <div className="text-xs text-slate-400 italic">No student selected yet</div>
                          );
                        })()}
                      </div>

                      {/* Itemized Components */}
                      {selectedStructureForAssign ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                            <span>{selectedStructureForAssign.name}</span>
                            <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-blue-200">
                              {selectedStructureForAssign.frequency?.replace('_', ' ')}
                            </span>
                          </div>
                          <div className="space-y-1.5 pt-1 border-t border-white/10">
                            {newAssignment.components.map((comp, idx) => (
                              <div key={idx} className="flex items-center justify-between text-xs text-slate-300">
                                <span>{comp.name}</span>
                                <span className="font-bold text-white">{formatCurrency(comp.amount)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
                          Select a Fee Structure template on the left to preview itemized breakdown &amp; net payable amount.
                        </div>
                      )}
                    </div>

                    {/* Bottom Net Payable Box */}
                    <div className="pt-4 border-t border-white/15 space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-300">
                        <span>Base Template Fee</span>
                        <span className="font-bold">{formatCurrency(newAssignment.baseAmount)}</span>
                      </div>
                      {newAssignment.discountAmount > 0 && (
                        <div className="flex items-center justify-between text-xs text-emerald-300">
                          <span>Concession / Scholarship</span>
                          <span className="font-bold">− {formatCurrency(newAssignment.discountAmount)}</span>
                        </div>
                      )}
                      <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-between mt-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-200">
                          Net Payable
                        </span>
                        <span className="text-xl font-black text-emerald-300">
                          {formatCurrency(Math.max(0, newAssignment.baseAmount - newAssignment.discountAmount))}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Modal Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowAssignModal(false);
                    setSelectedStructureForAssign(null);
                  }}
                  className="px-4 py-2.5 rounded-xl text-sm text-slate-600 font-bold hover:bg-slate-200/70 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newAssignment.feeStructureId || !newAssignment.studentId}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Confirm &amp; Assign Fee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: BATCH FEE ASSIGNMENT */}
      {/* ========================================================================= */}
      {showBatchAssignModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-slate-500" /> Assign Fee to Entire Batch
              </h3>
              <button onClick={() => setShowBatchAssignModal(false)} className="text-slate-400 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-blue-600">
              Safe Transactional Operation: Automatically skips students already assigned for the specified term label.
            </div>

            <form onSubmit={handleAssignBatch} className="space-y-4 text-xs">
              <div>
                <label className="block text-blue-600 font-medium mb-1">Target Batch</label>
                <select
                  required
                  value={newBatchAssignment.batchId}
                  onChange={(e) => setNewBatchAssignment({ ...newBatchAssignment, batchId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:ring-2 focus:ring-slate-400"
                >
                  <option value="">Select Batch...</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.academicYear})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-blue-600 font-medium mb-1">
                  Fee Structure <span className="text-rose-600">*</span>
                </label>
                {feeStructures.length === 0 ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                    No fee structures available. Please create a fee structure first.
                  </div>
                ) : (
                  <select
                    required
                    value={newBatchAssignment.feeStructureId}
                    onChange={(e) => {
                      const fsId = e.target.value;
                      const fs = feeStructures.find((f) => f.id === fsId);
                      let defaultTerm = newBatchAssignment.termLabel;
                      if (fs && !defaultTerm) {
                        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                        defaultTerm = fs.frequency === 'MONTHLY' ? `${monthNames[new Date().getMonth()]} ${new Date().getFullYear()}` : 'Term 1';
                      }
                      setNewBatchAssignment({
                        ...newBatchAssignment,
                        feeStructureId: fsId,
                        termLabel: defaultTerm,
                      });
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold focus:ring-2 focus:ring-slate-400"
                  >
                    <option value="">Select Fee Structure...</option>
                    {feeStructures
                      .filter((fs) => fs.isActive)
                      .map((fs) => (
                        <option key={fs.id} value={fs.id}>
                          {fs.classGrade ? `[${fs.classGrade}] ` : ''}{fs.name} — ₹{fs.amount} ({fs.frequency?.replace('_', ' ')}) {fs.batch ? '• ' + fs.batch.name : '• Institute-wide'}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-blue-600 font-medium mb-1">Term Label</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., November 2026"
                    value={newBatchAssignment.termLabel}
                    onChange={(e) => setNewBatchAssignment({ ...newBatchAssignment, termLabel: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:ring-2 focus:ring-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-blue-600 font-medium mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newBatchAssignment.dueDate}
                    onChange={(e) => setNewBatchAssignment({ ...newBatchAssignment, dueDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:ring-2 focus:ring-slate-400"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowBatchAssignModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-bold bg-slate-500 hover:bg-blue-600 text-white shadow-sm"
                >
                  Execute Batch Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: REFUND PAYMENT CONFIRMATION */}
      {/* ========================================================================= */}
      {showRefundModal && selectedPaymentForRefund && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-rose-200 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-rose-600" /> Process Authorized Refund
              </h3>
              <button onClick={() => setShowRefundModal(false)} className="text-slate-400 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
              <div>Receipt: <strong className="font-mono text-rose-900">{selectedPaymentForRefund.receiptNumber}</strong></div>
              <div>Student: <strong>{selectedPaymentForRefund.student?.firstName} {selectedPaymentForRefund.student?.lastName}</strong></div>
              <div>Original Amount Paid: <strong>{formatCurrency(selectedPaymentForRefund.amountPaid)}</strong></div>
            </div>

            <form onSubmit={handleProcessRefund} className="space-y-4 text-xs">
              <div>
                <label className="block text-blue-600 font-medium mb-1">
                  Refund Amount (₹) <span className="text-rose-600">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={selectedPaymentForRefund.amountPaid}
                  required
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-bold text-base focus:ring-2 focus:ring-slate-400"
                />
              </div>

              <div>
                <label className="block text-blue-600 font-medium mb-1">
                  Reason for Refund (Mandatory & Audited) <span className="text-rose-600">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="State the clear administrative or financial reason for this refund..."
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:ring-2 focus:ring-slate-400"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRefundModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processingRefund}
                  className="px-5 py-2.5 rounded-xl font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm flex items-center gap-1.5"
                >
                  {processingRefund ? 'Processing...' : 'Confirm & Process Refund'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
