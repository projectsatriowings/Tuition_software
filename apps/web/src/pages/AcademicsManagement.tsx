import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { apiFetch } from '../services/api';
import { Batch, Subject } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/useAuth';
import { getRoleTheme } from '../utils/roleTheme';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { StudentAvatar } from '../components/StudentAvatar';
import { SchedulePicker } from '../components/SchedulePicker';
import {
  Layers,
  BookOpen,
  Plus,
  X,
  Users,
  Edit2,
  Trash2,
  Power,
  GraduationCap,
  CheckCircle2,
  Search,
  UserCheck,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  BookMarked,
  Info,
  Calendar,
  Clock,
  ArrowLeft,
  Check,
  AlertCircle,
  Phone,
  Award,
  RefreshCw,
} from 'lucide-react';

interface StaffOption {
  staffProfileId: string;
  userId: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  employeeCode: string | null;
  designation: string;
}

interface StudentOption {
  id: string;
  admissionNumber: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  photoUrl?: string | null;
  status: string;
}

interface AcademicsManagementProps {
  onNavigateTab?: (tab: string) => void;
}

export const AcademicsManagement: React.FC<AcademicsManagementProps> = ({ onNavigateTab }) => {
  const { success, error, info } = useToast();
  const { user } = useAuth();
  const theme = getRoleTheme(user?.role);

  const [batches, setBatches] = useState<Batch[]>([]);
  const [availableStaff, setAvailableStaff] = useState<StaffOption[]>([]);
  const [instituteStudents, setInstituteStudents] = useState<StudentOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state for batches
  const [batchSearch, setBatchSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [yearFilter, setYearFilter] = useState<string>('ALL');

  // Currently viewed/selected batch for full details
  const [selectedBatchDetails, setSelectedBatchDetails] = useState<Batch | null>(null);
  const [batchDetailTab, setBatchDetailTab] = useState<'overview' | 'subjects' | 'students' | 'allocations' | 'staff'>('overview');
  const [batchDetailLoading, setBatchDetailLoading] = useState(false);

  // Modals
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [batchStep, setBatchStep] = useState<1 | 2 | 3>(1);
  const [batchModalError, setBatchModalError] = useState<string | null>(null);
  const [savingBatch, setSavingBatch] = useState(false);

  // Batch Subject Modals
  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [editingBatchSubject, setEditingBatchSubject] = useState<any | null>(null);
  const [subjectModalError, setSubjectModalError] = useState<string | null>(null);
  const [savingSubject, setSavingSubject] = useState(false);

  // Enroll Student Modal
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [selectedStudentToEnroll, setSelectedStudentToEnroll] = useState('');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [enrollingStudent, setEnrollingStudent] = useState(false);

  // Assign Staff Modal
  const [showAssignStaffModal, setShowAssignStaffModal] = useState(false);
  const [selectedStaffToAssign, setSelectedStaffToAssign] = useState('');
  const [assigningStaff, setAssigningStaff] = useState(false);

  // Student Subject Allocations Modal
  const [allocatingStudent, setAllocatingStudent] = useState<any | null>(null);
  const [selectedAllocationSubjectIds, setSelectedAllocationSubjectIds] = useState<string[]>([]);
  const [allocationLoading, setAllocationLoading] = useState(false);

  // Confirmation Modals
  const [confirmDeactivate, setConfirmDeactivate] = useState<{ isOpen: boolean; batch: Batch | null }>({
    isOpen: false,
    batch: null,
  });
  const [confirmDeleteBatch, setConfirmDeleteBatch] = useState<{ isOpen: boolean; batch: Batch | null }>({
    isOpen: false,
    batch: null,
  });
  const [deleteBatchLoading, setDeleteBatchLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [confirmRemoveSubject, setConfirmRemoveSubject] = useState<{ isOpen: boolean; subjectId: string; subjectName: string }>({
    isOpen: false,
    subjectId: '',
    subjectName: '',
  });

  // Batch Form State
  const [batchForm, setBatchForm] = useState({
    name: '',
    code: '',
    academicYear: '2026-2027',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    description: '',
    schedule: '',
    isActive: true,
    staffProfileIds: [] as string[],
    studentIds: [] as string[],
  });
  const [batchStudentSearch, setBatchStudentSearch] = useState('');

  // Subject Inside Batch Form State
  const [subjectForm, setSubjectForm] = useState({
    name: '',
    code: '',
    description: '',
    staffProfileId: '',
    schedule: '',
    isActive: true,
  });

  // Fetch initial batch list and helper options (supports silent background sync)
  const fetchData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setIsSyncing(true);
      const [batchesRes, staffRes, studentsRes] = await Promise.all([
        apiFetch('/academics/batches'),
        apiFetch('/academics/staff').catch(() => ({ data: { staff: [] } })),
        apiFetch('/students?status=ACTIVE').catch(() => ({ data: { students: [] } })),
      ]);

      setBatches(batchesRes.data?.batches || []);
      setAvailableStaff(staffRes.data?.staff || []);
      setInstituteStudents(studentsRes.data?.students || []);
    } catch (err: any) {
      if (!silent) error(err.message || 'Failed to load academics data');
    } finally {
      if (!silent) setLoading(false);
      setIsSyncing(false);
    }
  }, [error]);

  useEffect(() => {
    fetchData();

    // Auto-sync whenever user focuses the window (e.g. returning from DB editor/tool)
    const handleFocus = () => fetchData(true);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') fetchData(true);
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchData]);

  // Load detailed batch with subjects, roster, allocations and faculty
  const loadBatchDetails = async (batchId: string) => {
    setBatchDetailLoading(true);
    try {
      const res = await apiFetch(`/academics/batches/${batchId}`);
      if (res.success && res.data?.batch) {
        setSelectedBatchDetails(res.data.batch);
      }
    } catch (err: any) {
      error(err.message || 'Failed to load batch details');
    } finally {
      setBatchDetailLoading(false);
    }
  };

  // Open Create Batch
  const handleOpenCreateBatch = () => {
    setEditingBatch(null);
    setBatchStep(1);
    setBatchModalError(null);
    setBatchStudentSearch('');
    setBatchForm({
      name: '',
      code: '',
      academicYear: '2026-2027',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      description: '',
      schedule: '',
      isActive: true,
      staffProfileIds: [] as string[],
      studentIds: [] as string[],
    });
    setShowBatchModal(true);
  };

  // Open Edit Batch
  const handleOpenEditBatch = (b: Batch) => {
    setEditingBatch(b);
    setBatchStep(1);
    setBatchModalError(null);
    setBatchStudentSearch('');

    const sourceBatch = selectedBatchDetails?.id === b.id ? selectedBatchDetails : b;
    const existingStaffIds =
      sourceBatch.staffAssignments?.map((sa: any) => sa.staffProfileId).filter(Boolean) || [];
    const existingStudentIds =
      sourceBatch.enrolledStudents?.map((st: any) => st.id).filter(Boolean) ||
      sourceBatch.enrollments?.map((e: any) => e.studentId).filter(Boolean) ||
      [];

    setBatchForm({
      name: b.name,
      code: b.code || '',
      academicYear: b.academicYear,
      startDate: b.startDate ? new Date(b.startDate).toISOString().split('T')[0] : '',
      endDate: b.endDate ? new Date(b.endDate).toISOString().split('T')[0] : '',
      description: b.description || '',
      schedule: b.schedule || '',
      isActive: b.isActive,
      staffProfileIds: Array.from(new Set(existingStaffIds)),
      studentIds: Array.from(new Set(existingStudentIds)),
    });
    setShowBatchModal(true);
  };

  // Open Add Subject Modal
  const handleOpenAddSubject = () => {
    setEditingBatchSubject(null);
    setSubjectModalError(null);
    setSubjectForm({
      name: '',
      code: '',
      description: '',
      staffProfileId: '',
      schedule: '',
      isActive: true,
    });
    setShowAddSubjectModal(true);
  };

  // Save Batch (Create or Edit)
  const handleSaveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingBatch) return;
    setBatchModalError(null);
    setSavingBatch(true);
    try {
      if (editingBatch) {
        const res = await apiFetch(`/academics/batches/${editingBatch.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: batchForm.name,
            code: batchForm.code || undefined,
            academicYear: batchForm.academicYear,
            startDate: batchForm.startDate || undefined,
            endDate: batchForm.endDate || null,
            description: batchForm.description || null,
            schedule: batchForm.schedule || null,
            isActive: batchForm.isActive,
            staffProfileIds: batchForm.staffProfileIds,
            studentIds: batchForm.studentIds,
          }),
        });
        if (res.success) {
          success(`Batch '${batchForm.name}' updated successfully`);
          setShowBatchModal(false);
          setEditingBatch(null);
          await fetchData();
          if (selectedBatchDetails?.id === editingBatch.id) {
            loadBatchDetails(editingBatch.id);
          }
        }
      } else {
        const res = await apiFetch('/academics/batches', {
          method: 'POST',
          body: JSON.stringify({
            name: batchForm.name,
            code: batchForm.code || undefined,
            academicYear: batchForm.academicYear,
            startDate: batchForm.startDate || undefined,
            endDate: batchForm.endDate || undefined,
            description: batchForm.description || undefined,
            schedule: batchForm.schedule || undefined,
            isActive: batchForm.isActive,
            staffProfileIds: batchForm.staffProfileIds.length > 0 ? batchForm.staffProfileIds : undefined,
            studentIds: batchForm.studentIds.length > 0 ? batchForm.studentIds : undefined,
          }),
        });
        if (res.success && res.data?.batch) {
          success(`Batch '${batchForm.name}' created successfully`);
          setShowBatchModal(false);
          setBatchForm({
            name: '',
            code: '',
            academicYear: '2026-2027',
            startDate: new Date().toISOString().split('T')[0],
            endDate: '',
            description: '',
            schedule: '',
            isActive: true,
            staffProfileIds: [] as string[],
            studentIds: [] as string[],
          });
          await fetchData();
          loadBatchDetails(res.data.batch.id);
        }
      }
    } catch (err: any) {
      const msg = err.message || 'Failed to save batch';
      setBatchModalError(msg);
      error(msg);
    } finally {
      setSavingBatch(false);
    }
  };

  // Toggle Batch Active/Inactive Status
  const handleToggleBatchStatus = async (b: Batch) => {
    try {
      const nextStatus = !b.isActive;
      const res = await apiFetch(`/academics/batches/${b.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextStatus }),
      });
      if (res.success) {
        success(`Batch '${b.name}' ${nextStatus ? 'activated' : 'deactivated'} successfully`);
        setConfirmDeactivate({ isOpen: false, batch: null });
        fetchData();
        if (selectedBatchDetails?.id === b.id) {
          loadBatchDetails(b.id);
        }
      }
    } catch (err: any) {
      error(err.message || 'Failed to change batch status');
    }
  };

  // Manual Trigger to Synchronize directly with Database
  const handleManualSync = async () => {
    await fetchData();
    info('Synchronized with database');
  };

  // Delete Batch Permanently from Database
  const handleDeleteBatch = async () => {
    if (!confirmDeleteBatch.batch) return;
    setDeleteBatchLoading(true);
    try {
      const res = await apiFetch(`/academics/batches/${confirmDeleteBatch.batch.id}`, {
        method: 'DELETE',
      });
      if (res.success) {
        success(res.message || 'Batch deleted from database');
        setConfirmDeleteBatch({ isOpen: false, batch: null });
        fetchData();
        if (selectedBatchDetails?.id === confirmDeleteBatch.batch.id) {
          setSelectedBatchDetails(null);
        }
      } else {
        error(res.error || 'Failed to delete batch');
      }
    } catch (err: any) {
      error(err.message || 'Failed to delete batch');
    } finally {
      setDeleteBatchLoading(false);
    }
  };

  // Add or Edit Subject inside Batch
  const handleSaveBatchSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchDetails || savingSubject) return;
    setSubjectModalError(null);
    setSavingSubject(true);
    try {
      if (editingBatchSubject) {
        const res = await apiFetch(`/academics/batches/${selectedBatchDetails.id}/subjects/${editingBatchSubject.subjectId || editingBatchSubject.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: subjectForm.name,
            code: subjectForm.code && subjectForm.code.trim() ? subjectForm.code.trim() : null,
            description: subjectForm.description || undefined,
            staffProfileId: subjectForm.staffProfileId || null,
            schedule: subjectForm.schedule || undefined,
            isActive: subjectForm.isActive,
          }),
        });
        if (res.success) {
          success(`Subject '${subjectForm.name}' updated inside batch`);
          setShowAddSubjectModal(false);
          setEditingBatchSubject(null);
          loadBatchDetails(selectedBatchDetails.id);
          fetchData();
        }
      } else {
        const res = await apiFetch(`/academics/batches/${selectedBatchDetails.id}/subjects`, {
          method: 'POST',
          body: JSON.stringify({
            name: subjectForm.name,
            code: subjectForm.code && subjectForm.code.trim() ? subjectForm.code.trim() : null,
            description: subjectForm.description || undefined,
            staffProfileId: subjectForm.staffProfileId || undefined,
            schedule: subjectForm.schedule || undefined,
            isActive: subjectForm.isActive,
          }),
        });
        if (res.success) {
          success(`Subject '${subjectForm.name}' added to batch successfully`);
          setShowAddSubjectModal(false);
          setSubjectForm({
            name: '',
            code: '',
            description: '',
            staffProfileId: '',
            schedule: '',
            isActive: true,
          });
          loadBatchDetails(selectedBatchDetails.id);
          fetchData();
        }
      }
    } catch (err: any) {
      const msg = err.message || 'Failed to save subject inside batch';
      setSubjectModalError(msg);
      error(msg);
    } finally {
      setSavingSubject(false);
    }
  };

  // Remove Subject from Batch
  const handleRemoveSubject = async () => {
    if (!selectedBatchDetails || !confirmRemoveSubject.subjectId) return;
    try {
      const res = await apiFetch(`/academics/batches/${selectedBatchDetails.id}/subjects/${confirmRemoveSubject.subjectId}`, {
        method: 'DELETE',
      });
      if (res.success) {
        success(`Subject '${confirmRemoveSubject.subjectName}' removed from batch`);
        setConfirmRemoveSubject({ isOpen: false, subjectId: '', subjectName: '' });
        loadBatchDetails(selectedBatchDetails.id);
        fetchData();
      }
    } catch (err: any) {
      error(err.message || 'Failed to remove subject from batch');
    }
  };

  // Enroll Student in Batch
  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchDetails || !selectedStudentToEnroll || enrollingStudent) return;
    setEnrollingStudent(true);
    try {
      const res = await apiFetch(`/academics/batches/${selectedBatchDetails.id}/enroll`, {
        method: 'POST',
        body: JSON.stringify({ studentId: selectedStudentToEnroll }),
      });
      if (res.success) {
        success(res.message || 'Student enrolled in batch');
        setShowEnrollModal(false);
        setSelectedStudentToEnroll('');
        setStudentSearchQuery('');
        loadBatchDetails(selectedBatchDetails.id);
        fetchData();
      }
    } catch (err: any) {
      error(err.message || 'Failed to enroll student');
    } finally {
      setEnrollingStudent(false);
    }
  };

  // Unenroll Student from Batch
  const handleUnenrollStudent = async (studentId: string, studentName: string) => {
    if (!selectedBatchDetails) return;
    try {
      const res = await apiFetch(`/academics/batches/${selectedBatchDetails.id}/enroll/${studentId}`, {
        method: 'DELETE',
      });
      if (res.success) {
        success(`${studentName} removed from batch roster`);
        loadBatchDetails(selectedBatchDetails.id);
        fetchData();
      }
    } catch (err: any) {
      error(err.message || 'Failed to unenroll student');
    }
  };

  // Open Student Subject Allocations Modal
  const handleOpenAllocationModal = (student: any) => {
    setAllocatingStudent(student);
    const existingAllocated = student.allocatedSubjects?.map((s: any) => s.id) || [];
    setSelectedAllocationSubjectIds(existingAllocated);
  };

  // Save Student Subject Allocations
  const handleSaveStudentAllocations = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchDetails || !allocatingStudent) return;
    try {
      setAllocationLoading(true);
      const res = await apiFetch(`/academics/batches/${selectedBatchDetails.id}/students/${allocatingStudent.id}/subjects`, {
        method: 'POST',
        body: JSON.stringify({ subjectIds: selectedAllocationSubjectIds }),
      });
      if (res.success) {
        success(`Subject allocations updated for ${allocatingStudent.firstName} ${allocatingStudent.lastName}`);
        setAllocatingStudent(null);
        loadBatchDetails(selectedBatchDetails.id);
      }
    } catch (err: any) {
      error(err.message || 'Failed to save subject allocations');
    } finally {
      setAllocationLoading(false);
    }
  };

  // Assign Staff to Batch
  const handleAssignStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchDetails || !selectedStaffToAssign || assigningStaff) return;
    setAssigningStaff(true);
    try {
      const res = await apiFetch(`/academics/batches/${selectedBatchDetails.id}/staff`, {
        method: 'POST',
        body: JSON.stringify({ staffProfileId: selectedStaffToAssign }),
      });
      if (res.success) {
        success('Staff assigned to batch faculty');
        setShowAssignStaffModal(false);
        setSelectedStaffToAssign('');
        loadBatchDetails(selectedBatchDetails.id);
        fetchData();
      }
    } catch (err: any) {
      error(err.message || 'Failed to assign staff to batch');
    } finally {
      setAssigningStaff(false);
    }
  };

  // Remove Staff from Batch
  const handleRemoveStaff = async (staffProfileId: string, staffName: string) => {
    if (!selectedBatchDetails) return;
    try {
      const res = await apiFetch(`/academics/batches/${selectedBatchDetails.id}/staff/${staffProfileId}`, {
        method: 'DELETE',
      });
      if (res.success) {
        success(`${staffName} removed from batch faculty`);
        loadBatchDetails(selectedBatchDetails.id);
        fetchData();
      }
    } catch (err: any) {
      error(err.message || 'Failed to remove staff');
    }
  };

  // Filtered Batches List
  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      const matchesSearch =
        b.name.toLowerCase().includes(batchSearch.toLowerCase()) ||
        (b.code && b.code.toLowerCase().includes(batchSearch.toLowerCase())) ||
        b.academicYear.toLowerCase().includes(batchSearch.toLowerCase());
      const matchesStatus =
        statusFilter === 'ALL' ? true : statusFilter === 'ACTIVE' ? b.isActive : !b.isActive;
      const matchesYear = yearFilter === 'ALL' ? true : b.academicYear === yearFilter;
      return matchesSearch && matchesStatus && matchesYear;
    });
  }, [batches, batchSearch, statusFilter, yearFilter]);

  // Unique Academic Years for filtering
  const academicYears = useMemo(() => {
    const set = new Set(batches.map((b) => b.academicYear));
    return Array.from(set);
  }, [batches]);

  // Eligible students for enrollment
  const enrolledStudentIds = useMemo(() => {
    return new Set(selectedBatchDetails?.enrolledStudents?.map((s) => s.id) || []);
  }, [selectedBatchDetails]);

  const availableStudentsForEnroll = useMemo(() => {
    return instituteStudents.filter(
      (s) =>
        !enrolledStudentIds.has(s.id) &&
        (s.firstName.toLowerCase().includes(studentSearchQuery.toLowerCase()) ||
          s.lastName.toLowerCase().includes(studentSearchQuery.toLowerCase()) ||
          s.admissionNumber.toLowerCase().includes(studentSearchQuery.toLowerCase()))
    );
  }, [instituteStudents, enrolledStudentIds, studentSearchQuery]);

  const assignedStaffIds = useMemo(() => {
    return new Set(selectedBatchDetails?.staffAssignments?.map((fa: any) => fa.staffProfileId) || []);
  }, [selectedBatchDetails]);

  const availableStaffForAssign = useMemo(() => {
    return availableStaff.filter((st) => !assignedStaffIds.has(st.staffProfileId));
  }, [availableStaff, assignedStaffIds]);

  // -------------------------------------------------------------
  // RENDER: BATCH DETAILS VIEW
  // -------------------------------------------------------------
  return (
    <>
      {selectedBatchDetails ? (() => {
        const subjectsInBatch = selectedBatchDetails.batchSubjects || [];
        const enrolledStudents = selectedBatchDetails.enrolledStudents || [];
        const facultyAssigned = selectedBatchDetails.staffAssignments || [];

        return (
      <div className="space-y-6 animate-fadeIn">
        {/* Detail Top Hero Banner */}
        <div className={`bg-gradient-to-r ${theme.darkBgGradient} rounded-2xl p-5 sm:p-6 text-white shadow-lg border border-white/10`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <button
                onClick={() => setSelectedBatchDetails(null)}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-sky-200 hover:text-white transition cursor-pointer shrink-0"
                title="Back to Batches"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    {selectedBatchDetails.name}
                  </h1>
                  {selectedBatchDetails.code && (
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-200 border border-cyan-400/30">
                      {selectedBatchDetails.code}
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                      selectedBatchDetails.isActive
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
                        : 'bg-slate-500/20 text-slate-200 border-slate-400/30'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${selectedBatchDetails.isActive ? 'bg-emerald-400' : 'bg-slate-400'}`} />
                    {selectedBatchDetails.isActive ? 'Active Batch' : 'Inactive'}
                  </span>
                </div>
                <p className="text-xs text-slate-200/90 mt-1.5 flex flex-wrap items-center gap-2">
                  <span>Academic Year: <strong className="text-sky-200">{selectedBatchDetails.academicYear}</strong></span>
                  {selectedBatchDetails.schedule && (
                    <>
                      <span className="text-white/30">•</span>
                      <span className="flex items-center gap-1 text-slate-100">
                        <Clock className="w-3.5 h-3.5 text-cyan-300" /> {selectedBatchDetails.schedule}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                onClick={() => {
                  if (onNavigateTab) {
                    onNavigateTab(user?.role === 'STAFF' ? 'attendance' : 'attendance_reports');
                  } else {
                    info('Navigate to Attendance Report to view attendance for this batch');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-sky-200" />
                <span>View Attendance</span>
              </button>
              <button
                onClick={() => handleOpenEditBatch(selectedBatchDetails)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-amber-300" />
                <span>Edit Batch</span>
              </button>
              <button
                onClick={handleOpenAddSubject}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl ${theme.primaryBtn} border border-white/20 text-xs font-bold shadow-lg transition cursor-pointer`}
              >
                <Plus className="w-4 h-4" />
                <span>Add Subject</span>
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs inside Batch */}
        <div className="bg-white border border-blue-100 rounded-2xl p-1.5 shadow-sm flex flex-wrap items-center gap-1">
          <button
            onClick={() => setBatchDetailTab('overview')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              batchDetailTab === 'overview'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-blue-700 hover:bg-blue-50/70'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span>Overview</span>
          </button>
          <button
            onClick={() => setBatchDetailTab('subjects')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              batchDetailTab === 'subjects'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-blue-700 hover:bg-blue-50/70'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Subjects ({subjectsInBatch.length})</span>
          </button>
          <button
            onClick={() => setBatchDetailTab('students')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              batchDetailTab === 'students'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-blue-700 hover:bg-blue-50/70'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Enrolled Students ({enrolledStudents.length})</span>
          </button>
          <button
            onClick={() => setBatchDetailTab('allocations')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              batchDetailTab === 'allocations'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-blue-700 hover:bg-blue-50/70'
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span>Subject Allocations</span>
          </button>
          <button
            onClick={() => setBatchDetailTab('staff')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              batchDetailTab === 'staff'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-blue-700 hover:bg-blue-50/70'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Assigned Faculty ({facultyAssigned.length})</span>
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {batchDetailTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2 bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-gradient-to-r from-blue-50/90 via-slate-50 to-white border-b border-blue-100 flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Info className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                  Batch Information
                </h3>
              </div>
              <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div className="p-3.5 bg-slate-50/90 rounded-xl border border-slate-200/70">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Batch Name</span>
                  <span className="text-sm font-extrabold text-slate-900">{selectedBatchDetails.name}</span>
                </div>
                <div className="p-3.5 bg-slate-50/90 rounded-xl border border-slate-200/70">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Batch Code</span>
                  <span className="font-mono text-sm font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 inline-block">{selectedBatchDetails.code || 'None'}</span>
                </div>
                <div className="p-3.5 bg-slate-50/90 rounded-xl border border-slate-200/70">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Academic Year</span>
                  <span className="text-sm font-bold text-slate-900">{selectedBatchDetails.academicYear}</span>
                </div>
                <div className="p-3.5 bg-slate-50/90 rounded-xl border border-slate-200/70">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Schedule &amp; Timings</span>
                  <span className="text-sm font-bold text-slate-900">{selectedBatchDetails.schedule || 'Not scheduled'}</span>
                </div>
                <div className="p-3.5 bg-slate-50/90 rounded-xl border border-slate-200/70">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Start Date</span>
                  <span className="text-sm font-bold text-slate-900">
                    {selectedBatchDetails.startDate ? new Date(selectedBatchDetails.startDate).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
                <div className="p-3.5 bg-slate-50/90 rounded-xl border border-slate-200/70">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">End Date</span>
                  <span className="text-sm font-bold text-slate-900">
                    {selectedBatchDetails.endDate ? new Date(selectedBatchDetails.endDate).toLocaleDateString() : 'Ongoing'}
                  </span>
                </div>
              </div>
              {selectedBatchDetails.description && (
                <div className="p-4 bg-slate-50/90 rounded-xl border border-slate-200/70 text-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Description</span>
                  <p className="text-slate-800 leading-relaxed font-medium">{selectedBatchDetails.description}</p>
                </div>
              )}
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-white to-blue-50/75 rounded-2xl p-5 border border-blue-200/80 border-t-4 border-t-blue-500 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-blue-800">Curriculum Subjects</span>
                  <div className="text-3xl font-black text-blue-950 mt-1">{subjectsInBatch.length}</div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-blue-100 border border-blue-200 text-blue-700 flex items-center justify-center">
                  <BookOpen className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-gradient-to-br from-white to-emerald-50/75 rounded-2xl p-5 border border-emerald-200/80 border-t-4 border-t-emerald-500 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">Enrolled Students</span>
                  <div className="text-3xl font-black text-emerald-950 mt-1">{enrolledStudents.length}</div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-gradient-to-br from-white to-violet-50/75 rounded-2xl p-5 border border-violet-200/80 border-t-4 border-t-violet-500 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-violet-800">Assigned Faculty</span>
                  <div className="text-3xl font-black text-violet-950 mt-1">{facultyAssigned.length}</div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-violet-100 border border-violet-200 text-violet-700 flex items-center justify-center">
                  <Users className="w-6 h-6" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SUBJECTS IN THIS BATCH */}
        {batchDetailTab === 'subjects' && (
          <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-blue-50/90 via-slate-50 to-white border-b border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Curriculum Subjects</h3>
                  <p className="text-xs text-slate-600">
                    Subjects configured inside this batch with designated faculty and schedule.
                  </p>
                </div>
              </div>
              <button
                onClick={handleOpenAddSubject}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-xs font-bold text-white shadow-sm transition cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Subject</span>
              </button>
            </div>

            <div className="p-5">
            {subjectsInBatch.length === 0 ? (
              <div className="p-10 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl">
                <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 mx-auto mb-3 flex items-center justify-center">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-extrabold text-slate-900">No subjects assigned yet</h4>
                <p className="text-xs text-slate-600 max-w-sm mx-auto mt-1 mb-4">
                  Add subjects like Mathematics, Physics, or English directly into this batch.
                </p>
                <button
                  onClick={handleOpenAddSubject}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add First Subject
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subjectsInBatch.map((bs: any) => {
                  const allocatedCount = enrolledStudents.filter((st: any) =>
                    st.allocatedSubjects?.some((sub: any) => sub.id === (bs.subjectId || bs.subject?.id))
                  ).length;
                  const facultyName = bs.staffProfile?.user?.fullName;

                  return (
                  <div
                    key={bs.id || bs.subjectId}
                    className="p-4 bg-slate-50/70 hover:bg-white rounded-2xl border border-slate-200 hover:border-blue-300 shadow-xs hover:shadow-md transition space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-extrabold text-slate-900">{bs.subject.name}</h4>
                          {bs.subject.code && (
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                              {bs.subject.code}
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              bs.isActive !== false
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-300'
                            }`}
                          >
                            {bs.isActive !== false ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] font-medium text-slate-600">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-blue-600" />
                            {bs.schedule || 'Uses batch schedule'}
                          </span>
                          <span className="flex items-center gap-1">
                            <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                            {allocatedCount} {allocatedCount === 1 ? 'student' : 'students'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => {
                            setEditingBatchSubject(bs);
                            setSubjectModalError(null);
                            setSubjectForm({
                              name: bs.subject.name,
                              code: bs.subject.code || '',
                              description: bs.description || bs.subject.description || '',
                              staffProfileId: bs.staffProfileId || '',
                              schedule: bs.schedule || '',
                              isActive: bs.isActive !== false,
                            });
                            setShowAddSubjectModal(true);
                          }}
                          className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                          title="Edit Subject"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() =>
                            setConfirmRemoveSubject({
                              isOpen: true,
                              subjectId: bs.subjectId || bs.subject.id,
                              subjectName: bs.subject.name,
                            })
                          }
                          className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Remove Subject"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {bs.description && (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{bs.description}</p>
                    )}

                    <div className="flex items-center justify-between text-xs pt-2.5 border-t border-slate-200/80">
                      <span className="text-slate-600 font-semibold">Assigned Faculty</span>
                      {facultyName ? (
                        <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-200 flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                          {facultyName}
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200 flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-slate-500" />
                          Any Batch Faculty
                        </span>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
            </div>
          </div>
        )}

        {/* TAB 3: ENROLLED STUDENTS */}
        {batchDetailTab === 'students' && (
          <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-blue-50/90 via-slate-50 to-white border-b border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Enrolled Student Roster</h3>
                  <p className="text-xs text-slate-600">Students actively admitted and enrolled in this batch.</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedStudentToEnroll('');
                  setStudentSearchQuery('');
                  setShowEnrollModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-xs font-bold text-white shadow-sm transition cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Enroll Student</span>
              </button>
            </div>

            <div className="p-5">
            {enrolledStudents.length === 0 ? (
              <div className="p-10 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 mx-auto mb-3 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-extrabold text-slate-900">No students enrolled in this batch</h4>
                <p className="text-xs text-slate-600 max-w-sm mx-auto mt-1 mb-4">
                  Enroll students to build the class roster and allocate them to batch subjects.
                </p>
                <button
                  onClick={() => {
                    setSelectedStudentToEnroll('');
                    setStudentSearchQuery('');
                    setShowEnrollModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Enroll Student
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase text-[11px] tracking-wider">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Admission No</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Allocated Subjects</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {enrolledStudents.map((st: any) => (
                      <tr key={st.id} className="hover:bg-blue-50/40 transition">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <StudentAvatar
                              studentId={st.id}
                              photoUrl={st.photoUrl}
                              name={`${st.firstName} ${st.lastName}`}
                              size="sm"
                            />
                            <div>
                              <span className="font-bold text-slate-900 block">
                                {st.firstName} {st.lastName}
                              </span>
                              <span className="text-[11px] text-slate-600">
                                Enrolled: {st.enrolledAt ? new Date(st.enrolledAt).toLocaleDateString() : 'Active'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-blue-700">{st.admissionNumber}</td>
                        <td className="py-3 px-4 text-slate-700 font-medium">{st.phone || '—'}</td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {st.allocatedSubjects && st.allocatedSubjects.length > 0 ? (
                              st.allocatedSubjects.map((sub: any) => (
                                <span
                                  key={sub.id}
                                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200"
                                >
                                  {sub.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-slate-600 italic">None (attends all batch subjects)</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenAllocationModal(st)}
                              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition cursor-pointer"
                            >
                              Allocate Subjects
                            </button>
                            <button
                              onClick={() => handleUnenrollStudent(st.id, `${st.firstName} ${st.lastName}`)}
                              className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="Unenroll student"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            </div>
          </div>
        )}

        {/* TAB 4: STUDENT SUBJECT ALLOCATIONS MATRIX */}
        {batchDetailTab === 'allocations' && (
          <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-blue-50/90 via-slate-50 to-white border-b border-blue-100 flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <BookMarked className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Student Subject Allocations</h3>
                <p className="text-xs text-slate-600">
                  Configure which curriculum subjects each enrolled student attends in this batch.
                </p>
              </div>
            </div>

            <div className="p-5">
            {enrolledStudents.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl">
                <p className="text-xs font-semibold text-slate-600">No students enrolled in this batch yet.</p>
              </div>
            ) : subjectsInBatch.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl">
                <p className="text-xs font-semibold text-slate-600">Please add curriculum subjects to this batch first.</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase text-[11px] tracking-wider">
                      <th className="py-3 px-4">Student Name</th>
                      <th className="py-3 px-4">Admission No</th>
                      <th className="py-3 px-4">Allocated Subjects</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {enrolledStudents.map((st: any) => (
                      <tr key={st.id} className="hover:bg-blue-50/40 transition">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {st.firstName} {st.lastName}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-blue-700">{st.admissionNumber}</td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1.5">
                            {st.allocatedSubjects && st.allocatedSubjects.length > 0 ? (
                              st.allocatedSubjects.map((s: any) => (
                                <span
                                  key={s.id}
                                  className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200"
                                >
                                  ✓ {s.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200">
                                No specific subjects allocated
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleOpenAllocationModal(st)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-blue-700 transition cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>Manage</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            </div>
          </div>
        )}

        {/* TAB 5: FACULTY ASSIGNED */}
        {batchDetailTab === 'staff' && (
          <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-blue-50/90 via-slate-50 to-white border-b border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Assigned Faculty &amp; Staff</h3>
                  <p className="text-xs text-slate-600">
                    Teachers and staff members authorized to teach and view students in this batch.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedStaffToAssign('');
                  setShowAssignStaffModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-xs font-bold text-white shadow-sm transition cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Assign Faculty</span>
              </button>
            </div>

            <div className="p-5">
            {facultyAssigned.length === 0 ? (
              <div className="p-10 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl">
                <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 mx-auto mb-3 flex items-center justify-center">
                  <Users className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-extrabold text-slate-900">No faculty assigned yet</h4>
                <p className="text-xs text-slate-600 max-w-sm mx-auto mt-1 mb-4">
                  Assign teachers to authorize them to manage attendance and subjects for this batch.
                </p>
                <button
                  onClick={() => {
                    setSelectedStaffToAssign('');
                    setShowAssignStaffModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Assign Faculty
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {facultyAssigned.map((fa: any) => {
                  const taughtSubjects = subjectsInBatch.filter(
                    (bs: any) => bs.staffProfileId === fa.staffProfileId
                  );
                  return (
                  <div
                    key={fa.id || fa.staffProfileId}
                    className="p-4 bg-slate-50/70 hover:bg-white rounded-2xl border border-slate-200 hover:border-blue-300 shadow-xs hover:shadow-md transition space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-extrabold text-sm flex items-center justify-center shadow-xs shrink-0">
                          {fa.staffProfile?.user?.fullName?.[0] || 'T'}
                        </div>
                        <div className="min-w-0">
                          <span className="text-sm font-extrabold text-slate-900 block truncate">
                            {fa.staffProfile?.user?.fullName}
                          </span>
                          <span className="text-xs font-medium text-slate-600 block truncate">
                            {fa.staffProfile?.user?.email || fa.staffProfile?.user?.phone || 'Authorized Staff'}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveStaff(fa.staffProfileId, fa.staffProfile?.user?.fullName)}
                        className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition cursor-pointer shrink-0"
                        title="Remove Staff"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200/80 flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-slate-600">Subjects Taught:</span>
                      {taughtSubjects.length > 0 ? (
                        <div className="flex flex-wrap justify-end gap-1">
                          {taughtSubjects.map((ts: any) => (
                            <span
                              key={ts.id || ts.subjectId}
                              className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-bold"
                            >
                              {ts.subject?.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-600 font-medium">General Batch Faculty</span>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
            </div>
          </div>
        )}

        {/* ------------------ MODALS FOR BATCH DETAIL VIEW ------------------ */}

        {/* Add/Edit Subject inside Batch Modal */}
        {showAddSubjectModal && createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-gradient-to-b from-slate-100 via-[#EEF2F8] to-blue-50/40 border border-indigo-200/80 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden text-slate-900">
              {/* Dark Gradient Header */}
              <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} border-b border-white/10 text-white flex items-center justify-between shrink-0`}>
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-sky-300 shadow-lg shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-sky-200 text-[10px] font-bold uppercase tracking-wider mb-1">
                      Curriculum Subject
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                      {editingBatchSubject ? 'Edit Subject in Batch' : `Add Subject to ${selectedBatchDetails.name}`}
                    </h2>
                    <p className="text-xs text-slate-200/85">
                      Define subject details, assigned faculty, and weekly class schedule
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddSubjectModal(false)}
                  className="text-slate-200 hover:text-white p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                {subjectModalError && (
                  <div className="p-3.5 bg-rose-50 border border-rose-300 text-rose-800 text-xs rounded-xl flex items-center gap-2 font-semibold shadow-sm">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{subjectModalError}</span>
                  </div>
                )}

                <form id="academics-subject-form" onSubmit={handleSaveBatchSubject} className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1.5">
                        Subject Name *
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        placeholder="e.g. Mathematics, Physics, Chemistry"
                        value={subjectForm.name}
                        onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1.5">
                        Subject Code <span className="font-normal text-slate-500">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. MATH101, PHY-01"
                        value={subjectForm.code}
                        onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Assigned Faculty <span className="font-normal text-slate-500">(Optional)</span>
                    </label>
                    <select
                      value={subjectForm.staffProfileId}
                      onChange={(e) => setSubjectForm({ ...subjectForm, staffProfileId: e.target.value })}
                      className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                    >
                      <option value="">-- Any Batch Faculty (Unassigned) --</option>
                      {availableStaff.map((st) => (
                        <option key={st.staffProfileId} value={st.staffProfileId}>
                          {st.fullName} ({st.designation || 'Staff'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <SchedulePicker
                    value={subjectForm.schedule}
                    onChange={(val) => setSubjectForm({ ...subjectForm, schedule: val })}
                    label="Schedule & Timings"
                    helperText="Select weekly days and class timings for this subject."
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-800 mb-1.5">
                        Description <span className="font-normal text-slate-500">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Brief syllabus overview or notes"
                        value={subjectForm.description}
                        onChange={(e) => setSubjectForm({ ...subjectForm, description: e.target.value })}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                      />
                    </div>
                    <div className="pt-5">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={subjectForm.isActive}
                          onChange={(e) => setSubjectForm({ ...subjectForm, isActive: e.target.checked })}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-xs font-bold text-slate-800">Active in Batch</span>
                      </label>
                    </div>
                  </div>
                </form>
              </div>

              {/* Sticky Footer */}
              <div className="px-6 py-4 bg-white/95 backdrop-blur-sm border-t border-slate-200/80 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddSubjectModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="academics-subject-form"
                  disabled={savingSubject}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-700/25 transition-all cursor-pointer disabled:opacity-60"
                >
                  <span>{savingSubject ? 'Saving...' : editingBatchSubject ? 'Save Subject Changes' : 'Add Subject to Batch'}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Enroll Student Modal */}
        {showEnrollModal && createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-gradient-to-b from-slate-100 via-[#EEF2F8] to-blue-50/40 border border-indigo-200/80 rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden text-slate-900">
              <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} border-b border-white/10 text-white flex items-center justify-between shrink-0`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-emerald-300 shrink-0">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white">Enroll Student</h3>
                    <p className="text-xs text-slate-200/85 truncate max-w-[240px]">Batch: {selectedBatchDetails.name}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEnrollModal(false)}
                  className="text-slate-200 hover:text-white p-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form id="academics-enroll-form" onSubmit={handleEnrollStudent} className="p-6 space-y-4 text-xs bg-white m-4 rounded-2xl border border-blue-100 shadow-sm">
                <div>
                  <label className="block font-bold text-slate-800 mb-1.5">Search Student</label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-blue-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search by student name or admission number..."
                      value={studentSearchQuery}
                      onChange={(e) => setStudentSearchQuery(e.target.value)}
                      className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1.5">Select Student *</label>
                  <select
                    required
                    value={selectedStudentToEnroll}
                    onChange={(e) => setSelectedStudentToEnroll(e.target.value)}
                    className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                  >
                    <option value="">-- Choose Student --</option>
                    {availableStudentsForEnroll.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.firstName} {st.lastName} ({st.admissionNumber})
                      </option>
                    ))}
                  </select>
                  {availableStudentsForEnroll.length === 0 && (
                    <p className="text-[11px] text-slate-600 mt-1.5">
                      No matching unenrolled active students found.
                    </p>
                  )}
                </div>
              </form>

              <div className="px-6 py-4 bg-white/95 border-t border-slate-200/80 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowEnrollModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="academics-enroll-form"
                  disabled={!selectedStudentToEnroll || enrollingStudent}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  {enrollingStudent ? 'Enrolling...' : 'Enroll Student'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Assign Staff Modal */}
        {showAssignStaffModal && createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-gradient-to-b from-slate-100 via-[#EEF2F8] to-blue-50/40 border border-indigo-200/80 rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden text-slate-900">
              <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} border-b border-white/10 text-white flex items-center justify-between shrink-0`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-violet-300 shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white">Assign Faculty</h3>
                    <p className="text-xs text-slate-200/85 truncate max-w-[240px]">Batch: {selectedBatchDetails.name}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAssignStaffModal(false)}
                  className="text-slate-200 hover:text-white p-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form id="academics-assign-staff-form" onSubmit={handleAssignStaff} className="p-6 space-y-4 text-xs bg-white m-4 rounded-2xl border border-blue-100 shadow-sm">
                <div>
                  <label className="block font-bold text-slate-800 mb-1.5">Select Staff Member *</label>
                  <select
                    required
                    value={selectedStaffToAssign}
                    onChange={(e) => setSelectedStaffToAssign(e.target.value)}
                    className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                  >
                    <option value="">-- Choose Faculty / Teacher --</option>
                    {availableStaffForAssign.map((st) => (
                      <option key={st.staffProfileId} value={st.staffProfileId}>
                        {st.fullName} ({st.designation || 'Staff'})
                      </option>
                    ))}
                  </select>
                  {availableStaffForAssign.length === 0 && (
                    <p className="text-[11px] text-slate-600 mt-1.5">
                      All available staff members are already assigned to this batch.
                    </p>
                  )}
                </div>
              </form>

              <div className="px-6 py-4 bg-white/95 border-t border-slate-200/80 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAssignStaffModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="academics-assign-staff-form"
                  disabled={!selectedStaffToAssign || assigningStaff}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  {assigningStaff ? 'Assigning...' : 'Assign Staff'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Allocate Student Subjects Modal */}
        {allocatingStudent && createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-gradient-to-b from-slate-100 via-[#EEF2F8] to-blue-50/40 border border-indigo-200/80 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden text-slate-900">
              <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} border-b border-white/10 text-white flex items-center justify-between shrink-0`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-sky-300 shrink-0">
                    <BookMarked className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white">Allocate Subjects</h3>
                    <p className="text-xs text-slate-200/85">
                      {allocatingStudent.firstName} {allocatingStudent.lastName} ({allocatingStudent.admissionNumber})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAllocatingStudent(null)}
                  className="text-slate-200 hover:text-white p-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                <form id="academics-allocate-subjects-form" onSubmit={handleSaveStudentAllocations} className="bg-white border border-blue-100 rounded-2xl p-4 shadow-sm space-y-3 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
                    <span className="font-bold text-slate-800">
                      Select Subjects ({selectedAllocationSubjectIds.length}/{subjectsInBatch.length})
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedAllocationSubjectIds(subjectsInBatch.map((bs: any) => bs.subjectId || bs.subject?.id))}
                        className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                      >
                        Select All
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => setSelectedAllocationSubjectIds([])}
                        className="text-[11px] font-bold text-slate-600 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {subjectsInBatch.length === 0 ? (
                    <p className="text-xs text-slate-600 py-4 text-center">No subjects configured in this batch yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {subjectsInBatch.map((bs: any) => {
                        const subId = bs.subjectId || bs.subject?.id;
                        const isChecked = selectedAllocationSubjectIds.includes(subId);
                        return (
                          <label
                            key={subId}
                            className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${
                              isChecked
                                ? 'bg-blue-50/70 border-blue-400 shadow-xs'
                                : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedAllocationSubjectIds((prev) => [...prev, subId]);
                                } else {
                                  setSelectedAllocationSubjectIds((prev) => prev.filter((id) => id !== subId));
                                }
                              }}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900">{bs.subject?.name}</span>
                                {bs.subject?.code && (
                                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white text-blue-700 border border-blue-200">
                                    {bs.subject.code}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-600 block mt-0.5">
                                {bs.staffProfile?.user?.fullName ? `Faculty: ${bs.staffProfile.user.fullName}` : 'Any Batch Faculty'}
                                {bs.schedule ? ` • ${bs.schedule}` : ''}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </form>
              </div>

              <div className="px-6 py-4 bg-white/95 border-t border-slate-200/80 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setAllocatingStudent(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="academics-allocate-subjects-form"
                  disabled={allocationLoading}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  {allocationLoading ? 'Saving...' : 'Save Allocations'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Confirmation Modal for Removing Subject */}
        <ConfirmationModal
          isOpen={confirmRemoveSubject.isOpen}
          title="Remove Subject from Batch"
          message={`Are you sure you want to remove '${confirmRemoveSubject.subjectName}' from this batch? Student allocations to this subject will be removed.`}
          confirmLabel="Remove Subject"
          variant="danger"
          onConfirm={handleRemoveSubject}
          onCancel={() => setConfirmRemoveSubject({ isOpen: false, subjectId: '', subjectName: '' })}
        />
      </div>
        );
      })() : (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={`bg-gradient-to-r ${theme.darkBgGradient} rounded-2xl p-5 sm:p-6 text-white shadow-lg border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-sky-300 shadow-lg shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">Academic Batches &amp; Curriculum</h1>
            <p className="text-xs text-slate-200/85 mt-0.5">
              Batch-centric academic management: configure classes, add subjects directly inside batches, assign faculty, and allocate students.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-sky-200">
            {batches.length} {batches.length === 1 ? 'Batch' : 'Batches'}
          </span>
          {/* Create Batch Action */}
          <button
            onClick={handleOpenCreateBatch}
            className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.primaryBtn} border border-white/20 px-4 py-2.5 rounded-xl shadow-lg transition cursor-pointer`}
          >
            <Plus className="w-4 h-4" />
            <span>Create New Batch</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-blue-100 shadow-sm flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-blue-500 absolute left-3.5 top-2.5" />
          <input
            type="text"
            placeholder="Search batches by name, code (e.g. B-10A), or year..."
            value={batchSearch}
            onChange={(e) => setBatchSearch(e.target.value)}
            className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500 transition"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </select>

          {/* Academic Year Filter */}
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500 transition"
          >
            <option value="ALL">All Academic Years</option>
            {academicYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Batches Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500 font-medium">
          <div className="w-5 h-5 rounded-full bg-blue-600 animate-ping mx-auto mb-3" />
          Loading batches and curriculum...
        </div>
      ) : filteredBatches.length === 0 ? (
        <div className="p-12 text-center bg-white border border-blue-100 rounded-2xl shadow-sm space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200 text-blue-600 mx-auto mb-2 flex items-center justify-center shadow-xs">
            <Layers className="w-7 h-7" />
          </div>
          <h3 className="text-base font-extrabold text-slate-900">No Academic Batches Found</h3>
          <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
            Get started by creating your first batch, adding subjects directly inside it, and assigning students.
          </p>
          <button
            onClick={handleOpenCreateBatch}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold transition shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create First Batch
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBatches.map((b) => {
            const subjectCount = b._count?.batchSubjects ?? (b.batchSubjects?.length || 0);
            const studentCount = b._count?.enrollments ?? (b.enrollments?.length || 0);
            const facultyCount = b._count?.staffAssignments ?? (b.staffAssignments?.length || 0);

            return (
              <div
                key={b.id}
                className="bg-white rounded-2xl border border-blue-100 hover:border-blue-300 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between overflow-hidden group"
              >
                <div className={`h-1.5 w-full ${b.isActive ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500' : 'bg-slate-300'}`} />
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-extrabold text-slate-900 tracking-tight group-hover:text-blue-700 transition truncate">
                          {b.name}
                        </h3>
                        {b.code && (
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                            {b.code}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-600 font-medium block mt-1">
                        Academic Year: <strong className="text-slate-900">{b.academicYear}</strong>
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${
                        b.isActive
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-300'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${b.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                      {b.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  {/* Schedule if present */}
                  {b.schedule && (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/80">
                      <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span className="truncate">{b.schedule}</span>
                    </div>
                  )}

                  {/* Subjects Pills */}
                  {b.batchSubjects && b.batchSubjects.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        Subjects in Batch
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {b.batchSubjects.slice(0, 4).map((bs: any) => (
                          <span
                            key={bs.id || bs.subjectId}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50/80 text-blue-700 border border-blue-200/80"
                          >
                            {bs.subject?.name}
                          </span>
                        ))}
                        {b.batchSubjects.length > 4 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 text-slate-600">
                            +{b.batchSubjects.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Metrics Row */}
                  <div className="grid grid-cols-3 gap-2 text-center text-xs pt-2 border-t border-slate-100">
                    <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-100">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block">Subjects</span>
                      <span className="text-sm font-black text-blue-950">{subjectCount}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">Students</span>
                      <span className="text-sm font-black text-emerald-950">{studentCount}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-violet-50/70 border border-violet-100">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700 block">Faculty</span>
                      <span className="text-sm font-black text-violet-950">{facultyCount}</span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditBatch(b)}
                      className="p-2 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition cursor-pointer"
                      title="Edit Batch"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setConfirmDeactivate({ isOpen: true, batch: b })}
                      className="p-2 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-xl transition cursor-pointer"
                      title={b.isActive ? 'Deactivate Batch' : 'Activate Batch'}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setConfirmDeleteBatch({ isOpen: true, batch: b })}
                      className="p-2 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                      title="Delete Batch from Database"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    onClick={() => loadBatchDetails(b.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
                  >
                    <span>Open Batch</span>
                    <ChevronRight className="w-3.5 h-3.5" />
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

      {/* ------------------ SHARED BATCH MODALS ------------------ */}

      {/* Create or Edit Batch Modal */}
      {showBatchModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-gradient-to-b from-slate-100 via-[#EEF2F8] to-blue-50/40 border border-indigo-200/80 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden text-slate-900">
            {/* Dark Gradient Modal Header */}
            <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} border-b border-white/10 text-white flex items-center justify-between shrink-0`}>
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-sky-300 shadow-lg shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-sky-200 text-[10px] font-bold uppercase tracking-wider mb-1">
                    {editingBatch ? 'Batch Settings' : `Step ${batchStep} of 3`}
                  </div>
                  <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                    {editingBatch ? 'Edit Academic Batch' : 'Create New Academic Batch'}
                  </h2>
                  <p className="text-xs text-slate-200/85">
                    {editingBatch
                      ? 'Update batch details and schedule configuration'
                      : 'Step-by-step batch configuration, weekly schedule, and faculty setup'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowBatchModal(false);
                  setEditingBatch(null);
                }}
                className="text-slate-200 hover:text-white p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Stepper Progress Bar (Only shown when creating new batch) */}
            {!editingBatch && (
              <div className="px-6 py-3.5 bg-white/90 border-b border-slate-200/80 shrink-0">
                <div className="flex items-center justify-between">
                  {[
                    { num: 1, label: 'Batch Info' },
                    { num: 2, label: 'Schedule' },
                    { num: 3, label: 'Faculty' },
                  ].map((s, idx) => (
                    <React.Fragment key={s.num}>
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold transition-all ${
                            batchStep === s.num
                              ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white ring-4 ring-blue-500/20 shadow-md'
                              : batchStep > s.num
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-500 border border-slate-300'
                          }`}
                        >
                          {batchStep > s.num ? <Check className="w-4 h-4" /> : s.num}
                        </div>
                        <span
                          className={`text-[11px] font-bold mt-1 hidden sm:block ${
                            batchStep === s.num ? 'text-blue-700' : batchStep > s.num ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>
                      {idx < 2 && (
                        <div
                          className={`flex-1 h-0.5 mx-2 rounded-full transition-colors ${
                            batchStep > s.num ? 'bg-emerald-500' : 'bg-slate-200'
                          }`}
                        />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {batchModalError && (
              <div className="p-3.5 bg-rose-50 border border-rose-300 text-rose-800 text-xs rounded-xl flex items-center gap-2 font-semibold shadow-sm">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{batchModalError}</span>
              </div>
            )}

            <form id="academics-batch-form" onSubmit={handleSaveBatch} className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4 text-xs">
              {/* STEP 1: BATCH DETAILS (or when editing) */}
              {(batchStep === 1 || editingBatch) && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-900 mb-1">
                        Batch Name *
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        placeholder="e.g. Class 10 - Science Batch A"
                        value={batchForm.name}
                        onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-900 mb-1">
                        Batch Code <span className="font-normal text-slate-500">(Unique)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. B-10A"
                        value={batchForm.code}
                        onChange={(e) => setBatchForm({ ...batchForm, code: e.target.value })}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-900 mb-1">
                        Academic Year *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 2026-2027"
                        value={batchForm.academicYear}
                        onChange={(e) => setBatchForm({ ...batchForm, academicYear: e.target.value })}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-900 mb-1">
                        Batch Status
                      </label>
                      <div className="pt-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={batchForm.isActive}
                            onChange={(e) => setBatchForm({ ...batchForm, isActive: e.target.checked })}
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-xs font-semibold text-slate-900">Batch is Active & Enrolling</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-900 mb-1">
                        Start Date
                      </label>
                      <input
                        type="date"
                        value={batchForm.startDate}
                        onChange={(e) => setBatchForm({ ...batchForm, startDate: e.target.value })}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-900 mb-1">
                        End Date <span className="font-normal text-slate-500">(Optional)</span>
                      </label>
                      <input
                        type="date"
                        value={batchForm.endDate}
                        onChange={(e) => setBatchForm({ ...batchForm, endDate: e.target.value })}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-900 mb-1">
                      Description / Notes <span className="font-normal text-slate-500">(Optional)</span>
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Notes regarding curriculum, target examinations, or batch eligibility"
                      value={batchForm.description}
                      onChange={(e) => setBatchForm({ ...batchForm, description: e.target.value })}
                      className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                    />
                  </div>

                  {editingBatch && (
                    <div className="space-y-4 pt-2">
                      <SchedulePicker
                        value={batchForm.schedule}
                        onChange={(val) => setBatchForm({ ...batchForm, schedule: val })}
                        label="Schedule & Timings"
                        helperText="Default class timings for this batch."
                      />

                      {/* Allocate Faculty / Staff in Edit Batch */}
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                            <Users className="w-4 h-4 text-violet-600" />
                            Allocate Faculty / Staff
                          </span>
                          <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                            {batchForm.staffProfileIds.length} selected
                          </span>
                        </div>
                        {availableStaff.length === 0 ? (
                          <p className="text-xs text-slate-600 py-3 text-center">No staff members available.</p>
                        ) : (
                          <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                            {availableStaff.map((st) => {
                              const isChecked = batchForm.staffProfileIds.includes(st.staffProfileId);
                              return (
                                <label
                                  key={st.staffProfileId}
                                  className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition text-xs ${
                                    isChecked
                                      ? 'border-blue-500 bg-blue-50/70'
                                      : 'border-slate-200 hover:border-slate-300 bg-white'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(e) => {
                                      setBatchForm((prev) => ({
                                        ...prev,
                                        staffProfileIds: e.target.checked
                                          ? [...prev.staffProfileIds, st.staffProfileId]
                                          : prev.staffProfileIds.filter((id) => id !== st.staffProfileId),
                                      }));
                                    }}
                                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                  />
                                  <div className="flex-1 flex items-center justify-between min-w-0">
                                    <span className="font-bold text-slate-900 truncate">{st.fullName}</span>
                                    <span className="text-[11px] font-medium text-slate-600 ml-2 shrink-0">
                                      {st.designation || 'Staff'}
                                    </span>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Allocate / Enroll Students in Edit Batch */}
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                            <GraduationCap className="w-4 h-4 text-emerald-600" />
                            Allocate / Enroll Students
                          </span>
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            {batchForm.studentIds.length} enrolled
                          </span>
                        </div>
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-blue-500 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            placeholder="Filter students by name or admission number..."
                            value={batchStudentSearch}
                            onChange={(e) => setBatchStudentSearch(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                        {instituteStudents.length === 0 ? (
                          <p className="text-xs text-slate-600 py-3 text-center">No active students found.</p>
                        ) : (
                          <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                            {instituteStudents
                              .filter(
                                (st) =>
                                  `${st.firstName} ${st.lastName}`.toLowerCase().includes(batchStudentSearch.toLowerCase()) ||
                                  st.admissionNumber.toLowerCase().includes(batchStudentSearch.toLowerCase())
                              )
                              .map((st) => {
                                const isChecked = batchForm.studentIds.includes(st.id);
                                return (
                                  <label
                                    key={st.id}
                                    className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition text-xs ${
                                      isChecked
                                        ? 'border-emerald-500 bg-emerald-50/70'
                                        : 'border-slate-200 hover:border-slate-300 bg-white'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={(e) => {
                                        setBatchForm((prev) => ({
                                          ...prev,
                                          studentIds: e.target.checked
                                            ? [...prev.studentIds, st.id]
                                            : prev.studentIds.filter((id) => id !== st.id),
                                        }));
                                      }}
                                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                    />
                                    <div className="flex-1 flex items-center justify-between min-w-0">
                                      <span className="font-bold text-slate-900 truncate">
                                        {st.firstName} {st.lastName}
                                      </span>
                                      <span className="font-mono text-[11px] font-bold text-blue-700 ml-2 shrink-0">
                                        {st.admissionNumber}
                                      </span>
                                    </div>
                                  </label>
                                );
                              })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: SCHEDULE & TIMINGS (When creating) */}
              {!editingBatch && batchStep === 2 && (
                <div className="space-y-4">
                  <SchedulePicker
                    value={batchForm.schedule}
                    onChange={(val) => setBatchForm({ ...batchForm, schedule: val })}
                    label="Default Batch Schedule & Timings"
                    helperText="Select the standard days and time slots for classes in this batch."
                  />
                  <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-2xl text-xs text-slate-700 font-medium flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>
                      Individual subjects added to this batch can follow this default schedule or define their own custom class hours anytime.
                    </span>
                  </div>
                </div>
              )}

              {/* STEP 3: FACULTY ALLOCATION & SUMMARY (When creating) */}
              {!editingBatch && batchStep === 3 && (
                <div className="space-y-4">
                  {/* Batch Summary */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                    <span className="text-xs font-extrabold text-blue-700 uppercase tracking-wider block">
                      Batch Summary
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-600">Batch:</span>{' '}
                        <span className="font-bold text-slate-900">{batchForm.name}</span>
                      </div>
                      <div>
                        <span className="text-slate-600">Code:</span>{' '}
                        <span className="font-mono font-bold text-slate-900">{batchForm.code || 'Auto'}</span>
                      </div>
                      <div>
                        <span className="text-slate-600">Academic Year:</span>{' '}
                        <span className="font-bold text-slate-900">{batchForm.academicYear}</span>
                      </div>
                      <div>
                        <span className="text-slate-600">Schedule:</span>{' '}
                        <span className="font-bold text-slate-900">{batchForm.schedule || 'Flexible'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Faculty Selection */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        Assign Faculty Members (Optional)
                      </span>
                      <span className="text-xs font-semibold text-blue-700">
                        {batchForm.staffProfileIds.length} teacher(s) selected
                      </span>
                    </div>

                    {availableStaff.length === 0 ? (
                      <div className="text-center py-6 text-xs font-medium text-slate-600 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                        No staff members added yet. You can assign faculty anytime inside the batch details.
                      </div>
                    ) : (
                      <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                        {availableStaff.map((st) => {
                          const isChecked = batchForm.staffProfileIds.includes(st.staffProfileId);
                          return (
                            <label
                              key={st.staffProfileId}
                              className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition text-xs ${
                                isChecked
                                  ? 'border-blue-600 bg-blue-50/70 shadow-xs'
                                  : 'border-slate-200 hover:border-slate-300 bg-white'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setBatchForm({
                                      ...batchForm,
                                      staffProfileIds: [...batchForm.staffProfileIds, st.staffProfileId],
                                    });
                                  } else {
                                    setBatchForm({
                                      ...batchForm,
                                      staffProfileIds: batchForm.staffProfileIds.filter(
                                        (id) => id !== st.staffProfileId
                                      ),
                                    });
                                  }
                                }}
                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                              />
                              <div className="flex-1 flex items-center justify-between">
                                <div>
                                  <span className="font-bold text-slate-900 block">{st.fullName}</span>
                                  <span className="text-[11px] font-medium text-slate-600">{st.designation || 'Staff'}</span>
                                </div>
                                <span className="text-[11px] text-slate-600 font-mono">{st.email || ''}</span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Student Enrollment (Optional) */}
                  <div className="space-y-2 pt-2 border-t border-slate-200/80">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        Enroll Students (Optional)
                      </span>
                      <span className="text-xs font-semibold text-emerald-700">
                        {batchForm.studentIds.length} student(s) selected
                      </span>
                    </div>
                    {instituteStudents.length === 0 ? (
                      <div className="text-center py-4 text-xs font-medium text-slate-600 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                        No active students found. You can enroll students anytime inside the batch details.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-blue-500 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            placeholder="Search students by name or admission number..."
                            value={batchStudentSearch}
                            onChange={(e) => setBatchStudentSearch(e.target.value)}
                            className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                          {instituteStudents
                            .filter(
                              (st) =>
                                `${st.firstName} ${st.lastName}`.toLowerCase().includes(batchStudentSearch.toLowerCase()) ||
                                st.admissionNumber.toLowerCase().includes(batchStudentSearch.toLowerCase())
                            )
                            .map((st) => {
                              const isChecked = batchForm.studentIds.includes(st.id);
                              return (
                                <label
                                  key={st.id}
                                  className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition text-xs ${
                                    isChecked
                                      ? 'border-emerald-500 bg-emerald-50/70'
                                      : 'border-slate-200 hover:border-slate-300 bg-white'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(e) => {
                                      setBatchForm((prev) => ({
                                        ...prev,
                                        studentIds: e.target.checked
                                          ? [...prev.studentIds, st.id]
                                          : prev.studentIds.filter((id) => id !== st.id),
                                      }));
                                    }}
                                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                  />
                                  <div className="flex-1 flex items-center justify-between min-w-0">
                                    <span className="font-bold text-slate-900 truncate">
                                      {st.firstName} {st.lastName}
                                    </span>
                                    <span className="font-mono text-[11px] font-bold text-blue-700 ml-2 shrink-0">
                                      {st.admissionNumber}
                                    </span>
                                  </div>
                                </label>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

            </form>
            </div>

              {/* Sticky Footer Navigation Buttons */}
              <div className="px-6 py-4 bg-white/95 backdrop-blur-sm border-t border-slate-200/80 flex items-center justify-between shrink-0">
                {editingBatch ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setShowBatchModal(false);
                        setEditingBatch(null);
                      }}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      form="academics-batch-form"
                      disabled={savingBatch}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-700/25 transition-all cursor-pointer disabled:opacity-60"
                    >
                      {savingBatch ? 'Saving...' : 'Save Changes'}
                    </button>
                  </>
                ) : (
                  <>
                    {batchStep > 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setBatchModalError(null);
                          setBatchStep((prev) => (prev - 1) as any);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" /> Back
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setShowBatchModal(false);
                          setEditingBatch(null);
                        }}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}

                    {batchStep < 3 ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (batchStep === 1) {
                            if (!batchForm.name.trim() || batchForm.name.trim().length < 2) {
                              setBatchModalError('Batch name is required (at least 2 characters).');
                              return;
                            }
                            if (!batchForm.academicYear.trim()) {
                              setBatchModalError('Academic year is required.');
                              return;
                            }
                            if (batchForm.endDate && batchForm.startDate && batchForm.endDate < batchForm.startDate) {
                              setBatchModalError('End Date cannot be earlier than Start Date.');
                              return;
                            }
                            setBatchModalError(null);
                            setBatchStep(2);
                          } else if (batchStep === 2) {
                            setBatchModalError(null);
                            setBatchStep(3);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-700/25 transition-all cursor-pointer"
                      >
                        <span>Continue</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        form="academics-batch-form"
                        disabled={savingBatch}
                        className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-700/25 transition-all cursor-pointer disabled:opacity-60"
                      >
                        <span>{savingBatch ? 'Creating...' : 'Create Batch & Open'}</span>
                      </button>
                    )}
                  </>
                )}
              </div>
          </div>
        </div>,
        document.body
      )}

      {/* Confirmation Modal for Batch Status Toggle */}
      <ConfirmationModal
        isOpen={confirmDeactivate.isOpen}
        title={confirmDeactivate.batch?.isActive ? 'Deactivate Batch' : 'Activate Batch'}
        message={`Are you sure you want to ${
          confirmDeactivate.batch?.isActive ? 'deactivate' : 'activate'
        } batch '${confirmDeactivate.batch?.name}'?`}
        confirmLabel={confirmDeactivate.batch?.isActive ? 'Deactivate' : 'Activate'}
        variant={confirmDeactivate.batch?.isActive ? 'danger' : 'primary'}
        onConfirm={() => confirmDeactivate.batch && handleToggleBatchStatus(confirmDeactivate.batch)}
        onCancel={() => setConfirmDeactivate({ isOpen: false, batch: null })}
      />

      {/* Confirmation Modal for Permanent Batch Deletion from Database */}
      <ConfirmationModal
        isOpen={confirmDeleteBatch.isOpen}
        title="Delete Batch Permanently"
        message={`Are you sure you want to permanently delete batch '${confirmDeleteBatch.batch?.name}' from the database? This will remove the batch and its curriculum associations. This action cannot be undone.`}
        confirmLabel={deleteBatchLoading ? 'Deleting...' : 'Delete Permanently'}
        variant="danger"
        loading={deleteBatchLoading}
        onConfirm={handleDeleteBatch}
        onCancel={() => setConfirmDeleteBatch({ isOpen: false, batch: null })}
      />
    </>
  );
};
export default AcademicsManagement;
