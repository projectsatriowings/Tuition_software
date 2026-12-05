import { markNotificationEntityAsRead } from '../services/notificationService';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { apiFetch, getExamAttachmentUrl } from '../services/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/ToastContext';
import { getRoleTheme } from '../utils/roleTheme';
import {
  Award,
  Calendar,
  CheckCircle,
  AlertCircle,
  FileText,
  Plus,
  Edit2,
  Users,
  Eye,
  TrendingUp,
  Percent,
  X,
  Search,
  Clock,
  Send,
  Upload,
  Download,
  Trash2,
  Filter,
  CheckCircle2,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { MaterialViewerModal } from '../components/MaterialViewerModal';

export const ExaminationsManagement: React.FC = () => {
  const { user } = useAuth();
  const theme = getRoleTheme(user?.role);
  const toast = useToast();
  const isStaffOrAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ACADEMIC_ADMIN' || user?.role === 'STAFF';
  const isStudent = user?.role === 'STUDENT';
  const isParent = user?.role === 'PARENT';

  const [exams, setExams] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedBatch, setSelectedBatch] = useState<string>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Exam creation / edit modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingExam, setEditingExam] = useState<any | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [examType, setExamType] = useState('Unit Test');
  const [totalMarks, setTotalMarks] = useState<number>(50);
  const [passingMarks, setPassingMarks] = useState<number>(20);
  const [examDate, setExamDate] = useState('');
  const [startTime, setStartTime] = useState('10:00 AM');
  const [endTime, setEndTime] = useState('12:00 PM');
  const [instructions, setInstructions] = useState('');
  const [batchId, setBatchId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [examFile, setExamFile] = useState<File | null>(null);
  const [isSchedulePublished, setIsSchedulePublished] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Marks Entry Modal
  const [selectedExamForMarks, setSelectedExamForMarks] = useState<any>(null);
  const [marksRoster, setMarksRoster] = useState<any[]>([]);
  const [marksSummary, setMarksSummary] = useState<any>(null);
  const [loadingMarksRoster, setLoadingMarksRoster] = useState(false);
  const [marksState, setMarksState] = useState<Record<string, { marksObtained: number | string; isAbsent: boolean; remarks: string }>>({});
  const [marksFilter, setMarksFilter] = useState<'ALL' | 'PENDING' | 'ENTERED' | 'ABSENT'>('ALL');
  const [marksSearch, setMarksSearch] = useState('');
  const [savingMarks, setSavingMarks] = useState(false);
  const [publishingResults, setPublishingResults] = useState(false);

  // Analytics & Report Card Modal
  const [selectedAnalyticsExam, setSelectedAnalyticsExam] = useState<any>(null);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [reportCardData, setReportCardData] = useState<any>(null);
  const [previewMaterial, setPreviewMaterial] = useState<any | null>(null);

  useEffect(() => {
    loadExams();
    if (isStaffOrAdmin) {
      loadBatchesAndSubjects();
    }
  }, [selectedBatch, selectedSubject, selectedStatus]);

  async function loadExams() {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedBatch !== 'ALL') params.set('batchId', selectedBatch);
      if (selectedSubject !== 'ALL') params.set('subjectId', selectedSubject);
      if (selectedStatus !== 'ALL') params.set('status', selectedStatus);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await apiFetch(`/exams?${params.toString()}`);
      if (res.success) setExams(res.data.exams || []);
    } catch (err) {
      console.error('[Load Exams Error]', err);
    } finally {
      setLoading(false);
    }
  }

  async function loadBatchesAndSubjects() {
    try {
      const [bRes, sRes] = await Promise.all([
        apiFetch('/academics/batches'),
        apiFetch('/academics/subjects'),
      ]);
      if (bRes.success) setBatches(bRes.data.batches || []);
      if (sRes.success) setSubjects(sRes.data.subjects || []);
    } catch (err) {
      console.error(err);
    }
  }

  function openCreateExamModal() {
    setEditingExam(null);
    resetForm();
    setShowCreateModal(true);
  }

  function openEditExamModal(ex: any) {
    setEditingExam(ex);
    setBatchId(ex.batchId || ex.batch?.id || '');
    setSubjectId(ex.subjectId || ex.subject?.id || '');
    setTitle(ex.title || '');
    setDescription(ex.description || '');
    setExamType(ex.examType || 'Unit Test');
    setTotalMarks(Number(ex.totalMarks) || 50);
    setPassingMarks(Number(ex.passingMarks) || 20);
    setExamDate(ex.examDate ? new Date(ex.examDate).toISOString().split('T')[0] : '');
    setStartTime(ex.startTime || '');
    setEndTime(ex.endTime || '');
    setInstructions(ex.instructions || '');
    setExamFile(null);
    setIsSchedulePublished(Boolean(ex.isPublished));
    setShowCreateModal(true);
  }

  async function handleSaveExam(e: React.FormEvent) {
    e.preventDefault();
    if (Number(passingMarks) > Number(totalMarks)) {
      toast.warning('Passing marks cannot exceed maximum marks.');
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      if (!editingExam) {
        formData.append('batchId', batchId);
        formData.append('subjectId', subjectId);
        formData.append('isPublished', String(isSchedulePublished));
      }
      formData.append('title', title);
      formData.append('description', description);
      formData.append('examType', examType);
      formData.append('totalMarks', String(totalMarks));
      formData.append('passingMarks', String(passingMarks));
      formData.append('examDate', examDate);
      formData.append('startTime', startTime);
      formData.append('endTime', endTime);
      formData.append('instructions', instructions);

      if (examFile) {
        formData.append('file', examFile);
      }

      const res = await apiFetch(editingExam ? `/exams/${editingExam.id}` : '/exams', {
        method: editingExam ? 'PATCH' : 'POST',
        body: formData,
      });

      if (res.success) {
        toast.success(
          editingExam
            ? 'Examination updated successfully!'
            : 'Examination scheduled successfully!'
        );
        setShowCreateModal(false);
        setEditingExam(null);
        resetForm();
        loadExams();
      }
    } catch (err: any) {
      toast.error(err.message || (editingExam ? 'Failed to update exam' : 'Failed to schedule exam'));
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setBatchId('');
    setSubjectId('');
    setTitle('');
    setDescription('');
    setExamType('Unit Test');
    setExamDate('');
    setStartTime('10:00 AM');
    setEndTime('12:00 PM');
    setInstructions('');
    setTotalMarks(50);
    setPassingMarks(20);
    setExamFile(null);
    setIsSchedulePublished(false);
  }

  async function openMarksEntry(exam: any) {
    setSelectedExamForMarks(exam);
    setMarksSearch('');
    setMarksFilter('ALL');
    try {
      setLoadingMarksRoster(true);
      const res = await apiFetch(`/exams/${exam.id}/eligible-students`);
      if (res.success && res.data) {
        setMarksRoster(res.data.roster || []);
        setMarksSummary(res.data.summary || null);

        // Prepopulate marks state map
        const initialMap: Record<string, any> = {};
        for (const item of res.data.roster || []) {
          initialMap[item.student.id] = {
            marksObtained: item.marksObtained !== null ? item.marksObtained : '',
            isAbsent: item.isAbsent || false,
            remarks: item.remarks || '',
          };
        }
        setMarksState(initialMap);
      }
    } catch (err) {
      console.error('[Open Marks Entry Error]', err);
    } finally {
      setLoadingMarksRoster(false);
    }
  }

  async function handleSaveMarks(asDraft = true) {
    if (!selectedExamForMarks) return;

    try {
      setSavingMarks(true);
      const maxMarks = Number(selectedExamForMarks.totalMarks);

      // Validate entries
      const marksPayload = Object.entries(marksState)
        .filter(([_, data]) => data.isAbsent || (data.marksObtained !== '' && data.marksObtained !== undefined))
        .map(([studentId, data]) => {
          const score = data.isAbsent ? 0 : Number(data.marksObtained);
          if (!data.isAbsent && (isNaN(score) || score < 0 || score > maxMarks)) {
            throw new Error(`Marks must be between 0 and ${maxMarks}`);
          }
          return {
            studentId,
            marksObtained: score,
            isAbsent: data.isAbsent,
            remarks: data.remarks || '',
          };
        });

      if (marksPayload.length === 0) {
        toast.warning('Please enter marks or select Absent for at least one student.');
        return;
      }

      const res = await apiFetch(`/exams/${selectedExamForMarks.id}/marks`, {
        method: 'POST',
        body: JSON.stringify({ marks: marksPayload, isDraft: asDraft }),
      });

      if (res.success) {
        toast.success(res.message || (asDraft ? 'Marks saved as draft.' : 'Marks submitted successfully.'));
        openMarksEntry(selectedExamForMarks);
        loadExams();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to save marks');
    } finally {
      setSavingMarks(false);
    }
  }

  async function handlePublishResults(exam: any) {
    const confirmed = window.confirm(
      `Confirm publishing official examination results for "${exam.title}"?\n\nThis will make scores visible to students and linked parents, and dispatch in-app notifications.`
    );
    if (!confirmed) return;

    try {
      setPublishingResults(true);

      // If publishing directly from inside the Marks Entry modal, save any entered/modified marks first
      if (selectedExamForMarks?.id === exam.id) {
        const maxMarks = Number(exam.totalMarks);
        const marksPayload = Object.entries(marksState)
          .filter(([_, data]) => data.isAbsent || (data.marksObtained !== '' && data.marksObtained !== undefined))
          .map(([studentId, data]) => {
            const score = data.isAbsent ? 0 : Number(data.marksObtained);
            if (!data.isAbsent && (isNaN(score) || score < 0 || score > maxMarks)) {
              throw new Error(`Marks must be between 0 and ${maxMarks}`);
            }
            return {
              studentId,
              marksObtained: score,
              isAbsent: data.isAbsent,
              remarks: data.remarks || '',
            };
          });

        if (marksPayload.length > 0) {
          await apiFetch(`/exams/${exam.id}/marks`, {
            method: 'POST',
            body: JSON.stringify({ marks: marksPayload, isDraft: false }),
          });
        }
      }

      const res = await apiFetch(`/exams/${exam.id}/publish-results`, {
        method: 'PATCH',
      });
      if (res.success) {
        toast.success(res.message || 'Results published successfully!');
        if (selectedExamForMarks?.id === exam.id) {
          setSelectedExamForMarks(null);
        }
        loadExams();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to publish results');
    } finally {
      setPublishingResults(false);
    }
  }

  async function handlePublishSchedule(exam: any) {
    try {
      const res = await apiFetch(`/exams/${exam.id}/publish-schedule`, {
        method: 'PATCH',
      });
      if (res.success) {
        toast.success('Exam schedule published! Notifications sent to students & parents.');
        loadExams();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to publish schedule');
    }
  }

  async function handleDeleteExam(examId: string) {
    if (!window.confirm('Are you sure you want to delete this scheduled examination?')) return;
    try {
      const res = await apiFetch(`/exams/${examId}`, { method: 'DELETE' });
      if (res.success) {
        toast.success('Exam deleted successfully.');
        loadExams();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete exam');
    }
  }

  async function openClassAnalytics(exam: any) {
    try {
      setSelectedAnalyticsExam(exam);
      const res = await apiFetch(`/exams/${exam.id}`);
      if (res.success && res.data) {
        setAnalyticsData(res.data.analytics);
      }
    } catch (err) {
      console.error(err);
    }
  }

  const formatExamDate = (dString: string) => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(dString));
    } catch {
      return dString;
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className={`bg-gradient-to-r ${theme.darkBgGradient} rounded-2xl p-5 sm:p-6 text-white shadow-lg border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-sky-300 shadow-lg shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Examinations, Marks &amp; Academic Grading
            </h1>
            <p className="text-xs sm:text-sm text-slate-200/85 mt-0.5">
              {isStudent
                ? 'View your upcoming examination schedule, timetable instructions, and official published test scores'
                : 'Schedule exams, manage validated marks entry as drafts, and publish verified report cards'}
            </p>
          </div>
        </div>

        {isStaffOrAdmin && (
          <button
            onClick={openCreateExamModal}
            className={`flex items-center gap-2 px-4 py-2.5 ${theme.primaryBtn} border border-white/20 rounded-xl font-bold text-xs sm:text-sm shadow-lg transition-all self-start sm:self-auto cursor-pointer shrink-0`}
          >
            <Plus className="w-4 h-4" /> Schedule Exam
          </button>
        )}
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl p-4 border border-blue-200/80 border-t-4 border-t-blue-600 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-800 block">Total Exams</span>
            <strong className="text-2xl font-black text-slate-900 mt-0.5 block">{exams.length}</strong>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-indigo-200/80 border-t-4 border-t-indigo-600 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-800 block">Scheduled</span>
            <strong className="text-2xl font-black text-slate-900 mt-0.5 block">
              {exams.filter((e) => e.isPublished && !e.isResultsPublished).length}
            </strong>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-emerald-200/80 border-t-4 border-t-emerald-600 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 block">Results Published</span>
            <strong className="text-2xl font-black text-slate-900 mt-0.5 block">
              {exams.filter((e) => e.isResultsPublished).length}
            </strong>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-amber-200/80 border-t-4 border-t-amber-500 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 block">Drafts / Pending</span>
            <strong className="text-2xl font-black text-slate-900 mt-0.5 block">
              {exams.filter((e) => !e.isPublished).length}
            </strong>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-white border border-blue-100 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Tabs */}
          <div className="flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200">
            {(['ALL', 'DRAFT', 'PUBLISHED', 'RESULTS_PUBLISHED'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setSelectedStatus(st)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  selectedStatus === st
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                {st === 'ALL'
                  ? 'All Status'
                  : st === 'DRAFT'
                  ? 'Drafts'
                  : st === 'PUBLISHED'
                  ? 'Scheduled'
                  : 'Results Published'}
              </button>
            ))}
          </div>

          {/* Batch Filter */}
          {isStaffOrAdmin && batches.length > 0 && (
            <select
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 text-slate-900 font-bold focus:outline-none focus:border-blue-500 transition"
            >
              <option value="ALL">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}

          {/* Subject Filter */}
          {isStaffOrAdmin && subjects.length > 0 && (
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 text-slate-900 font-bold focus:outline-none focus:border-blue-500 transition"
            >
              <option value="ALL">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-blue-500" />
          <input
            type="text"
            placeholder="Search exams..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadExams()}
            className="w-full md:w-64 pl-8 pr-3 py-2 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
          />
        </div>
      </div>

      {/* Exam Cards Grid */}
      {loading ? (
        <div className="p-16 text-center text-slate-500 text-sm flex items-center justify-center gap-3 font-medium">
          <div className="w-4 h-4 rounded-full bg-blue-600 animate-ping"></div>
          <span>Loading examinations...</span>
        </div>
      ) : exams.length === 0 ? (
        <div className="p-14 text-center rounded-2xl bg-white border border-blue-100 text-sm shadow-sm space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200 text-blue-600 mx-auto flex items-center justify-center shadow-xs">
            <Award className="w-7 h-7" />
          </div>
          <h3 className="font-extrabold text-slate-900 text-base">No Examinations Found</h3>
          <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
            {isStudent
              ? 'No upcoming scheduled examinations or published test reports for your active batches.'
              : 'Try adjusting your batch or status filters, or schedule a new exam.'}
          </p>
          {isStaffOrAdmin && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-md transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Schedule First Exam
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {exams.map((ex) => {
            const isResultsPub = ex.isResultsPublished;
            const isSchedPub = ex.isPublished;
            const studentMark = ex.studentMark;
            const examDt = ex.examDate ? new Date(ex.examDate) : null;
            const monthStr = examDt ? examDt.toLocaleDateString('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' }).toUpperCase() : 'TBD';
            const dayStr = examDt ? examDt.toLocaleDateString('en-IN', { day: '2-digit', timeZone: 'Asia/Kolkata' }) : '--';
            const yearStr = examDt ? examDt.toLocaleDateString('en-IN', { year: 'numeric', timeZone: 'Asia/Kolkata' }) : '';
            const passPct = Number(ex.totalMarks) > 0 ? Math.round((Number(ex.passingMarks) / Number(ex.totalMarks)) * 100) : 0;

            return (
              <div
                key={ex.id}
                className="group rounded-2xl bg-white border border-blue-100 hover:border-blue-300 transition-all duration-200 shadow-sm hover:shadow-lg flex flex-col lg:flex-row overflow-hidden"
              >
                {/* Left: Dark Calendar & Time Stub */}
                <div className={`lg:w-44 bg-gradient-to-br ${theme.darkBgGradient} text-white p-4 sm:p-5 flex lg:flex-col items-center justify-between lg:justify-center text-center shrink-0 gap-3`}>
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-widest text-sky-300 block">{monthStr}</span>
                    <span className="text-3xl sm:text-4xl font-black text-white leading-none block my-1">{dayStr}</span>
                    <span className="text-xs font-semibold text-slate-300 block">{yearStr}</span>
                  </div>
                  {(ex.startTime || ex.endTime) && (
                    <div className="px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[11px] font-bold text-sky-100 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      <span>{ex.startTime || 'Start'} &ndash; {ex.endTime || 'End'}</span>
                    </div>
                  )}
                </div>

                {/* Center: Assessment Details & Marks Threshold */}
                <div className="flex-1 p-5 flex flex-col justify-between space-y-3.5 min-w-0">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                          {ex.examType?.replace('_', ' ') || 'EXAM'}
                        </span>

                        {isResultsPub ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Results Published
                          </span>
                        ) : isSchedPub ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-500" /> Scheduled
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Draft
                          </span>
                        )}
                      </div>

                      {ex.fileUrl && (
                        <button
                          onClick={() => setPreviewMaterial({
                            id: ex.id,
                            title: `${ex.title} - Question Paper / Syllabus`,
                            fileUrl: ex.fileUrl,
                            fileName: ex.fileName,
                            mimeType: ex.mimeType,
                            downloadUrl: getExamAttachmentUrl(ex.id),
                            disableTracking: true,
                            type: 'DOCUMENT',
                            subject: ex.subject,
                            batch: ex.batch,
                          })}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Question Paper / Syllabus</span>
                        </button>
                      )}
                    </div>

                    <div>
                      <h3 className="font-black text-slate-900 text-lg leading-snug group-hover:text-blue-700 transition-colors">
                        {ex.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800">
                          <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                          <span>{ex.subject?.name || 'Subject'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800">
                          <Users className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{ex.batch?.name || 'Class Batch'}</span>
                        </span>
                      </div>
                      {ex.description && (
                        <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">{ex.description}</p>
                      )}
                    </div>
                  </div>

                  {/* Passing Criteria Bar */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700">
                        Max Marks: <strong className="font-mono text-slate-900">{ex.totalMarks}</strong>
                      </span>
                      <span className="font-bold text-emerald-700">
                        Pass Threshold: <strong className="font-mono">{ex.passingMarks}</strong> ({passPct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-blue-600"
                        style={{ width: `${Math.min(100, Math.max(5, passPct))}%` }}
                      />
                    </div>
                  </div>

                  {/* Student View Score Result Card */}
                  {isStudent && (
                    <div>
                      {isResultsPub && studentMark ? (
                        <div className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                          studentMark.isPassed
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                            : 'bg-rose-50 border-rose-200 text-rose-950'
                        }`}>
                          <div className="flex items-center justify-between font-bold">
                            <span>Your Score: {studentMark.marksObtained} / {ex.totalMarks}</span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-white border">
                              {studentMark.status} ({studentMark.percentage}%)
                            </span>
                          </div>
                          {studentMark.remarks && (
                            <p className="text-[11px] text-blue-700 italic">"{studentMark.remarks}"</p>
                          )}
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span>Results not yet published by academic staff.</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right: Staff / Admin Grading & Publishing Rail */}
                {isStaffOrAdmin && (
                  <div className="lg:w-64 p-4 sm:p-5 bg-slate-50/90 border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col justify-between gap-3 shrink-0">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Actions</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditExamModal(ex)}
                          className="p-1.5 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 transition cursor-pointer"
                          title="Edit Exam Date, Time & Details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openClassAnalytics(ex)}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                          title="View Class Analytics"
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteExam(ex.id)}
                          className="p-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 transition cursor-pointer"
                          title="Delete Examination"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <button
                        onClick={() => openMarksEntry(ex)}
                        className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white flex items-center justify-center gap-1.5 font-bold text-xs shadow-sm transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{isResultsPub ? 'Review Marks' : 'Enter Marks'}</span>
                      </button>

                      {!isResultsPub && (
                        <button
                          onClick={() => handlePublishSchedule(ex)}
                          className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-blue-700 border border-slate-300 flex items-center justify-center gap-1.5 font-bold text-xs transition cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isSchedPub ? 'Resend Schedule' : 'Publish Schedule'}</span>
                        </button>
                      )}

                      <button
                        onClick={() => handlePublishResults(ex)}
                        disabled={publishingResults}
                        className={`w-full py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 font-bold text-xs transition shadow-sm disabled:opacity-50 cursor-pointer ${
                          isResultsPub
                            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                        }`}
                      >
                        <CheckCircle2 className={`w-3.5 h-3.5 ${isResultsPub ? 'text-emerald-600' : 'text-amber-300'}`} />
                        <span>{isResultsPub ? 'Republish Results' : 'Publish Results'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Exam Modal */}
      {showCreateModal && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-gradient-to-b from-slate-100 via-[#EEF2F8] to-blue-50/40 border border-indigo-200/80 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
            <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} border-b border-white/10 text-white flex items-center justify-between shrink-0`}>
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-sky-300 shadow-lg shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                    {editingExam ? 'Edit Examination Schedule' : 'Schedule New Examination'}
                  </h2>
                  <p className="text-xs text-slate-200/85">
                    {editingExam
                      ? 'Update exam date, timings, passing marks, or question paper'
                      : 'Configure test dates, timings, passing criteria, and attachments'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingExam(null);
                }}
                className="text-slate-200 hover:text-white p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form id="schedule-exam-form" onSubmit={handleSaveExam} className="flex-1 overflow-y-auto px-6 py-5 text-xs">
              <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-800 font-bold mb-1">Batch *</label>
                  <select
                    required
                    disabled={Boolean(editingExam)}
                    value={batchId}
                    onChange={(e) => setBatchId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 disabled:opacity-60"
                  >
                    <option value="">Select Enrolled Batch</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-800 font-bold mb-1">Subject *</label>
                  <select
                    required
                    disabled={Boolean(editingExam)}
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 disabled:opacity-60"
                  >
                    <option value="">Select Subject</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-blue-700 font-semibold mb-1">Examination Title *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Unit Test 2 - Chemical Kinetics"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-blue-700 font-semibold mb-1">Exam Type</label>
                  <select
                    value={examType}
                    onChange={(e) => setExamType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="Unit Test">Unit Test</option>
                    <option value="Monthly Assessment">Monthly Assessment</option>
                    <option value="Term Exam">Term Exam</option>
                    <option value="Model Exam">Model Exam</option>
                  </select>
                </div>

                <div>
                  <label className="block text-blue-700 font-semibold mb-1">Max Marks *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-blue-700 font-semibold mb-1">Passing Marks *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={passingMarks}
                    onChange={(e) => setPassingMarks(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-blue-700 font-semibold mb-1">Exam Date *</label>
                  <input
                    required
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-blue-700 font-semibold mb-1">Start Time</label>
                  <input
                    type="text"
                    placeholder="e.g. 10:00 AM"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-blue-700 font-semibold mb-1">End Time</label>
                  <input
                    type="text"
                    placeholder="e.g. 12:00 PM"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-blue-700 font-semibold mb-1">Instructions / Syllabus</label>
                <textarea
                  rows={2}
                  placeholder="Specific rules, calculator allowed, syllabus topics..."
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-blue-700 font-semibold mb-1">Attachment (Optional Question Paper / Syllabus PDF)</label>
                <input
                  type="file"
                  onChange={(e) => setExamFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-700 file:cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="schedNotif"
                  checked={isSchedulePublished}
                  onChange={(e) => setIsSchedulePublished(e.target.checked)}
                  className="accent-blue-600 w-4 h-4 rounded"
                />
                <label htmlFor="schedNotif" className="text-xs font-semibold text-slate-900 cursor-pointer">
                  Publish Schedule immediately (notify enrolled students and parents)
                </label>
              </div>

              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-6 py-4 bg-white/95 backdrop-blur-sm border-t border-slate-200/80 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingExam(null);
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="schedule-exam-form"
                disabled={submitting}
                className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-700/25 disabled:opacity-50 transition cursor-pointer"
              >
                {submitting ? 'Saving...' : editingExam ? 'Save Exam Changes' : 'Schedule Exam'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Marks Entry Modal */}
      {selectedExamForMarks && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
            <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} border-b border-white/10 text-white flex items-center justify-between shrink-0`}>
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-sky-300 shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                    Marks Entry: {selectedExamForMarks.title}
                  </h2>
                  <div className="text-xs text-slate-200/90 flex flex-wrap items-center gap-2 mt-0.5">
                    <span>Max Marks: <strong className="text-white">{Number(selectedExamForMarks.totalMarks)}</strong></span>
                    <span>&bull;</span>
                    <span>Pass Marks: <strong className="text-emerald-300">{Number(selectedExamForMarks.passingMarks)}</strong></span>
                    <span>&bull;</span>
                    <span>Status: <strong className="text-sky-200">{selectedExamForMarks.isResultsPublished ? 'Results Published' : 'Draft / Unpublished'}</strong></span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExamForMarks(null)}
                className="text-slate-200 hover:text-white p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Live Summary Bar */}
            {(() => {
              const totalEligible = marksRoster.length;
              const maxM = Number(selectedExamForMarks.totalMarks) || 100;
              const passM = Number(selectedExamForMarks.passingMarks) || 0;
              let enteredCount = 0;
              let absentCount = 0;
              let passCount = 0;
              let sumMarks = 0;

              for (const r of marksRoster) {
                const stState = marksState[r.student.id];
                if (stState?.isAbsent) {
                  absentCount++;
                } else if (stState?.marksObtained !== '' && stState?.marksObtained !== undefined) {
                  const num = Number(stState.marksObtained);
                  if (!isNaN(num)) {
                    enteredCount++;
                    sumMarks += num;
                    if (num >= passM) passCount++;
                  }
                }
              }
              const pendingCount = Math.max(0, totalEligible - enteredCount - absentCount);
              const avgPct = enteredCount > 0 ? Math.round((sumMarks / (enteredCount * maxM)) * 100) : 0;

              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center text-xs">
                  <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs">
                    <span className="text-[10px] text-slate-600 uppercase font-bold block">Enrolled</span>
                    <strong className="text-lg font-black text-slate-900">{totalEligible}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 shadow-xs">
                    <span className="text-[10px] text-emerald-800 uppercase font-bold block">Entered</span>
                    <strong className="text-lg font-black text-emerald-800">{enteredCount}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 shadow-xs">
                    <span className="text-[10px] text-amber-800 uppercase font-bold block">Pending</span>
                    <strong className="text-lg font-black text-amber-800">{pendingCount}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 shadow-xs">
                    <span className="text-[10px] text-rose-800 uppercase font-bold block">Absent</span>
                    <strong className="text-lg font-black text-rose-800">{absentCount}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 shadow-xs">
                    <span className="text-[10px] text-blue-800 uppercase font-bold block">Passing</span>
                    <strong className="text-lg font-black text-blue-900">{passCount}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 shadow-xs">
                    <span className="text-[10px] text-indigo-800 uppercase font-bold block">Class Avg</span>
                    <strong className="text-lg font-black text-indigo-900">{avgPct}%</strong>
                  </div>
                </div>
              );
            })()}

            {/* Filters, Quick Tools & Search */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['ALL', 'PENDING', 'ENTERED', 'ABSENT'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setMarksFilter(tab)}
                    className={`px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer ${
                      marksFilter === tab
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {tab === 'ALL'
                      ? 'All'
                      : tab === 'PENDING'
                      ? 'Pending'
                      : tab === 'ENTERED'
                      ? 'Entered'
                      : 'Absent'}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const maxM = Number(selectedExamForMarks.totalMarks) || 100;
                    const passM = Number(selectedExamForMarks.passingMarks) || 0;
                    setMarksState((prev) => {
                      const next = { ...prev };
                      for (const r of marksRoster) {
                        const cur = next[r.student.id] || { marksObtained: '', isAbsent: false, remarks: '' };
                        if (!cur.remarks?.trim()) {
                          if (cur.isAbsent) {
                            next[r.student.id] = { ...cur, remarks: 'Absent for examination' };
                          } else if (cur.marksObtained !== '' && cur.marksObtained !== undefined) {
                            const score = Number(cur.marksObtained);
                            const pct = (score / maxM) * 100;
                            const autoRemark =
                              pct >= 85
                                ? 'Excellent performance!'
                                : pct >= 65
                                ? 'Good work, keep it up.'
                                : score >= passM
                                ? 'Passed, can improve further.'
                                : 'Needs more practice and revision.';
                            next[r.student.id] = { ...cur, remarks: autoRemark };
                          }
                        }
                      }
                      return next;
                    });
                    toast.success('Auto-filled remarks for entered students');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 font-bold transition cursor-pointer"
                  title="Auto-generate constructive remarks based on score"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Auto-Fill Remarks</span>
                </button>

                <div className="relative w-full sm:w-60">
                  <Search className="w-3.5 h-3.5 text-blue-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search student or admission no..."
                    value={marksSearch}
                    onChange={(e) => setMarksSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Student Marks Table */}
            <div className="overflow-x-auto bg-white border border-slate-200 rounded-2xl shadow-xs">
              {loadingMarksRoster ? (
                <div className="p-12 text-center text-slate-600 font-medium text-xs">Loading student roster...</div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 uppercase tracking-wider text-[10px] font-extrabold sticky top-0">
                    <tr>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Admission No</th>
                      <th className="py-3 px-4">Marks Obtained</th>
                      <th className="py-3 px-4">Result Status</th>
                      <th className="py-3 px-4 text-center">Attendance</th>
                      <th className="py-3 px-4">Remarks / Feedback</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {(() => {
                      let filtered = marksRoster;
                      if (marksFilter === 'PENDING') {
                        filtered = filtered.filter((r) => {
                          const state = marksState[r.student.id];
                          return !state?.isAbsent && (state?.marksObtained === '' || state?.marksObtained === undefined);
                        });
                      } else if (marksFilter === 'ENTERED') {
                        filtered = filtered.filter((r) => {
                          const state = marksState[r.student.id];
                          return !state?.isAbsent && state?.marksObtained !== '' && state?.marksObtained !== undefined;
                        });
                      } else if (marksFilter === 'ABSENT') {
                        filtered = filtered.filter((r) => marksState[r.student.id]?.isAbsent);
                      }

                      if (marksSearch.trim()) {
                        const q = marksSearch.toLowerCase();
                        filtered = filtered.filter(
                          (r) =>
                            r.student.firstName.toLowerCase().includes(q) ||
                            r.student.lastName.toLowerCase().includes(q) ||
                            r.student.admissionNumber.toLowerCase().includes(q)
                        );
                      }

                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan={6} className="p-8 text-center text-xs font-medium text-slate-600">
                              No students match the current filter.
                            </td>
                          </tr>
                        );
                      }

                      return filtered.map((r, rowIndex) => {
                        const st = r.student;
                        const state = marksState[st.id] || { marksObtained: '', isAbsent: false, remarks: '' };
                        const maxMarks = Number(selectedExamForMarks.totalMarks);
                        const passMarks = Number(selectedExamForMarks.passingMarks);
                        const hasScore = !state.isAbsent && state.marksObtained !== '' && state.marksObtained !== undefined;
                        const numScore = hasScore ? Number(state.marksObtained) : null;
                        const isInvalid = numScore !== null && (isNaN(numScore) || numScore < 0 || numScore > maxMarks);
                        const pct = numScore !== null && !isInvalid && maxMarks > 0 ? Math.round((numScore / maxMarks) * 100) : null;
                        const isPassed = numScore !== null && !isInvalid && numScore >= passMarks;

                        return (
                          <tr key={st.id} className="hover:bg-blue-50/40 transition">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                                  {st.firstName?.[0]?.toUpperCase() || 'S'}
                                </div>
                                <span className="font-bold text-slate-900">
                                  {st.firstName} {st.lastName}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-blue-700">
                              {st.admissionNumber}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min="0"
                                  max={maxMarks}
                                  step="0.5"
                                  data-marks-index={rowIndex}
                                  disabled={state.isAbsent}
                                  value={state.isAbsent ? '' : state.marksObtained}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === 'ArrowDown') {
                                      e.preventDefault();
                                      const nextEl = document.querySelector<HTMLInputElement>(`input[data-marks-index="${rowIndex + 1}"]`);
                                      nextEl?.focus();
                                      nextEl?.select();
                                    } else if (e.key === 'ArrowUp') {
                                      e.preventDefault();
                                      const prevEl = document.querySelector<HTMLInputElement>(`input[data-marks-index="${rowIndex - 1}"]`);
                                      prevEl?.focus();
                                      prevEl?.select();
                                    }
                                  }}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setMarksState((prev) => ({
                                      ...prev,
                                      [st.id]: {
                                        ...prev[st.id],
                                        marksObtained: val,
                                      },
                                    }));
                                  }}
                                  placeholder={state.isAbsent ? 'Absent' : `0-${maxMarks}`}
                                  className={`w-24 bg-slate-50 focus:bg-white border rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 transition ${
                                    isInvalid
                                      ? 'border-rose-500 ring-2 ring-rose-500/20 text-rose-700'
                                      : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500/20'
                                  }`}
                                />
                                <span className="text-[11px] font-bold text-slate-500">/ {maxMarks}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              {state.isAbsent ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200">
                                  ABSENT
                                </span>
                              ) : isInvalid ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300">
                                  MAX {maxMarks}
                                </span>
                              ) : numScore !== null ? (
                                <div className="flex items-center gap-1.5">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                    isPassed
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : 'bg-rose-50 text-rose-800 border-rose-200'
                                  }`}>
                                    {isPassed ? 'PASS' : 'FAIL'}
                                  </span>
                                  <span className="font-mono text-[11px] font-bold text-slate-700">{pct}%</span>
                                </div>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  PENDING
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextAbsent = !state.isAbsent;
                                  setMarksState((prev) => ({
                                    ...prev,
                                    [st.id]: {
                                      ...prev[st.id],
                                      isAbsent: nextAbsent,
                                      marksObtained: nextAbsent ? 0 : '',
                                    },
                                  }));
                                }}
                                className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                  state.isAbsent
                                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                    : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                }`}
                              >
                                {state.isAbsent ? 'Absent' : 'Present'}
                              </button>
                            </td>
                            <td className="py-3 px-4">
                              <input
                                type="text"
                                placeholder="Optional feedback..."
                                value={state.remarks || ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setMarksState((prev) => ({
                                    ...prev,
                                    [st.id]: {
                                      ...prev[st.id],
                                      remarks: val,
                                    },
                                  }));
                                }}
                                className="w-full min-w-[160px] bg-slate-50 focus:bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none transition"
                              />
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              )}
            </div>
            </div>

            {/* Modal Bottom Actions */}
            <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <span className="text-xs font-medium text-slate-600">
                Saving marks as draft keeps them confidential until you click Publish Official Results.
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedExamForMarks(null)}
                  className="px-4 py-2 border border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer transition"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveMarks(true)}
                  disabled={savingMarks}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {savingMarks ? 'Saving Draft...' : 'Save Draft Marks'}
                </button>

                <button
                  type="button"
                  onClick={() => handlePublishResults(selectedExamForMarks)}
                  disabled={publishingResults}
                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {publishingResults ? 'Publishing...' : 'Publish Official Results'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Analytics Modal */}
      {selectedAnalyticsExam && analyticsData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Class Performance Analytics</h2>
              <button onClick={() => setSelectedAnalyticsExam(null)} className="text-slate-400 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Class Average</span>
                <strong className="text-base font-bold text-slate-900">{analyticsData.averageScore} / {selectedAnalyticsExam.totalMarks}</strong>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-[10px] text-emerald-800 uppercase font-bold block">Pass Rate</span>
                <strong className="text-base font-bold text-emerald-800">{analyticsData.passPercentage}%</strong>
              </div>
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200">
                <span className="text-[10px] text-purple-800 uppercase font-bold block">Highest Score</span>
                <strong className="text-base font-bold text-purple-800">{analyticsData.highestScore}</strong>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                <span className="text-[10px] text-rose-800 uppercase font-bold block">Absent Count</span>
                <strong className="text-base font-bold text-rose-800">{analyticsData.absentCount}</strong>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedAnalyticsExam(null)}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Material / Attachment Viewer Modal */}
      {previewMaterial && (
        <MaterialViewerModal
          material={previewMaterial}
          onClose={() => setPreviewMaterial(null)}
        />
      )}
    </div>
  );
};
