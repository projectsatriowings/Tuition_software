import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { apiFetch } from '../services/api';
import { Institute, User } from '../types';
import { lookupByPostalCode, lookupByCity } from '../utils/locationHelper';
import {
  sanitizePhone10,
  sanitizePin6,
  isValidPhone10,
  isValidPin6,
  isValidEmail,
  isRequiredFilled,
} from '../utils/formValidation';
import { SuperAdminGovernanceTabs, SuperAdminSectionTab } from '../components/SuperAdminGovernanceTabs';
import {
  Building2,
  Plus,
  Search,
  CheckCircle,
  AlertTriangle,
  GraduationCap,
  Layers,
  Phone,
  Mail,
  MapPin,
  X,
  Copy,
  Check,
  Sparkles,
  Eye,
  EyeOff,
  KeyRound,
  UserCheck,
  UserX,
  Edit3,
  RefreshCw,
  ShieldCheck,
  Clock,
  BookOpen,
  ArrowRight,
} from 'lucide-react';

interface AcademicAdminAccount extends User {
  createdAt?: string;
  passwordOnRecord?: string | null;
}

interface InstituteDetailData {
  institute: Institute;
  adminAccount: AcademicAdminAccount | null;
}

export const SuperAdminDashboard: React.FC<{ initialSection?: SuperAdminSectionTab }> = ({
  initialSection = 'institutes',
}) => {
  const [sectionTab, setSectionTab] = useState<SuperAdminSectionTab>(initialSection);

  useEffect(() => {
    setSectionTab(initialSection);
  }, [initialSection]);
  const [metrics, setMetrics] = useState<any>(null);
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Global notification banner
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  };

  // ----------------------------------------------------
  // 1. CREATE INSTITUTE MODAL STATE
  // ----------------------------------------------------
  const [showCreateModal, setShowCreateModal] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Form fields
  const [newInst, setNewInst] = useState({
    name: '',
    legalName: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    phone: '',
    email: '',
    adminFullName: '',
    adminEmail: '',
    adminPhone: '',
    adminInitialPassword: '',
    confirmPassword: '',
    plan: 'PRO' as 'BASIC' | 'PRO' | 'ENTERPRISE',
    billingStatus: 'ACTIVE' as 'ACTIVE' | 'TRIAL' | 'PAST_DUE',
    maxStudents: 500,
    maxStaff: 50,
    maxBranches: 5,
    evaluateAi: true,
    questionPaperAi: true,
    edugenAi: true,
  });

  const [showInitialPassword, setShowInitialPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // Auto-fill City & State when PIN Code is entered
  const handlePostalCodeChange = async (val: string) => {
    const clean = sanitizePin6(val);
    setNewInst((prev) => ({ ...prev, postalCode: clean }));
    if (clean.length === 6) {
      setIsLocating(true);
      const res = await lookupByPostalCode(clean);
      setIsLocating(false);
      if (res) {
        setNewInst((prev) => ({
          ...prev,
          city: res.city || prev.city,
          state: res.state || prev.state,
        }));
      }
    }
  };

  // Auto-fill State and optional PIN when City is entered
  const handleCityChange = async (val: string) => {
    setNewInst((prev) => ({ ...prev, city: val }));
    if (val.trim().length >= 3) {
      const res = await lookupByCity(val);
      if (res && res.state) {
        setNewInst((prev) => ({
          ...prev,
          state: res.state || prev.state,
          postalCode: prev.postalCode ? prev.postalCode : (res.postalCode || ''),
        }));
      }
    }
  };

  // Success Created Institute Modal State
  const [createdInstitute, setCreatedInstitute] = useState<{
    name: string;
    code: string;
    adminEmail?: string;
    adminPassword?: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedAdminPass, setCopiedAdminPass] = useState(false);

  // ----------------------------------------------------
  // 2. INSTITUTE DETAILS DRAWER STATE
  // ----------------------------------------------------
  const [selectedInstituteId, setSelectedInstituteId] = useState<string | null>(null);
  useBodyScrollLock(showCreateModal || !!selectedInstituteId || !!createdInstitute);
  const [detailData, setDetailData] = useState<InstituteDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // ----------------------------------------------------
  // 3. EDIT ADMIN ACCOUNT MODAL STATE
  // ----------------------------------------------------
  const [showEditAdminModal, setShowEditAdminModal] = useState(false);
  const [editAdminLoading, setEditAdminLoading] = useState(false);
  const [editAdminError, setEditAdminError] = useState<string | null>(null);
  const [editAdminForm, setEditAdminForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    isActive: true,
  });

  // ----------------------------------------------------
  // 4. RESET PASSWORD MODAL STATE
  // ----------------------------------------------------
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetPassMode, setResetPassMode] = useState<'AUTO' | 'MANUAL'>('AUTO');
  const [customPassword, setCustomPassword] = useState('');
  const [showCustomPassword, setShowCustomPassword] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [copiedCredKey, setCopiedCredKey] = useState<string | null>(null);
  const [showDrawerAdminPassword, setShowDrawerAdminPassword] = useState(false);

  const copyCredentialField = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCredKey(key);
    setTimeout(() => setCopiedCredKey(null), 2000);
  };

  // One-time Temporary Password Display State
  const [oneTimePasswordData, setOneTimePasswordData] = useState<{
    adminEmail: string;
    temporaryPassword: string;
  } | null>(null);
  const [copiedTempPassword, setCopiedTempPassword] = useState(false);

  // ----------------------------------------------------
  // 5. STATUS CONFIRMATION MODAL STATE
  // ----------------------------------------------------
  const [statusActionTarget, setStatusActionTarget] = useState<Institute | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);

  // ----------------------------------------------------
  // DATA FETCHING
  // ----------------------------------------------------
  const fetchData = async () => {
    try {
      setLoading(true);
      const [metricsRes, institutesRes] = await Promise.all([
        apiFetch('/institutes/dashboard/summary'),
        apiFetch(`/institutes?search=${encodeURIComponent(search)}&status=${statusFilter}`),
      ]);
      setMetrics(metricsRes.data);
      setInstitutes(institutesRes.data?.institutes || []);
    } catch (err: any) {
      console.error('Failed to load institutes', err);
      showNotification('error', err.message || 'Failed to load institute directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search, statusFilter]);

  // Fetch full details for the drawer
  const fetchInstituteDetails = async (id: string) => {
    try {
      setDetailLoading(true);
      setDetailError(null);
      const res = await apiFetch(`/institutes/${id}`);
      if (res.success && res.data) {
        setDetailData({
          institute: res.data.institute,
          adminAccount: res.data.adminAccount || res.data.institute?.memberships?.[0]?.user || null,
        });
      } else {
        setDetailError(res.error || 'Failed to fetch institute details');
      }
    } catch (err: any) {
      setDetailError(err.message || 'Failed to fetch institute details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleOpenDetails = (id: string) => {
    setSelectedInstituteId(id);
    fetchInstituteDetails(id);
  };

  const handleCloseDetails = () => {
    setSelectedInstituteId(null);
    setDetailData(null);
    setDetailError(null);
  };

  // Helper: Generate secure random password
  const generateStrongPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
    let pwd = 'Tuit#';
    for (let i = 0; i < 7; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pwd + '!';
  };

  // ----------------------------------------------------
  // HANDLE CREATE INSTITUTE SUBMIT
  // ----------------------------------------------------
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    // Client-side validations
    if (!isRequiredFilled(newInst.name)) {
      setCreateError('Institute name is required');
      return;
    }
    if (!isValidEmail(newInst.email)) {
      setCreateError('Please enter a valid Institute Email address');
      return;
    }
    if (!isValidPhone10(newInst.phone)) {
      setCreateError('Institute Phone must be exactly 10 digits (numbers only)');
      return;
    }
    if (!isRequiredFilled(newInst.address)) {
      setCreateError('Institute address is required');
      return;
    }
    if (!isRequiredFilled(newInst.city)) {
      setCreateError('City is required');
      return;
    }
    if (!isRequiredFilled(newInst.state)) {
      setCreateError('State is required');
      return;
    }
    if (!isValidPin6(newInst.postalCode)) {
      setCreateError('PIN / Postal Code must be exactly 6 digits (numbers only)');
      return;
    }
    if (!isRequiredFilled(newInst.adminFullName)) {
      setCreateError('Academic Admin full name is required');
      return;
    }
    if (!isValidEmail(newInst.adminEmail)) {
      setCreateError('Please enter a valid Academic Admin Email address');
      return;
    }
    if (!isValidPhone10(newInst.adminPhone)) {
      setCreateError('Admin Phone Number must be exactly 10 digits (numbers only)');
      return;
    }

    setCreateLoading(true);

    try {
      const payload = {
        name: newInst.name.trim(),
        legalName: newInst.legalName.trim() || undefined,
        address: newInst.address.trim() || undefined,
        city: newInst.city.trim() || undefined,
        state: newInst.state.trim() || undefined,
        postalCode: newInst.postalCode.trim() || undefined,
        phone: newInst.phone.trim() || undefined,
        email: newInst.email.trim() || undefined,
        adminFullName: newInst.adminFullName.trim(),
        adminEmail: newInst.adminEmail.trim().toLowerCase(),
        adminPhone: newInst.adminPhone.trim() || undefined,
        subscription: {
          plan: newInst.plan,
          billingStatus: newInst.billingStatus,
          maxStudents: Number(newInst.maxStudents) || 500,
          maxStaff: Number(newInst.maxStaff) || 50,
          maxBranches: Number(newInst.maxBranches) || 5,
        },
        aiModules: {
          evaluateAi: newInst.evaluateAi,
          questionPaperAi: newInst.questionPaperAi,
          edugenAi: newInst.edugenAi,
        },
      };

      const res = await apiFetch('/institutes', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success && res.data?.institute) {
        setShowCreateModal(false);
        setCreatedInstitute({
          name: res.data.institute.name,
          code: res.data.institute.code,
          adminEmail: res.data.initialAdmin?.email || payload.adminEmail,
          adminPassword: res.data.initialAdmin?.temporaryPassword,
        });
        setNewInst({
          name: '',
          legalName: '',
          address: '',
          city: '',
          state: '',
          postalCode: '',
          phone: '',
          email: '',
          adminFullName: '',
          adminEmail: '',
          adminPhone: '',
          adminInitialPassword: '',
          confirmPassword: '',
          plan: 'PRO',
          billingStatus: 'ACTIVE',
          maxStudents: 500,
          maxStaff: 50,
          maxBranches: 5,
          evaluateAi: true,
          questionPaperAi: true,
          edugenAi: true,
        });
        fetchData();
        showNotification('success', `Institute "${res.data.institute.name}" created successfully with code ${res.data.institute.code}`);
      } else {
        setCreateError(res.error || 'Failed to create institute');
      }
    } catch (err: any) {
      setCreateError(err.message || 'Failed to create institute');
    } finally {
      setCreateLoading(false);
    }
  };

  // ----------------------------------------------------
  // HANDLE STATUS TOGGLE (SUSPEND / ACTIVATE)
  // ----------------------------------------------------
  const handleConfirmStatusToggle = async () => {
    if (!statusActionTarget) return;

    const targetId = statusActionTarget.id;
    const nextStatus = statusActionTarget.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';

    setStatusUpdating(true);
    try {
      const res = await apiFetch(`/institutes/${targetId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          reason: `Super Admin manually changed status to ${nextStatus}`,
        }),
      });

      if (res.success) {
        showNotification(
          'success',
          `Institute "${statusActionTarget.name}" is now ${nextStatus === 'ACTIVE' ? 'Active' : 'Suspended'}.`
        );
        setStatusActionTarget(null);
        fetchData();

        // If drawer is currently displaying this institute, update its status
        if (selectedInstituteId === targetId && detailData) {
          setDetailData({
            ...detailData,
            institute: {
              ...detailData.institute,
              status: nextStatus as any,
            },
          });
        }
      } else {
        showNotification('error', res.error || 'Failed to update institute status');
      }
    } catch (err: any) {
      showNotification('error', err.message || 'Error updating status');
    } finally {
      setStatusUpdating(false);
    }
  };

  // ----------------------------------------------------
  // HANDLE EDIT ADMIN ACCOUNT
  // ----------------------------------------------------
  const handleOpenEditAdminModal = () => {
    if (!detailData?.adminAccount) return;
    setEditAdminForm({
      fullName: detailData.adminAccount.fullName || '',
      email: detailData.adminAccount.email || '',
      phone: detailData.adminAccount.phone || '',
      isActive: detailData.adminAccount.isActive ?? true,
    });
    setEditAdminError(null);
    setShowEditAdminModal(true);
  };

  const handleEditAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInstituteId) return;

    setEditAdminError(null);
    if (!isRequiredFilled(editAdminForm.fullName)) {
      setEditAdminError('Admin full name is required');
      return;
    }
    if (!isValidEmail(editAdminForm.email)) {
      setEditAdminError('Please enter a valid Admin Email address');
      return;
    }
    if (!isValidPhone10(editAdminForm.phone)) {
      setEditAdminError('Phone number must be exactly 10 digits (numbers only)');
      return;
    }
    setEditAdminLoading(true);

    try {
      const res = await apiFetch(`/institutes/${selectedInstituteId}/admin-account`, {
        method: 'PATCH',
        body: JSON.stringify(editAdminForm),
      });

      if (res.success && res.data?.adminAccount) {
        setShowEditAdminModal(false);
        showNotification('success', 'Academic Admin account updated successfully');

        // Update local state in drawer
        if (detailData) {
          setDetailData({
            ...detailData,
            adminAccount: {
              ...detailData.adminAccount,
              ...res.data.adminAccount,
            },
          });
        }
        fetchData();
      } else {
        setEditAdminError(res.error || 'Failed to update admin account');
      }
    } catch (err: any) {
      setEditAdminError(err.message || 'Failed to update admin account');
    } finally {
      setEditAdminLoading(false);
    }
  };

  // ----------------------------------------------------
  // HANDLE RESET ADMIN PASSWORD
  // ----------------------------------------------------
  const handleOpenResetPasswordModal = () => {
    setResetPassMode('AUTO');
    setCustomPassword('');
    setResetError(null);
    setShowResetPasswordModal(true);
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInstituteId || !detailData?.adminAccount) return;

    if (resetPassMode === 'MANUAL') {
      if (!customPassword || customPassword.length < 8) {
        setResetError('Password must be at least 8 characters long');
        return;
      }
    }

    setResetError(null);
    setResetLoading(true);

    try {
      const payload = resetPassMode === 'MANUAL' ? { password: customPassword } : {};

      const res = await apiFetch(`/institutes/${selectedInstituteId}/admin-account/reset-password`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success && res.data?.temporaryPassword) {
        setShowResetPasswordModal(false);
        setOneTimePasswordData({
          adminEmail: detailData.adminAccount.email || 'Admin',
          temporaryPassword: res.data.temporaryPassword,
        });
        showNotification('success', 'Password reset successfully. Please share the temporary password.');

        // Refresh admin details in drawer
        fetchInstituteDetails(selectedInstituteId);
      } else {
        setResetError(res.error || 'Failed to reset password');
      }
    } catch (err: any) {
      setResetError(err.message || 'Failed to reset password');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Toast Notification Banner */}
      {notification && (
        <div className="fixed top-5 right-5 z-50 max-w-md animate-in fade-in slide-in-from-top-4 duration-300">
          <div
            className={`p-4 rounded-2xl shadow-xl border flex items-start gap-3 ${
              notification.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="text-xs font-semibold leading-relaxed flex-1">{notification.message}</div>
            <button
              onClick={() => setNotification(null)}
              className="text-slate-500 hover:text-slate-900 p-0.5 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Executive Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-lg relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold text-indigo-200 mb-2.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Executive Platform Control
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Platform Administration</h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Global multi-tenant institute management, security compliance &amp; onboarding
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl shadow-lg shadow-indigo-950/50 transition-all self-start active:scale-95 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" /> Add New Institute
          </button>
        </div>
      </div>

      <SuperAdminGovernanceTabs activeSection={sectionTab} onNotify={showNotification} />

      {sectionTab === 'institutes' && (
        <>
      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50 via-white to-indigo-100/60 border border-indigo-200 border-t-4 border-t-indigo-600 shadow-md shadow-indigo-950/5 hover:shadow-lg transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-900">Total Institutes</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-3">
            {metrics ? metrics.totalInstitutes : '...'}
          </div>
          <div className="text-xs text-indigo-800/80 font-medium mt-1">Registered tenant accounts</div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-emerald-100/60 border border-emerald-200 border-t-4 border-t-emerald-600 shadow-md shadow-emerald-950/5 hover:shadow-lg transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">Active Institutes</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-800 mt-3">
            {metrics ? metrics.activeInstitutes : '...'}
          </div>
          <div className="text-xs text-emerald-800/80 font-medium mt-1">Operational and compliant</div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-50 via-white to-amber-100/60 border border-amber-200 border-t-4 border-t-amber-500 shadow-md shadow-amber-950/5 hover:shadow-lg transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-900">Suspended</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-800 mt-3">
            {metrics ? metrics.suspendedInstitutes : '...'}
          </div>
          <div className="text-xs text-amber-800/80 font-medium mt-1">Temporarily locked</div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-sky-100/60 border border-sky-200 border-t-4 border-t-sky-600 shadow-md shadow-sky-950/5 hover:shadow-lg transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-900">Total Students</span>
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-xs">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-sky-800 mt-3">
            {metrics ? metrics.totalStudents : '...'}
          </div>
          <div className="text-xs text-sky-800/80 font-medium mt-1">Across all institutes</div>
        </div>
      </div>

      {/* Institutes Directory Table */}
      <div className="bg-slate-50/95 border border-indigo-200/80 rounded-2xl overflow-hidden shadow-md shadow-indigo-950/5">
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-950 via-indigo-900 to-violet-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="w-full sm:w-80 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by code, name, city..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs text-indigo-200 font-semibold">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <option value="" className="bg-slate-900 text-white">All Statuses</option>
              <option value="ACTIVE" className="bg-slate-900 text-white">Active</option>
              <option value="SUSPENDED" className="bg-slate-900 text-white">Suspended</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto bg-white/80">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-indigo-200/80 text-indigo-950 bg-indigo-50/90 uppercase tracking-wider">
                <th className="py-3 px-4 font-bold">Institute</th>
                <th className="py-3 px-4 font-bold">Code</th>
                <th className="py-3 px-4 font-bold">Location</th>
                <th className="py-3 px-4 font-bold">Metrics</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-600 font-medium">Loading institutes...</td>
                </tr>
              ) : institutes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-600 font-medium">No institutes found.</td>
                </tr>
              ) : (
                institutes.map((inst) => (
                  <tr key={inst.id} className="odd:bg-white even:bg-indigo-50/45 hover:bg-indigo-100/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900 text-sm">{inst.name}</div>
                      {inst.email && <div className="text-[11px] text-slate-700 font-medium">{inst.email}</div>}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-800">
                      <span className="bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-md text-xs">
                        {inst.code}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 font-medium">
                      {inst.city ? `${inst.city}${inst.state ? `, ${inst.state}` : ''}` : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-800">
                      <div className="flex items-center gap-2.5 text-xs">
                        <span><strong className="text-slate-900">{inst._count?.students || 0}</strong> Students</span>
                        <span className="text-slate-400">&bull;</span>
                        <span><strong className="text-slate-900">{inst._count?.staffProfiles || 0}</strong> Staff</span>
                        <span className="text-slate-400">&bull;</span>
                        <span><strong className="text-slate-900">{inst._count?.batches || 0}</strong> Batches</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {inst.status === 'ACTIVE' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                          <CheckCircle className="w-3 h-3 text-emerald-600" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-300">
                          <AlertTriangle className="w-3 h-3 text-rose-600" /> Suspended
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {/* View Details Action */}
                        <button
                          onClick={() => handleOpenDetails(inst.id)}
                          className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 hover:bg-indigo-100 transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Details
                        </button>

                        {/* Suspend or Activate Action */}
                        <button
                          onClick={() => setStatusActionTarget(inst)}
                          className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition ${
                            inst.status === 'ACTIVE'
                              ? 'border-rose-300 text-rose-800 hover:bg-rose-50'
                              : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                          }`}
                        >
                          {inst.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* ====================================================
          1. CREATE INSTITUTE MODAL (COMPLETE ONBOARDING FORM)
         ==================================================== */}
      {showCreateModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-gradient-to-b from-slate-100 via-[#EEF2F8] to-indigo-50/40 border border-indigo-200/80 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl text-slate-900">
              {/* Sticky Header */}
              <div className="px-6 py-4 bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#0F172A] border-b border-indigo-500/20 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-cyan-500/20 border border-indigo-400/30 shadow-lg shadow-indigo-950/50 flex items-center justify-center text-cyan-300">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">Onboard New Institute</h2>
                    <p className="text-xs text-indigo-200/90">Set up tenant details, subscription quotas, AI modules, and initial Academic Admin</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="text-indigo-200 hover:text-white p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form id="create-institute-form" onSubmit={handleCreateSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                {createError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-medium flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{createError}</span>
                  </div>
                )}

                {/* SECTION: INSTITUTE DETAILS */}
                <div className="bg-white border border-indigo-100 rounded-2xl overflow-hidden shadow-sm">
                  <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-50/90 via-slate-50 to-white border-b border-indigo-100/80 flex items-center justify-between">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-800 flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                        <Building2 className="w-4 h-4" />
                      </span>
                      Institute Details
                    </div>
                    <span className="text-[11px] text-indigo-600/80 font-semibold">* Required fields</span>
                  </div>

                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                        Institute Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={newInst.name}
                        onChange={(e) => setNewInst({ ...newInst, name: e.target.value })}
                        placeholder="e.g. Cambridge Academy of Sciences"
                        className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1.5">Legal Name (Optional)</label>
                      <input
                        type="text"
                        value={newInst.legalName}
                        onChange={(e) => setNewInst({ ...newInst, legalName: e.target.value })}
                        placeholder="Registered entity name"
                        className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                      />
                    </div>

                    {/* Auto-generated code badge */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1.5">Institute Code</label>
                      <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-600 flex items-center justify-between">
                        <span className="font-mono font-semibold text-indigo-700">Auto-assigned by system</span>
                        <span className="text-[10px] bg-white border border-indigo-200 px-2 py-0.5 rounded-full text-indigo-700 font-semibold">
                          e.g. INS-XXXXXX
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                        Institute Email <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={newInst.email}
                        onChange={(e) => setNewInst({ ...newInst, email: e.target.value })}
                        placeholder="contact@institute.edu"
                        className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                        Institute Phone <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={10}
                        pattern="\d{10}"
                        title="Enter a valid 10-digit phone number (numbers only)"
                        value={newInst.phone}
                        onChange={(e) => setNewInst({ ...newInst, phone: sanitizePhone10(e.target.value) })}
                        placeholder="10-digit mobile / landline"
                        className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                        Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={newInst.address}
                        onChange={(e) => setNewInst({ ...newInst, address: e.target.value })}
                        placeholder="Street address, Campus or Landmark"
                        className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-slate-800">
                          City <span className="text-rose-500">*</span>
                        </label>
                        <span className="text-[10px] text-indigo-600 font-medium">Auto-detects State</span>
                      </div>
                      <input
                        type="text"
                        required
                        value={newInst.city}
                        onChange={(e) => handleCityChange(e.target.value)}
                        placeholder="e.g. Bangalore"
                        className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                        State <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={newInst.state}
                        onChange={(e) => setNewInst({ ...newInst, state: e.target.value })}
                        placeholder="e.g. Karnataka"
                        className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-slate-800">
                          PIN / Postal Code <span className="text-rose-500">*</span>
                        </label>
                        {isLocating ? (
                          <span className="text-[10px] text-indigo-600 font-medium animate-pulse flex items-center gap-1">
                            <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Fetching...
                          </span>
                        ) : (
                          <span className="text-[10px] text-indigo-600 font-medium">Auto-fills City &amp; State</span>
                        )}
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        maxLength={6}
                        pattern="\d{6}"
                        title="Enter a valid 6-digit PIN / Postal Code"
                        value={newInst.postalCode}
                        onChange={(e) => handlePostalCodeChange(e.target.value)}
                        placeholder="e.g. 560001"
                        className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION: INITIAL ACADEMIC ADMIN */}
                <div className="bg-white border border-violet-100 rounded-2xl overflow-hidden shadow-sm">
                  <div className="px-5 py-3.5 bg-gradient-to-r from-violet-50/90 via-indigo-50/40 to-white border-b border-violet-100/80 flex items-center justify-between">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-violet-900 flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
                        <ShieldCheck className="w-4 h-4" />
                      </span>
                      Initial Academic Admin Account
                    </div>
                    <span className="text-[11px] text-violet-700/80 font-medium">Credentials shown after creation</span>
                  </div>

                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                        Admin Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={newInst.adminFullName}
                        onChange={(e) => setNewInst({ ...newInst, adminFullName: e.target.value })}
                        placeholder="e.g. Dr. Ramesh Kumar"
                        className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                        Admin Login Email / Username <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={newInst.adminEmail}
                        onChange={(e) => setNewInst({ ...newInst, adminEmail: e.target.value })}
                        placeholder="admin@institute.edu"
                        className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                        Admin Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={10}
                        pattern="\d{10}"
                        title="Enter a valid 10-digit phone number (numbers only)"
                        value={newInst.adminPhone}
                        onChange={(e) => setNewInst({ ...newInst, adminPhone: sanitizePhone10(e.target.value) })}
                        placeholder="10-digit mobile number"
                        className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition"
                      />
                    </div>

                    <div className="sm:col-span-2 bg-gradient-to-r from-indigo-50/90 to-violet-50/70 border border-indigo-200/80 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-indigo-950">
                      <KeyRound className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold">Auto-Generated Admin Password</div>
                        <div className="text-[11px] text-indigo-800 mt-0.5">
                          A secure password will be automatically generated upon onboarding and shown on the next screen. The admin or Super Admin can change it anytime later.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              {/* SECTION: SUBSCRIPTION PLAN & TENANT QUOTAS */}
              <div className="bg-white border border-emerald-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-50/90 via-teal-50/40 to-white border-b border-emerald-100/80 flex items-center justify-between">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                      <Layers className="w-4 h-4" />
                    </span>
                    Subscription Plan &amp; Tenant Quotas
                  </div>
                  <span className="text-[11px] text-emerald-700/80 font-medium">Enforced on student, staff &amp; branch creation</span>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1.5">Plan Tier</label>
                    <select
                      value={newInst.plan}
                      onChange={(e) => {
                        const plan = e.target.value as 'BASIC' | 'PRO' | 'ENTERPRISE';
                        const defaults =
                          plan === 'BASIC'
                            ? { maxStudents: 150, maxStaff: 15, maxBranches: 1 }
                            : plan === 'ENTERPRISE'
                              ? { maxStudents: 5000, maxStaff: 500, maxBranches: 50 }
                              : { maxStudents: 500, maxStaff: 50, maxBranches: 5 };
                        setNewInst({ ...newInst, plan, ...defaults });
                      }}
                      className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                    >
                      <option value="BASIC">BASIC (150 Students / 15 Staff / 1 Branch)</option>
                      <option value="PRO">PRO (500 Students / 50 Staff / 5 Branches)</option>
                      <option value="ENTERPRISE">ENTERPRISE (5000 Students / 500 Staff / 50 Branches)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1.5">Billing Status</label>
                    <select
                      value={newInst.billingStatus}
                      onChange={(e) =>
                        setNewInst({ ...newInst, billingStatus: e.target.value as 'ACTIVE' | 'TRIAL' | 'PAST_DUE' })
                      }
                      className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="TRIAL">TRIAL</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1.5">Max Students</label>
                    <input
                      type="number"
                      min={10}
                      required
                      value={newInst.maxStudents}
                      onChange={(e) => setNewInst({ ...newInst, maxStudents: Math.max(10, Number(e.target.value) || 10) })}
                      className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1.5">Max Staff</label>
                    <input
                      type="number"
                      min={2}
                      required
                      value={newInst.maxStaff}
                      onChange={(e) => setNewInst({ ...newInst, maxStaff: Math.max(2, Number(e.target.value) || 2) })}
                      className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1.5">Max Branches</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={newInst.maxBranches}
                      onChange={(e) => setNewInst({ ...newInst, maxBranches: Math.max(1, Number(e.target.value) || 1) })}
                      className="w-full bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                    />
                  </div>
                </div>
                </div>
              </div>

              {/* SECTION: AI MODULE ALLOCATION */}
              <div className="bg-white border border-amber-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="px-5 py-3.5 bg-gradient-to-r from-amber-50/90 via-orange-50/40 to-white border-b border-amber-100/80 flex items-center justify-between">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    AI Module Allocation
                  </div>
                  <span className="text-[11px] text-amber-700/80 font-medium">Controls active AI modules for this institute</span>
                </div>

                <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {([
                    { key: 'evaluateAi', label: 'Evaluate AI', desc: 'MarkWise answer sheet grading' },
                    { key: 'questionPaperAi', label: 'Question Paper AI', desc: 'Syllabus-to-paper generator' },
                    { key: 'edugenAi', label: 'Edugen AI', desc: 'Student AI tutor & quizzes' },
                  ] as const).map((mod) => (
                    <label
                      key={mod.key}
                      className={`flex items-start gap-2.5 p-3.5 rounded-xl border cursor-pointer transition ${
                        newInst[mod.key]
                          ? 'bg-gradient-to-br from-indigo-50 to-violet-50/80 border-indigo-300 ring-1 ring-indigo-500/20 shadow-xs'
                          : 'bg-slate-50 border-slate-200 opacity-80'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={newInst[mod.key]}
                        onChange={(e) => setNewInst({ ...newInst, [mod.key]: e.target.checked })}
                        className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">{mod.label}</div>
                        <div className="text-[11px] text-slate-600 mt-0.5">{mod.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-6 py-4 border-t border-slate-200/80 bg-white/95 backdrop-blur-sm flex items-center justify-between gap-3 shrink-0">
              <span className="hidden sm:inline text-[11px] font-medium text-slate-400">
                Provisioning creates tenant isolation &amp; admin login
              </span>
              <div className="flex items-center gap-3 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="create-institute-form"
                  disabled={createLoading}
                  className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-md shadow-indigo-700/25 transition disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {createLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Provisioning...
                    </>
                  ) : (
                    'Create Institute & Admin'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ====================================================
          2. SUCCESS MODAL SHOWING GENERATED CODE
         ==================================================== */}
      {createdInstitute &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl text-slate-900">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800">
                  <CheckCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Institute Onboarded</h3>
                  <p className="text-xs text-slate-500">Unique code assigned and persisted</p>
                </div>
              </div>
              <button
                onClick={() => setCreatedInstitute(null)}
                className="text-slate-400 hover:text-slate-900 p-1 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-xs">
              <div>
                <span className="text-slate-500 block mb-1">Institute Name</span>
                <div className="font-bold text-slate-900 text-sm">{createdInstitute.name}</div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] uppercase tracking-wider text-indigo-600 font-bold block mb-1.5">
                  Generated Institute Code
                </span>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xl font-black text-slate-900 tracking-wider">
                    {createdInstitute.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(createdInstitute.code);
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 2500);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs transition-colors shadow-sm"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-300" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Code
                      </>
                    )}
                  </button>
                </div>
              </div>

              {createdInstitute.adminEmail && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div>
                    <span className="text-slate-500 block mb-0.5">Assigned Academic Admin</span>
                    <div className="text-slate-900 font-mono text-xs font-semibold">{createdInstitute.adminEmail}</div>
                  </div>
                  {createdInstitute.adminPassword && (
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                      <div>
                        <span className="text-slate-500 block text-[11px]">Auto-Generated Password</span>
                        <span className="font-mono font-bold text-slate-900 text-xs">{createdInstitute.adminPassword}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(createdInstitute.adminPassword || '');
                          setCopiedAdminPass(true);
                          setTimeout(() => setCopiedAdminPass(false), 2500);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-indigo-600 font-semibold text-[11px] hover:bg-slate-100"
                      >
                        {copiedAdminPass ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        {copiedAdminPass ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  )}
                  <span className="text-[11px] text-slate-400 block">
                    This password can be changed anytime from the Admin account or Reset Password menu.
                  </span>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setCreatedInstitute(null)}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2.5 rounded-xl transition shadow-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ====================================================
          3. INSTITUTE DETAILS DRAWER / MODAL
         ==================================================== */}
      {selectedInstituteId &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-end bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-gradient-to-b from-slate-100 via-[#EEF2F8] to-indigo-50/40 border-l border-indigo-200 w-full max-w-2xl h-full shadow-2xl flex flex-col text-slate-900 overflow-hidden">
              {/* Drawer Header — dark indigo/slate */}
              <div className="px-6 py-4 bg-gradient-to-r from-[#0F172A] via-[#1E1B4B] to-[#0F172A] border-b border-indigo-500/20 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-cyan-500/20 border border-indigo-400/30 shadow-lg shadow-indigo-950/50 flex items-center justify-center text-cyan-300">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-lg font-extrabold text-white tracking-tight">
                        {detailData?.institute.name || 'Institute Details'}
                      </h2>
                      {detailData?.institute.status && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            detailData.institute.status === 'ACTIVE'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              detailData.institute.status === 'ACTIVE' ? 'bg-emerald-400' : 'bg-rose-400'
                            }`}
                          />
                          {detailData.institute.status}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-indigo-200/90 mt-1">
                      <span>Code:</span>
                      <strong className="font-mono text-[11px] text-cyan-300 bg-cyan-500/15 border border-cyan-400/30 px-2 py-0.5 rounded-md">
                        {detailData?.institute.code || '...'}
                      </strong>
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleCloseDetails}
                  className="text-indigo-200 hover:text-white p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {detailLoading ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                  <RefreshCw className="w-8 h-8 animate-spin text-indigo-600 mb-3" />
                  <span className="text-xs font-semibold">Loading institute details...</span>
                </div>
              ) : detailError ? (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{detailError}</span>
                </div>
              ) : detailData ? (
                <>
                  {/* Institutional Metrics Overview */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-xl bg-gradient-to-br from-white to-indigo-50/80 border border-indigo-200/80 border-t-4 border-t-indigo-500 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Students</span>
                        <span className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                          <GraduationCap className="w-4 h-4" />
                        </span>
                      </div>
                      <div className="text-2xl font-extrabold text-indigo-950 mt-2">
                        {detailData.institute._count?.students ?? 0}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-gradient-to-br from-white to-emerald-50/80 border border-emerald-200/80 border-t-4 border-t-emerald-500 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Staff</span>
                        <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                          <UserCheck className="w-4 h-4" />
                        </span>
                      </div>
                      <div className="text-2xl font-extrabold text-emerald-950 mt-2">
                        {detailData.institute._count?.staffProfiles ?? 0}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-gradient-to-br from-white to-violet-50/80 border border-violet-200/80 border-t-4 border-t-violet-500 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-violet-700">Batches</span>
                        <span className="w-7 h-7 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
                          <Layers className="w-4 h-4" />
                        </span>
                      </div>
                      <div className="text-2xl font-extrabold text-violet-950 mt-2">
                        {detailData.institute._count?.batches ?? 0}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-gradient-to-br from-white to-amber-50/80 border border-amber-200/80 border-t-4 border-t-amber-500 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Subjects</span>
                        <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
                          <BookOpen className="w-4 h-4" />
                        </span>
                      </div>
                      <div className="text-2xl font-extrabold text-amber-950 mt-2">
                        {detailData.institute._count?.subjects ?? 0}
                      </div>
                    </div>
                  </div>

                  {/* SECTION 1: INSTITUTE INFORMATION */}
                  <div className="rounded-2xl bg-white border border-indigo-100 shadow-sm overflow-hidden">
                    <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-50/90 via-slate-50 to-white border-b border-indigo-100/80 flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-800 flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                          <Building2 className="w-4 h-4" />
                        </span>
                        Institute Information
                      </span>
                      <button
                        onClick={() => {
                          setStatusActionTarget(detailData.institute);
                        }}
                        className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                          detailData.institute.status === 'ACTIVE'
                            ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {detailData.institute.status === 'ACTIVE' ? 'Suspend Institute' : 'Activate Institute'}
                      </button>
                    </div>

                    <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-50/90 border border-slate-200/70 rounded-xl p-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Institute Name</span>
                        <div className="font-bold text-slate-900 text-sm">{detailData.institute.name}</div>
                      </div>

                      <div className="bg-slate-50/90 border border-slate-200/70 rounded-xl p-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Institute Code</span>
                        <div className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-200 inline-block">
                          {detailData.institute.code}
                        </div>
                      </div>

                      {detailData.institute.legalName && (
                        <div className="bg-slate-50/90 border border-slate-200/70 rounded-xl p-3 sm:col-span-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Legal Entity Name</span>
                          <div className="font-semibold text-slate-900">{detailData.institute.legalName}</div>
                        </div>
                      )}

                      <div className="bg-slate-50/90 border border-slate-200/70 rounded-xl p-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Email</span>
                        <div className="text-slate-900 font-medium flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="truncate">{detailData.institute.email || '—'}</span>
                        </div>
                      </div>

                      <div className="bg-slate-50/90 border border-slate-200/70 rounded-xl p-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Phone</span>
                        <div className="text-slate-900 font-medium flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>{detailData.institute.phone || '—'}</span>
                        </div>
                      </div>

                      <div className="sm:col-span-2 bg-slate-50/90 border border-slate-200/70 rounded-xl p-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Location & Address</span>
                        <div className="text-slate-900 font-medium flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                          <span>
                            {[
                              detailData.institute.address,
                              detailData.institute.city,
                              detailData.institute.state,
                              detailData.institute.postalCode,
                            ]
                              .filter(Boolean)
                              .join(', ') || 'No address specified'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 2: ACADEMIC ADMIN ACCOUNT */}
                  <div className="rounded-2xl bg-white border border-indigo-100 shadow-sm overflow-hidden">
                    <div className="px-5 py-3.5 bg-gradient-to-r from-violet-50/90 via-indigo-50/40 to-white border-b border-indigo-100/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-violet-900 flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
                          <ShieldCheck className="w-4 h-4" />
                        </span>
                        Academic Admin Account
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {detailData.adminAccount && (
                          <button
                            type="button"
                            onClick={() => {
                              const admin = detailData.adminAccount;
                              if (!admin) return;
                              const passText = admin.passwordOnRecord
                                ? `\nPassword: ${admin.passwordOnRecord}`
                                : '';
                              const block = `TuitionOS Academic Admin Credentials (${detailData.institute?.name})\nInstitute Code: ${detailData.institute?.code}\nLogin Email: ${admin.email}${passText}`;
                              copyCredentialField(block, 'all-creds');
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
                          >
                            {copiedCredKey === 'all-creds' ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Copy Credentials
                              </>
                            )}
                          </button>
                        )}
                        <button
                          onClick={handleOpenEditAdminModal}
                          disabled={!detailData.adminAccount}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition disabled:opacity-50 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-indigo-500" /> Edit Details
                        </button>
                        <button
                          onClick={handleOpenResetPasswordModal}
                          disabled={!detailData.adminAccount}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white transition disabled:opacity-50 shadow-sm cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" /> Reset Password
                        </button>
                      </div>
                    </div>

                    {detailData.adminAccount ? (
                      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="bg-slate-50/90 border border-slate-200/70 rounded-xl p-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Admin Full Name</span>
                          <div className="font-bold text-slate-900 text-sm">
                            {detailData.adminAccount.fullName}
                          </div>
                        </div>

                        <div className="bg-slate-50/90 border border-slate-200/70 rounded-xl p-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Login Email / Username</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-slate-900 font-semibold select-all truncate">
                              {detailData.adminAccount.email}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyCredentialField(detailData.adminAccount?.email || '', 'admin-email')}
                              className="p-1 rounded-md bg-white hover:bg-indigo-50 border border-slate-200 text-indigo-600 transition shrink-0 cursor-pointer"
                              title="Copy login email"
                            >
                              {copiedCredKey === 'admin-email' ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="bg-slate-50/90 border border-slate-200/70 rounded-xl p-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Phone Number</span>
                          <div className="flex items-center gap-2 text-slate-900 font-medium">
                            <span>{detailData.adminAccount.phone || '—'}</span>
                            {detailData.adminAccount.phone && (
                              <button
                                type="button"
                                onClick={() => copyCredentialField(detailData.adminAccount?.phone || '', 'admin-phone')}
                                className="p-1 rounded-md bg-white hover:bg-indigo-50 border border-slate-200 text-indigo-600 transition shrink-0 cursor-pointer"
                                title="Copy phone number"
                              >
                                {copiedCredKey === 'admin-phone' ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="bg-slate-50/90 border border-slate-200/70 rounded-xl p-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Account Status</span>
                          <div className="flex items-center gap-2 mt-0.5">
                            {detailData.adminAccount.isActive ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100/80 px-2.5 py-0.5 rounded-full border border-emerald-300">
                                <CheckCircle className="w-3 h-3 text-emerald-600" /> Active Account
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-800 bg-rose-100/80 px-2.5 py-0.5 rounded-full border border-rose-300">
                                <UserX className="w-3 h-3 text-rose-600" /> Inactive
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="bg-slate-50/90 border border-slate-200/70 rounded-xl p-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Login Password</span>
                          {detailData.adminAccount.passwordOnRecord ? (
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="font-mono text-slate-900 font-semibold bg-white px-2.5 py-1 rounded-lg border border-slate-200 select-all">
                                {showDrawerAdminPassword
                                  ? detailData.adminAccount.passwordOnRecord
                                  : '••••••••••'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setShowDrawerAdminPassword((v) => !v)}
                                className="p-1.5 rounded-md bg-white hover:bg-indigo-50 border border-slate-200 text-indigo-600 transition cursor-pointer"
                                title={showDrawerAdminPassword ? 'Hide password' : 'Show password'}
                              >
                                {showDrawerAdminPassword ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  copyCredentialField(
                                    detailData.adminAccount?.passwordOnRecord || '',
                                    'admin-pass'
                                  )
                                }
                                className="p-1.5 rounded-md bg-white hover:bg-indigo-50 border border-slate-200 text-indigo-600 transition cursor-pointer"
                                title="Copy password"
                              >
                                {copiedCredKey === 'admin-pass' ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100/80 px-2.5 py-0.5 rounded-full border border-emerald-300">
                                <Check className="w-3 h-3 text-emerald-600" /> Active Password Set
                              </span>
                              <button
                                type="button"
                                onClick={handleOpenResetPasswordModal}
                                className="text-[11px] font-semibold text-indigo-600 underline hover:text-slate-900 cursor-pointer"
                              >
                                Reset to view/copy
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="bg-slate-50/90 border border-slate-200/70 rounded-xl p-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Last Login</span>
                          <div className="text-slate-900 font-medium">
                            {detailData.adminAccount.lastLoginAt
                              ? new Date(detailData.adminAccount.lastLoginAt).toLocaleString()
                              : 'Never logged in'}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-8 text-center text-slate-500 text-xs">
                        No Academic Admin account found for this institute.
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>

            {/* Drawer Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200/80 bg-white/95 backdrop-blur-sm flex items-center justify-between shrink-0">
              <span className="text-[11px] font-medium text-slate-400">
                TuitionOS Institute Governance
              </span>
              <button
                type="button"
                onClick={handleCloseDetails}
                className="px-5 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition cursor-pointer"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ====================================================
          4. EDIT ADMIN ACCOUNT DETAILS MODAL
         ==================================================== */}
      {showEditAdminModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 shadow-2xl text-slate-900">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-indigo-600">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Edit Admin Account Details</h3>
                  <p className="text-xs text-slate-500">Update permitted academic administrator profile fields</p>
                </div>
              </div>
              <button
                onClick={() => setShowEditAdminModal(false)}
                className="text-slate-400 hover:text-slate-900 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editAdminError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{editAdminError}</span>
              </div>
            )}

            <form onSubmit={handleEditAdminSubmit} className="space-y-4 mt-5 text-xs">
              <div>
                <label className="block text-xs font-semibold text-indigo-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editAdminForm.fullName}
                  onChange={(e) => setEditAdminForm({ ...editAdminForm, fullName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-indigo-600 mb-1">
                  Login Email / Username
                </label>
                <input
                  type="email"
                  required
                  value={editAdminForm.email}
                  onChange={(e) => setEditAdminForm({ ...editAdminForm, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400"
                />
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  Must be unique across the platform.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-indigo-600 mb-1">
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  pattern="\d{10}"
                  title="Enter a valid 10-digit phone number (numbers only)"
                  value={editAdminForm.phone}
                  onChange={(e) => setEditAdminForm({ ...editAdminForm, phone: sanitizePhone10(e.target.value) })}
                  placeholder="10-digit mobile number"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editAdminForm.isActive}
                    onChange={(e) => setEditAdminForm({ ...editAdminForm, isActive: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-200 focus:ring-slate-400"
                  />
                  <span className="text-xs font-semibold text-slate-900">
                    Account is Active (Uncheck to suspend login for this admin)
                  </span>
                </label>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditAdminModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editAdminLoading}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-md shadow-indigo-700/30 transition disabled:opacity-50 flex items-center gap-2"
                >
                  {editAdminLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving Changes...
                    </>
                  ) : (
                    'Save Account Changes'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ====================================================
          5. RESET PASSWORD MODAL
         ==================================================== */}
      {showResetPasswordModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl text-slate-900">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Reset Admin Password</h3>
                  <p className="text-xs text-slate-500">Issue a temporary password for this administrator</p>
                </div>
              </div>
              <button
                onClick={() => setShowResetPasswordModal(false)}
                className="text-slate-400 hover:text-slate-900 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {resetError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{resetError}</span>
              </div>
            )}

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4 mt-5 text-xs">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-indigo-600">Password Option</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResetPassMode('AUTO')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                      resetPassMode === 'AUTO'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-indigo-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Auto-Generate
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetPassMode('MANUAL')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                      resetPassMode === 'MANUAL'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-indigo-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Set Manually
                  </button>
                </div>
              </div>

              {resetPassMode === 'AUTO' ? (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-indigo-600 text-xs">
                  <span className="font-semibold block mb-1 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-slate-400" /> Cryptographic Generation
                  </span>
                  A secure, temporary password will be generated, hashed with Argon2id, and displayed once for you to copy.
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-indigo-600 mb-1">
                    Temporary Password (Min 8 characters)
                  </label>
                  <div className="relative">
                    <input
                      type={showCustomPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={customPassword}
                      onChange={(e) => setCustomPassword(e.target.value)}
                      placeholder="Enter new temporary password"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCustomPassword(!showCustomPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-indigo-600"
                    >
                      {showCustomPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                <strong>Note:</strong> The new password takes effect immediately and will be saved on record for Super Admin viewing and copying.
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowResetPasswordModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-md shadow-indigo-700/30 transition disabled:opacity-50 flex items-center gap-2"
                >
                  {resetLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Resetting...
                    </>
                  ) : (
                    'Confirm Password Reset'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ====================================================
          6. ONE-TIME TEMPORARY PASSWORD COPY DISPLAY
         ==================================================== */}
      {oneTimePasswordData &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl text-slate-900">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800">
                  <CheckCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Temporary Password Ready</h3>
                  <p className="text-xs text-slate-500">Copy and securely share with administrator</p>
                </div>
              </div>
              <button
                onClick={() => setOneTimePasswordData(null)}
                className="text-slate-400 hover:text-slate-900 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-xs">
              <div>
                <span className="text-slate-500 block mb-0.5">Academic Admin Account</span>
                <div className="font-semibold text-slate-900 text-sm">{oneTimePasswordData.adminEmail}</div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] uppercase tracking-wider text-indigo-600 font-bold block mb-1.5">
                  Temporary Password
                </span>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-lg font-black text-slate-900 tracking-wider select-all">
                    {oneTimePasswordData.temporaryPassword}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(oneTimePasswordData.temporaryPassword);
                      setCopiedTempPassword(true);
                      setTimeout(() => setCopiedTempPassword(false), 2500);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs transition-colors shadow-sm"
                  >
                    {copiedTempPassword ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-300" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Password
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] leading-relaxed">
                <strong>Saved on Record:</strong> This password is active immediately and can also be viewed or copied anytime from the Institute Details drawer.
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const text = `Login Email: ${oneTimePasswordData.adminEmail}\nPassword: ${oneTimePasswordData.temporaryPassword}`;
                  copyCredentialField(text, 'modal-both');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-indigo-600 text-xs font-semibold transition cursor-pointer"
              >
                {copiedCredKey === 'modal-both' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied Credentials!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy Email &amp; Password
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setOneTimePasswordData(null)}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2.5 rounded-xl transition shadow-sm"
              >
                I have securely saved or shared this password
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ====================================================
          7. STATUS TOGGLE CONFIRMATION MODAL
         ==================================================== */}
      {statusActionTarget &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl text-slate-900">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  statusActionTarget.status === 'ACTIVE'
                    ? 'bg-rose-50 border border-rose-200 text-rose-800'
                    : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {statusActionTarget.status === 'ACTIVE' ? 'Suspend Institute' : 'Reactivate Institute'}
                </h3>
                <p className="text-xs text-slate-500">Institute ID: {statusActionTarget.id}</p>
              </div>
            </div>

            <div className="py-4 text-xs text-indigo-600 space-y-2">
              <p>
                Are you sure you want to{' '}
                <strong>{statusActionTarget.status === 'ACTIVE' ? 'suspend' : 'activate'}</strong> "
                {statusActionTarget.name}" ({statusActionTarget.code})?
              </p>
              {statusActionTarget.status === 'ACTIVE' ? (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                  When suspended, faculty, staff and students will be locked out from signing in. All historical data, student records and attendances are safely preserved.
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] leading-relaxed">
                  When reactivated, all valid members of this institute will regain active access immediately.
                </div>
              )}
            </div>

            <div className="pt-3 flex justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStatusActionTarget(null)}
                disabled={statusUpdating}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStatusToggle}
                disabled={statusUpdating}
                className={`text-xs font-semibold px-4 py-2 rounded-xl text-white transition shadow-sm flex items-center gap-1.5 ${
                  statusActionTarget.status === 'ACTIVE'
                    ? 'bg-rose-700 hover:bg-rose-800'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                {statusUpdating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Updating...
                  </>
                ) : statusActionTarget.status === 'ACTIVE' ? (
                  'Yes, Suspend Institute'
                ) : (
                  'Yes, Activate Institute'
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
