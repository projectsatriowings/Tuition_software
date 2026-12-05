import { markNotificationEntityAsRead } from '../services/notificationService';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/ToastContext';
import { getRoleTheme } from '../utils/roleTheme';
import {
  TrendingUp,
  Star,
  MessageCircle,
  Plus,
  User,
  Send,
  Calendar,
  Sparkles,
  ShieldCheck,
  CheckCircle,
  X,
  RotateCw,
  AlertCircle,
  BookOpen,
  Award,
  Filter,
  Search,
  Eye,
  Edit3,
  Clock,
  Check,
  CheckCircle2,
  MessageSquare,
  ChevronDown,
  ArrowLeft,
  FileText,
  Phone,
  Mail,
  Briefcase,
  GraduationCap,
  Printer,
} from 'lucide-react';

export const ProgressReviewsManagement: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const theme = getRoleTheme(user?.role);
  const toast = useToast();
  const isParent = user?.role === 'PARENT';
  const isStudent = user?.role === 'STUDENT';
  const isStaffOrAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ACADEMIC_ADMIN' || user?.role === 'STAFF';

  // Sub-tabs
  const [activeTab, setActiveTab] = useState<'progress' | 'log-report' | 'parent_inquiries' | 'inquiries'>('progress');
  // Enforce role visibility
  useEffect(() => {
    if (isStudent && activeTab !== 'progress') {
      setActiveTab('progress');
    } else if (isParent && activeTab === 'log-report') {
      setActiveTab('progress');
    }
  }, [isStudent, isParent, activeTab]);

  // Loading & Error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Staff Parent Feedback State
  const [parentFeedbacks, setParentFeedbacks] = useState<any[]>([]);
  const [feedbackFilterStatus, setFeedbackFilterStatus] = useState<string>('ALL');
  const [feedbackFilterCategory, setFeedbackFilterCategory] = useState<string>('ALL');
  const [feedbackSearch, setFeedbackSearch] = useState<string>('');
  const [startingParentChatId, setStartingParentChatId] = useState<string | null>(null);
  const [respondingFeedback, setRespondingFeedback] = useState<any | null>(null);
  const [staffResponseText, setStaffResponseText] = useState<string>('');
  const [staffResponseStatus, setStaffResponseStatus] = useState<'RESPONDED' | 'RESOLVED'>('RESPONDED');
  const [submittingStaffResponse, setSubmittingStaffResponse] = useState<boolean>(false);

  // Tab 1: Academic Progress Reports
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedBatchFilter, setSelectedBatchFilter] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('ALL');
  const [selectedPeriodFilter, setSelectedPeriodFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Tab 2: Parent Inquiries
  const [reviews, setReviews] = useState<any[]>([]);
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState('ALL');
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState<'REPLIED' | 'RESOLVED'>('REPLIED');
  const [submittingReply, setSubmittingReply] = useState(false);

  // Parent form states
  const [myChildren, setMyChildren] = useState<any[]>([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [inquirySubject, setInquirySubject] = useState('');
  const [inquiryCategory, setInquiryCategory] = useState('ACADEMIC');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [submittingInquiry, setSubmittingInquiry] = useState(false);

  // Staff Progress Report Form State
  const [editingFeedbackId, setEditingFeedbackId] = useState<string | null>(null);
  const [batchStudents, setBatchStudents] = useState<any[]>([]);
  const [loadingBatchStudents, setLoadingBatchStudents] = useState(false);
  const [formBatchId, setFormBatchId] = useState('');
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formStudentId, setFormStudentId] = useState('');
  const [formTermName, setFormTermName] = useState('Quarter 1 Progress Review');
  const [formPeriodType, setFormPeriodType] = useState<'WEEKLY' | 'MONTHLY' | 'TERM' | 'ANNUAL'>('TERM');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formRemarks, setFormRemarks] = useState('');
  const [formRating, setFormRating] = useState(5);
  const [formStrengths, setFormStrengths] = useState('');
  const [formImprovements, setFormImprovements] = useState('');
  const [formRecommendations, setFormRecommendations] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Real-time metrics preview
  const [metricsPreview, setMetricsPreview] = useState<any>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);

  useEffect(() => {
    loadInitialFilters();
    if (isStaffOrAdmin) {
      loadParentFeedbacks(true);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'parent_inquiries') {
      loadParentFeedbacks(false);
    } else {
      loadData();
    }
  }, [activeTab, selectedBatchFilter, selectedSubjectFilter, selectedStatusFilter, selectedPeriodFilter, feedbackFilterStatus, feedbackFilterCategory]);

  useEffect(() => {
    const token = localStorage.getItem('tuition_token') || localStorage.getItem('token');
    if (!token) return;

    let es: EventSource | null = null;
    try {
      es = new EventSource(`/api/notifications/stream?token=${encodeURIComponent(token)}`);
      es.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'FEEDBACK_CREATED' || payload.type === 'FEEDBACK_UPDATED') {
            if (activeTab === 'parent_inquiries') {
              loadParentFeedbacks();
            }
          }
        } catch (e) {}
      };
    } catch (err) {}

    return () => {
      if (es) es.close();
    };
  }, [activeTab, feedbackFilterStatus, feedbackFilterCategory]);

  async function loadParentFeedbacks(silent = false) {
    try {
      if (!silent) setLoading(true);
      let queryParams: string[] = [];
      if (feedbackFilterStatus && feedbackFilterStatus !== 'ALL') {
        queryParams.push(`status=${feedbackFilterStatus}`);
      }
      if (feedbackFilterCategory && feedbackFilterCategory !== 'ALL') {
        queryParams.push(`category=${encodeURIComponent(feedbackFilterCategory)}`);
      }
      const qs = queryParams.length > 0 ? `?${queryParams.join('&')}` : '';
      const res = await apiFetch(`/feedback${qs}`);
      if (res.success && res.data?.feedbacks) {
        setParentFeedbacks(res.data.feedbacks);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  async function handleStaffSubmitResponse(e: React.FormEvent) {
    e.preventDefault();
    if (!respondingFeedback || !staffResponseText.trim() || submittingStaffResponse) return;

    try {
      setSubmittingStaffResponse(true);
      const res = await apiFetch(`/feedback/${respondingFeedback.id}/respond`, {
        method: 'POST',
        body: JSON.stringify({
          response: staffResponseText.trim(),
          status: staffResponseStatus,
        }),
      });

      if (res.success) {
        setRespondingFeedback(null);
        setStaffResponseText('');
        setStaffResponseStatus('RESPONDED');
        await loadParentFeedbacks();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to submit response');
    } finally {
      setSubmittingStaffResponse(false);
    }
  }

  async function handleStaffUpdateStatus(id: string, status: 'OPEN' | 'RESPONDED' | 'RESOLVED') {
    try {
      const res = await apiFetch(`/feedback/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (res.success) {
        toast.success(`Feedback marked as ${status.toLowerCase()}`);
        await loadParentFeedbacks(true);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update feedback status');
    }
  }

  async function handleStartDirectChatWithParent(fb: any) {
    const parentUserId = fb.parent?.user?.id;
    if (!parentUserId) {
      toast.error('Parent account is not linked for messaging.');
      return;
    }
    try {
      setStartingParentChatId(fb.id);
      const res = await apiFetch('/messaging/conversations', {
        method: 'POST',
        body: JSON.stringify({
          recipientUserId: parentUserId,
          studentId: fb.student?.id || null,
          title: `Regarding ${fb.student?.firstName || 'Student'} (${fb.category})`,
        }),
      });
      if (res.success) {
        toast.success(`Opening direct chat with ${fb.parent?.user?.fullName || 'Parent'}`);
        navigate('/messaging');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to open chat with parent');
    } finally {
      setStartingParentChatId(null);
    }
  }

  // Load batch/subject filters and linked children
  async function loadInitialFilters() {
    try {
      if (isStaffOrAdmin) {
        const [batchesRes, subjectsRes] = await Promise.all([
          apiFetch('/academics/batches').catch(() => ({ success: false, data: { batches: [] } })),
          apiFetch('/academics/subjects').catch(() => ({ success: false, data: { subjects: [] } })),
        ]);
        if (batchesRes.success && batchesRes.data?.batches) {
          setBatches(batchesRes.data.batches);
        }
        if (subjectsRes.success && subjectsRes.data?.subjects) {
          setSubjects(subjectsRes.data.subjects);
        }
      } else if (isParent) {
        const childRes = await apiFetch('/parents/my/children').catch(() => ({ success: false, data: { children: [] } }));
        if (childRes.success && childRes.data?.children) {
          const kids = childRes.data.children;
          setMyChildren(kids);
          if (kids.length > 0 && !selectedChildId) {
            setSelectedChildId(kids[0].student.id);
          }
        }
      }
    } catch (e) {
      console.warn('[Initial filters load warning]', e);
    }
  }

  // Fetch data based on active tab
  async function loadData() {
    try {
      setLoading(true);
      setError(null);

      if (activeTab === 'progress') {
        const queryParams = new URLSearchParams();
        if (selectedBatchFilter) queryParams.set('batchId', selectedBatchFilter);
        if (selectedSubjectFilter) queryParams.set('subjectId', selectedSubjectFilter);
        if (selectedStatusFilter !== 'ALL') queryParams.set('status', selectedStatusFilter);
        if (searchQuery.trim()) queryParams.set('search', searchQuery.trim());

        const qStr = queryParams.toString();
        const res = await apiFetch(`/progress${qStr ? '?' + qStr : ''}`);
        if (res.success && res.data?.feedbacks) {
          setFeedbacks(res.data.feedbacks);
        } else {
          setFeedbacks([]);
        }
      } else if (activeTab === 'inquiries') {
        if (isStudent) return;
        const res = await apiFetch('/reviews?type=FEEDBACK');
        if (res.success && res.data?.reviews) {
          setReviews(res.data.reviews);
        } else {
          setReviews([]);
        }
      }
    } catch (err: any) {
      console.error('[Progress & Reviews Load Error]', err);
      setError(err.message || 'Unable to load records from the server.');
    } finally {
      setLoading(false);
    }
  }

  // Derive subjects specifically for the selected batch in the creation/editing modal
  const selectedBatchObj = batches.find((b) => b.id === formBatchId);
  const modalAvailableSubjects: any[] = selectedBatchObj?.batchSubjects?.map((bs: any) => bs.subject).filter(Boolean) || [];

  // When staff selects a batch in the modal, load enrolled students
  async function handleBatchChange(batchId: string) {
    setFormBatchId(batchId);
    setFormStudentId('');
    setBatchStudents([]);
    setMetricsPreview(null);

    // Auto-select single subject if only 1 exists for this batch/staff, otherwise reset
    const batchObj = batches.find((b) => b.id === batchId);
    const batchSubs = batchObj?.batchSubjects?.map((bs: any) => bs.subject).filter(Boolean) || [];
    if (batchSubs.length === 1) {
      setFormSubjectId(batchSubs[0].id);
    } else {
      setFormSubjectId('');
    }

    if (!batchId) return;

    try {
      setLoadingBatchStudents(true);
      const res = await apiFetch(`/students?batchId=${batchId}&status=ACTIVE&limit=100`);
      if (res.success && res.data?.students) {
        setBatchStudents(res.data.students);
      }
    } catch (err) {
      console.error('[Load batch students error]', err);
    } finally {
      setLoadingBatchStudents(false);
    }
  }

  // When student or dates change in modal, fetch real-time performance indicators
  useEffect(() => {
    if (!formStudentId || !formBatchId) {
      setMetricsPreview(null);
      return;
    }

    let active = true;
    async function fetchMetrics() {
      try {
        setLoadingMetrics(true);
        const q = new URLSearchParams({
          studentId: formStudentId,
          batchId: formBatchId,
          ...(formSubjectId ? { subjectId: formSubjectId } : {}),
          ...(formStartDate ? { startDate: formStartDate } : {}),
          ...(formEndDate ? { endDate: formEndDate } : {}),
        });
        const res = await apiFetch(`/progress/metrics-preview?${q.toString()}`);
        if (active && res.success && res.data?.metrics) {
          setMetricsPreview(res.data.metrics);
        }
      } catch (e) {
        console.warn('[Fetch metrics preview warning]', e);
      } finally {
        if (active) setLoadingMetrics(false);
      }
    }

    fetchMetrics();
    return () => {
      active = false;
    };
  }, [formStudentId, formBatchId, formSubjectId, formStartDate, formEndDate]);

  // Handle Create or Update Progress Report
  async function handleSubmitFeedback(isPublishAction: boolean) {
    if (!formStudentId || !formBatchId || !formRemarks.trim()) {
      toast.warning('Please select student, batch, and provide teacher remarks.');
      return;
    }

    try {
      setSubmittingFeedback(true);
      const payload = {
        studentId: formStudentId,
        batchId: formBatchId,
        subjectId: formSubjectId || null,
        termName: formTermName.trim(),
        periodType: formPeriodType,
        startDate: formStartDate || null,
        endDate: formEndDate || null,
        remarks: formRemarks.trim(),
        rating: Number(formRating),
        strengths: formStrengths.trim() || null,
        improvements: formImprovements.trim() || null,
        recommendations: formRecommendations.trim() || null,
        isPublished: isPublishAction,
      };

      let res;
      if (editingFeedbackId) {
        res = await apiFetch(`/progress/${editingFeedbackId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        res = await apiFetch('/progress', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      if (res.success) {
        toast.success(
          isPublishAction
            ? 'Academic progress report published successfully!'
            : 'Progress report draft saved successfully.'
        );
        resetFeedbackForm();
        setActiveTab('progress');
        loadData();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to save progress report');
    } finally {
      setSubmittingFeedback(false);
    }
  }

  // Publish a draft report directly from list
  async function handleDirectPublish(feedbackId: string) {
    if (!window.confirm('Publish this report officially? The student and linked parents will be notified immediately.')) return;
    try {
      const res = await apiFetch(`/progress/${feedbackId}/publish`, { method: 'PATCH' });
      if (res.success) {
        toast.success('Report published officially!');
        loadData();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to publish report');
    }
  }

  // Delete a report
  async function handleDeleteFeedback(feedbackId: string) {
    if (!window.confirm('Are you sure you want to delete this progress report?')) return;
    try {
      const res = await apiFetch(`/progress/${feedbackId}`, { method: 'DELETE' });
      if (res.success) {
        toast.success('Progress report deleted successfully');
        loadData();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete report');
    }
  }

  // Open Edit Form in Section Tab
  function handleEditReport(fb: any) {
    setEditingFeedbackId(fb.id);
    setFormBatchId(fb.batchId);
    setFormSubjectId(fb.subjectId || '');
    setFormStudentId(fb.studentId);
    setFormTermName(fb.termName);
    setFormPeriodType(fb.periodType || 'TERM');
    setFormStartDate(fb.startDate ? fb.startDate.slice(0, 10) : '');
    setFormEndDate(fb.endDate ? fb.endDate.slice(0, 10) : '');
    setFormRemarks(fb.remarks || '');
    setFormRating(fb.rating || 5);
    setFormStrengths(fb.strengths || '');
    setFormImprovements(fb.improvements || '');
    setFormRecommendations(fb.recommendations || '');
    handleBatchChange(fb.batchId);
    setActiveTab('log-report');
  }

  function resetFeedbackForm() {
    setEditingFeedbackId(null);
    setFormBatchId('');
    setFormSubjectId('');
    setFormStudentId('');
    setFormTermName('Quarter 1 Progress Review');
    setFormPeriodType('TERM');
    setFormStartDate('');
    setFormEndDate('');
    setFormRemarks('');
    setFormRating(5);
    setFormStrengths('');
    setFormImprovements('');
    setFormRecommendations('');
    setBatchStudents([]);
    setMetricsPreview(null);
  }

  // Parent submits private inquiry/feedback
  async function handleSubmitInquiry(e: React.FormEvent) {
    e.preventDefault();
    if (!inquiryMessage.trim()) return;

    try {
      setSubmittingInquiry(true);
      const res = await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          type: 'FEEDBACK',
          studentId: selectedChildId || null,
          subject: inquirySubject.trim() || 'Parent Feedback',
          category: inquiryCategory,
          reviewText: inquiryMessage.trim(),
        }),
      });

      if (res.success) {
        toast.success('Thank you! Your private feedback has been delivered to faculty.');
        setInquirySubject('');
        setInquiryMessage('');
        loadData();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit feedback');
    } finally {
      setSubmittingInquiry(false);
    }
  }

  // Staff replies to private feedback or review
  async function handleSendReply(reviewId: string) {
    if (!replyText.trim()) return;

    try {
      setSubmittingReply(true);
      const res = await apiFetch(`/reviews/${reviewId}/reply`, {
        method: 'PATCH',
        body: JSON.stringify({
          replyText: replyText.trim(),
          status: replyStatus,
        }),
      });

      if (res.success) {
        toast.success('Reply delivered successfully');
        setReplyingReviewId(null);
        setReplyText('');
        loadData();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to send reply');
    } finally {
      setSubmittingReply(false);
    }
  }

  const filteredFeedbacks = feedbacks.filter((fb) => {
    if (selectedPeriodFilter !== 'ALL' && fb.periodType !== selectedPeriodFilter) return false;
    return true;
  });

  const filteredInquiries = reviews.filter((r) => {
    if (inquiryStatusFilter !== 'ALL' && r.status !== inquiryStatusFilter) return false;
    return true;
  });

  const openParentFeedbackCount = parentFeedbacks.filter((fb) => fb.status === 'OPEN').length;
  const publishedReportsCount = feedbacks.filter((f) => f.isPublished).length;
  const draftReportsCount = feedbacks.filter((f) => !f.isPublished).length;

  const handlePrintReport = (fb: any) => {
    const win = window.open('', '_blank', 'width=820,height=720');
    if (!win) {
      toast.error('Please allow pop-ups to print the progress report.');
      return;
    }
    const studentName = fb.student ? `${fb.student.firstName} ${fb.student.lastName}` : 'Student';
    const admNo = fb.student?.admissionNumber || '';
    const html = `<!doctype html>
<html>
<head>
  <title>Academic Progress Report - ${studentName}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; }
    .header { border-bottom: 2px solid #1e3a8a; padding-bottom: 14px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .title { font-size: 20px; font-weight: 800; color: #0f172a; margin: 0; }
    .sub { font-size: 12px; color: #475569; margin-top: 4px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
    .grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 18px 0; }
    .metric { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; text-align: center; }
    .metric-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #475569; }
    .metric-val { font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 4px; }
    .box { border-radius: 10px; padding: 12px 14px; margin-bottom: 10px; font-size: 13px; border: 1px solid #e2e8f0; background: #f8fafc; }
    .box-label { font-size: 10px; font-weight: 800; text-transform: uppercase; margin-bottom: 4px; display: block; color: #334155; }
    .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #cbd5e1; font-size: 12px; color: #475569; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <span class="badge">${fb.periodType || 'TERM'} &bull; ${fb.termName || 'Progress Review'}</span>
      <h1 class="title" style="margin-top:8px;">${studentName} ${admNo ? `(${admNo})` : ''}</h1>
      <div class="sub">Batch: <strong>${fb.batch?.name || 'N/A'}</strong>${fb.subject ? ` &bull; Subject: <strong>${fb.subject.name}</strong>` : ''}</div>
    </div>
    <div style="text-align:right;">
      <div class="badge" style="background:#fffbeb;color:#92400e;border-color:#fde68a;">Rating: ${fb.rating || 5} / 5 Stars</div>
    </div>
  </div>
  <div class="grid3">
    <div class="metric"><div class="metric-label">Attendance</div><div class="metric-val">${fb.attendanceRate !== null ? `${Number(fb.attendanceRate)}%` : 'N/A'}</div></div>
    <div class="metric"><div class="metric-label">Homework</div><div class="metric-val">${fb.homeworkRate !== null ? `${Number(fb.homeworkRate)}%` : 'N/A'}</div></div>
    <div class="metric"><div class="metric-label">Test Average</div><div class="metric-val">${fb.examAverage !== null ? `${Number(fb.examAverage)}%` : 'N/A'}</div></div>
  </div>
  <div class="box"><span class="box-label">Teacher Remarks & Observations</span>"${fb.remarks || ''}"</div>
  ${fb.strengths ? `<div class="box" style="background:#ecfdf5;border-color:#a7f3d0;"><span class="box-label" style="color:#065f46;">Key Strengths</span>${fb.strengths}</div>` : ''}
  ${fb.improvements ? `<div class="box" style="background:#fffbeb;border-color:#fde68a;"><span class="box-label" style="color:#92400e;">Growth Areas</span>${fb.improvements}</div>` : ''}
  ${fb.recommendations ? `<div class="box" style="background:#f0f9ff;border-color:#bae6fd;"><span class="box-label" style="color:#075985;">Recommended Actions</span>${fb.recommendations}</div>` : ''}
  <div class="footer">
    <span>Assessed By: <strong>${fb.staff?.fullName || 'Faculty'}</strong></span>
    <span>Date: ${new Date(fb.createdAt).toLocaleDateString('en-IN')}</span>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;
    win.document.write(html);
    win.document.close();
  };

  return (
    <div className="space-y-5">
      {/* Dark Gradient Hero Header */}
      <div className={`bg-gradient-to-r ${theme.darkBgGradient} rounded-2xl p-5 sm:p-6 text-white shadow-lg border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-sky-300 shadow-lg shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {isStudent ? 'Academic Progress Reports' : 'Academic Progress & Parent Reviews'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-200/85 mt-0.5">
              {isStudent
                ? 'Official faculty evaluations, milestone reports, and teacher observations for your academic journey'
                : 'Teacher observations, student milestone reports, and parent feedback inquiries'}
            </p>
          </div>
        </div>

        {isStaffOrAdmin && activeTab !== 'log-report' && (
          <button
            onClick={() => {
              resetFeedbackForm();
              setActiveTab('log-report');
            }}
            className={`flex items-center gap-2 px-4 py-2.5 ${theme.primaryBtn} border border-white/20 rounded-xl font-bold text-xs shadow-lg self-start sm:self-auto transition-all cursor-pointer shrink-0`}
          >
            <Plus className="w-4 h-4" /> Log Progress Report
          </button>
        )}
      </div>

      {/* Summary KPI Strip */}
      {isStaffOrAdmin && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white rounded-2xl p-4 border border-blue-200/80 border-t-4 border-t-blue-600 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-800 block">Progress Reports</span>
              <strong className="text-2xl font-black text-slate-900 mt-0.5 block">{feedbacks.length}</strong>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-emerald-200/80 border-t-4 border-t-emerald-600 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 block">Published Reports</span>
              <strong className="text-2xl font-black text-slate-900 mt-0.5 block">{publishedReportsCount}</strong>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-indigo-200/80 border-t-4 border-t-indigo-600 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-800 block">Draft Reports</span>
              <strong className="text-2xl font-black text-slate-900 mt-0.5 block">{draftReportsCount}</strong>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <Edit3 className="w-5 h-5" />
            </div>
          </div>
          <div
            onClick={() => setActiveTab('parent_inquiries')}
            className="bg-white rounded-2xl p-4 border border-amber-200/80 border-t-4 border-t-amber-500 shadow-sm flex items-center justify-between cursor-pointer hover:shadow-md transition"
          >
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 block">Parent Inquiries</span>
              <strong className="text-2xl font-black text-slate-900 mt-0.5 block">
                {parentFeedbacks.length}
                {openParentFeedbackCount > 0 && (
                  <span className="text-xs font-bold text-amber-700 ml-1.5">({openParentFeedbackCount} open)</span>
                )}
              </strong>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
          </div>
        </div>
      )}

      {/* Student/Parent Summary KPI Strip */}
      {!isStaffOrAdmin && activeTab === 'progress' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-white rounded-2xl p-4 border border-violet-200/80 border-t-4 border-t-violet-600 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-violet-800 block">Progress Reports</span>
              <strong className="text-2xl font-black text-slate-900 mt-0.5 block">{feedbacks.length}</strong>
            </div>
            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-amber-200/80 border-t-4 border-t-amber-500 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 block">Latest Rating</span>
              <strong className="text-2xl font-black text-slate-900 mt-0.5 block">
                {feedbacks[0]?.rating ? `${feedbacks[0].rating} / 5` : '—'}
              </strong>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Star className="w-5 h-5 fill-current" />
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-emerald-200/80 border-t-4 border-t-emerald-600 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 block">Latest Test Avg</span>
              <strong className="text-2xl font-black text-slate-900 mt-0.5 block">
                {feedbacks[0]?.examAverage !== null && feedbacks[0]?.examAverage !== undefined
                  ? `${Number(feedbacks[0].examAverage)}%`
                  : '—'}
              </strong>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </div>
        </div>
      )}

      {/* Primary Sub-Tabs */}
      <div className="bg-white border border-blue-100 rounded-2xl p-1.5 shadow-sm flex items-center gap-1.5 overflow-x-auto">
        <button
          onClick={() => setActiveTab('progress')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'progress'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
              : 'text-slate-700 hover:text-blue-700 hover:bg-blue-50/70'
          }`}
        >
          <Sparkles className="w-4 h-4" /> Academic Progress Reports
          {feedbacks.length > 0 && (
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === 'progress' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'
            }`}>
              {feedbacks.length}
            </span>
          )}
        </button>

        {isStaffOrAdmin && (
          <button
            onClick={() => {
              if (activeTab !== 'log-report') {
                resetFeedbackForm();
              }
              setActiveTab('log-report');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'log-report'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-blue-700 hover:bg-blue-50/70'
            }`}
          >
            <Plus className="w-4 h-4" /> {editingFeedbackId ? 'Edit Progress Report' : 'Log Academic Report'}
          </button>
        )}
        {isStaffOrAdmin && (
          <button
            onClick={() => setActiveTab('parent_inquiries')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'parent_inquiries'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-blue-700 hover:bg-blue-50/70'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Parent Feedback &amp; Inquiries
            {parentFeedbacks.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'parent_inquiries'
                  ? 'bg-white/20 text-white'
                  : openParentFeedbackCount > 0
                  ? 'bg-amber-100 text-amber-800 border border-amber-200'
                  : 'bg-slate-100 text-slate-700'
              }`}>
                {parentFeedbacks.length}
              </span>
            )}
          </button>
        )}
        {isParent && (
          <button
            onClick={() => setActiveTab('inquiries')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'inquiries'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-blue-700 hover:bg-blue-50/70'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Private Parent Inquiries
            {reviews.length > 0 && (
              <span className="px-1.5 py-0.5 bg-amber-100 text-amber-900 rounded-full text-[10px] font-extrabold">
                {reviews.length}
              </span>
            )}
          </button>
        )}
      </div>

      {/* ERROR STATE WITH RETRY */}
      {error && (
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
            <div>
              <p className="font-bold text-sm">Failed to Load Progress & Reviews</p>
              <p className="text-rose-700">{error}</p>
            </div>
          </div>
          <button
            onClick={loadData}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl font-bold text-xs shadow-sm transition-all flex-shrink-0"
          >
            <RotateCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* TAB 1: ACADEMIC PROGRESS REPORTS */}
      {activeTab === 'progress' && (
        <div className="space-y-4">
          {/* Filters Bar (Student) */}
          {isStudent && (
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--role-primary)]">
                <Filter className="w-3.5 h-3.5" /> Filters:
              </div>

              {/* Period Type Filter */}
              <select
                value={selectedPeriodFilter}
                onChange={(e) => setSelectedPeriodFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-medium focus:ring-1 focus:ring-slate-400"
              >
                <option value="ALL">All Periods</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="TERM">Term / Midterm</option>
                <option value="ANNUAL">Annual</option>
              </select>

              {/* Search Bar */}
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search evaluations or remarks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadData()}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:ring-1 focus:ring-slate-400"
                />
              </div>

              {(selectedPeriodFilter !== 'ALL' || searchQuery) && (
                <button
                  onClick={() => {
                    setSelectedPeriodFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="text-xs text-slate-400 hover:text-slate-900 underline font-medium"
                >
                  Reset
                </button>
              )}
            </div>
          )}

          {/* Filters Bar (Staff & Admin) */}
          {isStaffOrAdmin && (
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--role-primary)]">
                <Filter className="w-3.5 h-3.5" /> Filters:
              </div>

              {/* Batch Filter */}
              <select
                value={selectedBatchFilter}
                onChange={(e) => setSelectedBatchFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-medium focus:ring-1 focus:ring-slate-400"
              >
                <option value="">All Assigned Batches</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              {/* Subject Filter */}
              <select
                value={selectedSubjectFilter}
                onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-medium focus:ring-1 focus:ring-slate-400"
              >
                <option value="">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              {/* Status Filter */}
              <select
                value={selectedStatusFilter}
                onChange={(e) => setSelectedStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-medium focus:ring-1 focus:ring-slate-400"
              >
                <option value="ALL">All Statuses</option>
                <option value="PUBLISHED">Published Only</option>
                <option value="DRAFT">Drafts Only</option>
              </select>

              {/* Period Type Filter */}
              <select
                value={selectedPeriodFilter}
                onChange={(e) => setSelectedPeriodFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-medium focus:ring-1 focus:ring-slate-400"
              >
                <option value="ALL">All Periods</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="TERM">Term / Midterm</option>
                <option value="ANNUAL">Annual</option>
              </select>

              {/* Search Bar */}
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search student or remarks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadData()}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:ring-1 focus:ring-slate-400"
                />
              </div>

              {(selectedBatchFilter || selectedSubjectFilter || selectedStatusFilter !== 'ALL' || selectedPeriodFilter !== 'ALL' || searchQuery) && (
                <button
                  onClick={() => {
                    setSelectedBatchFilter('');
                    setSelectedSubjectFilter('');
                    setSelectedStatusFilter('ALL');
                    setSelectedPeriodFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="text-xs text-slate-400 hover:text-slate-900 underline font-medium"
                >
                  Reset
                </button>
              )}
            </div>
          )}

          {/* LOADING STATE */}
          {loading ? (
            <div className="p-16 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-3">
              <div className="w-6 h-6 rounded-full bg-slate-500 animate-ping" />
              <span className="font-bold text-[var(--role-primary)]">Loading academic progress reports...</span>
            </div>
          ) : filteredFeedbacks.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 text-slate-400 text-xs shadow-sm space-y-3">
              <Sparkles className="w-8 h-8 text-slate-400 mx-auto opacity-40" />
              <h3 className="font-bold text-slate-900 text-sm">No Progress Reports Found</h3>
              <p className="max-w-md mx-auto text-slate-500">
                {isStaffOrAdmin
                  ? 'No academic progress reports match the selected filters. Click "Log Progress Report" to draft an evaluation.'
                  : 'No published progress reports are available for your account at this time.'}
              </p>
            </div>
          ) : (
            <div className={`grid grid-cols-1 gap-5 ${filteredFeedbacks.length === 1 ? 'max-w-5xl' : 'lg:grid-cols-2'}`}>
              {filteredFeedbacks.map((fb) => {
                const studentName = fb.student ? `${fb.student.firstName} ${fb.student.lastName}` : 'Enrolled Student';
                const attPct = fb.attendanceRate !== null ? Number(fb.attendanceRate) : null;
                const hwPct = fb.homeworkRate !== null ? Number(fb.homeworkRate) : null;
                const exPct = fb.examAverage !== null ? Number(fb.examAverage) : null;

                return (
                <div
                  key={fb.id}
                  className="rounded-2xl bg-white border border-blue-200/80 shadow-sm hover:shadow-lg transition-all overflow-hidden flex flex-col justify-between"
                >
                  {/* Official Dossier Dark Header */}
                  <div className={`px-5 py-4 bg-gradient-to-r ${theme.darkBgGradient} text-white flex items-start justify-between gap-3`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 text-white font-black text-base flex items-center justify-center shrink-0">
                        {studentName[0]?.toUpperCase() || 'S'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-white/15 text-sky-200 border border-white/20">
                            {fb.periodType || 'TERM'} &bull; {fb.termName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                              fb.isPublished
                                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
                                : 'bg-amber-500/20 text-amber-200 border-amber-400/30'
                            }`}
                          >
                            {fb.isPublished ? 'Published' : 'Draft'}
                          </span>
                        </div>
                        <h3 className="font-black text-white text-base mt-1 truncate">
                          {studentName}
                          {fb.student?.admissionNumber && (
                            <span className="font-mono text-xs text-sky-200 font-bold ml-2">
                              ({fb.student.admissionNumber})
                            </span>
                          )}
                        </h3>
                        <p className="text-xs text-slate-200/90 mt-0.5 truncate">
                          Batch: <strong className="text-white">{fb.batch?.name}</strong>
                          {fb.subject && <> &bull; Subject: <strong className="text-sky-200">{fb.subject.name}</strong></>}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-amber-200 bg-amber-500/20 px-3 py-1.5 rounded-xl border border-amber-400/30 text-xs font-black shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{fb.rating || 5}/5</span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 space-y-4 flex-1">
                    {/* 3 Performance Gauges */}
                    {(attPct !== null || hwPct !== null || exPct !== null) && (
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: 'Attendance', val: attPct, bar: 'bg-blue-600', bg: 'bg-blue-50/70 border-blue-100' },
                          { label: 'Homework', val: hwPct, bar: 'bg-indigo-600', bg: 'bg-indigo-50/70 border-indigo-100' },
                          { label: 'Test Average', val: exPct, bar: 'bg-emerald-600', bg: 'bg-emerald-50/70 border-emerald-100' },
                        ].map((m) => (
                          <div key={m.label} className={`p-3 rounded-xl border ${m.bg} space-y-1.5`}>
                            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
                              <span>{m.label}</span>
                              <span className="text-xs font-black text-slate-900">{m.val !== null ? `${m.val}%` : 'N/A'}</span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-white/90 border border-slate-200/70 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${m.bar}`}
                                style={{ width: `${m.val !== null ? Math.min(100, Math.max(4, m.val)) : 0}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 2-Column Observation Split */}
                    <div className={`grid grid-cols-1 ${filteredFeedbacks.length === 1 ? 'md:grid-cols-2' : ''} gap-3.5`}>
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 border-l-4 border-l-indigo-600 flex flex-col justify-center">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 mb-1 block">
                          Faculty Observation
                        </span>
                        <p className="text-xs font-medium text-slate-900 leading-relaxed">
                          "{fb.remarks}"
                        </p>
                      </div>

                      <div className="space-y-2 text-xs">
                        {fb.strengths && (
                          <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-emerald-950 flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <div>
                              <strong className="block text-[10px] uppercase font-extrabold text-emerald-800">Key Strengths</strong>
                              <span>{fb.strengths}</span>
                            </div>
                          </div>
                        )}
                        {fb.improvements && (
                          <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-950 flex items-start gap-2">
                            <TrendingUp className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <div>
                              <strong className="block text-[10px] uppercase font-extrabold text-amber-800">Growth Areas</strong>
                              <span>{fb.improvements}</span>
                            </div>
                          </div>
                        )}
                        {fb.recommendations && (
                          <div className="p-2.5 rounded-xl bg-sky-50/80 border border-sky-200 text-sky-950 flex items-start gap-2">
                            <Sparkles className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                            <div>
                              <strong className="block text-[10px] uppercase font-extrabold text-sky-800">Recommended Actions</strong>
                              <span>{fb.recommendations}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Transcript Footer */}
                  <div className="px-5 py-3 bg-slate-50 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 font-medium">
                    <span>
                      Assessed By: <strong className="text-slate-900">{fb.staff?.fullName || 'Assigned Staff'}</strong> &bull;{' '}
                      {new Date(fb.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handlePrintReport(fb)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-[11px] transition cursor-pointer"
                        title="Print / Save Report Card"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print</span>
                      </button>

                      {/* Staff Actions */}
                      {isStaffOrAdmin && (
                        <>
                          {!fb.isPublished && (
                            <button
                              onClick={() => handleDirectPublish(fb.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-xs transition-all cursor-pointer"
                            >
                              Publish Now
                            </button>
                          )}
                          <button
                            onClick={() => handleEditReport(fb)}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition cursor-pointer"
                            title="Edit Report"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteFeedback(fb.id)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition cursor-pointer"
                            title="Delete Report"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab: Parent Feedback & Inquiries */}
      {activeTab === 'parent_inquiries' && (() => {
        const filteredParentFeedbacks = parentFeedbacks.filter((fb) => {
          if (!feedbackSearch.trim()) return true;
          const q = feedbackSearch.toLowerCase();
          return (
            fb.parent?.user?.fullName?.toLowerCase().includes(q) ||
            fb.parent?.user?.phone?.toLowerCase().includes(q) ||
            fb.parent?.user?.email?.toLowerCase().includes(q) ||
            fb.student?.firstName?.toLowerCase().includes(q) ||
            fb.student?.lastName?.toLowerCase().includes(q) ||
            fb.student?.admissionNumber?.toLowerCase().includes(q) ||
            fb.feedbackText?.toLowerCase().includes(q) ||
            fb.category?.toLowerCase().includes(q)
          );
        });

        return (
        <div className="space-y-5">
          {/* Filters & Search Bar */}
          <div className="bg-white p-4 rounded-2xl border border-blue-100 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 mr-1">
                <Filter className="w-3.5 h-3.5 text-blue-600" /> Status:
              </span>
              {(['ALL', 'OPEN', 'RESPONDED', 'RESOLVED'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setFeedbackFilterStatus(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    feedbackFilterStatus === st
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {st === 'ALL' ? 'All Feedback' : st === 'OPEN' ? 'Open / Pending' : st}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-blue-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search parent, phone, student..."
                  value={feedbackSearch}
                  onChange={(e) => setFeedbackSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 focus:bg-white border border-slate-300 text-xs font-medium text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <select
                value={feedbackFilterCategory}
                onChange={(e) => setFeedbackFilterCategory(e.target.value)}
                className="bg-slate-50 border border-slate-300 text-slate-900 text-xs font-bold rounded-xl px-3 py-1.5 focus:outline-none focus:border-blue-500"
              >
                <option value="ALL">All Categories</option>
                <option value="Academic Progress">Academic Progress</option>
                <option value="Teaching Method">Teaching Method</option>
                <option value="Attendance">Attendance</option>
                <option value="Student Behaviour">Student Behaviour</option>
                <option value="Homework">Homework</option>
                <option value="General Feedback">General Feedback</option>
              </select>
            </div>
          </div>

          {/* Feedback List */}
          {loading ? (
            <div className="p-12 text-center text-slate-600 font-medium text-sm">Loading parent feedback &amp; inquiries...</div>
          ) : filteredParentFeedbacks.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white border border-blue-100 text-slate-700 text-sm shadow-sm space-y-2">
              <MessageSquare className="w-8 h-8 mx-auto text-blue-400" />
              <p className="font-bold text-slate-900">No parent feedback found</p>
              <p className="text-xs text-slate-600">Try adjusting your status, category, or search filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredParentFeedbacks.map((fb) => {
                const parentRel = fb.parent?.studentRelations?.find((r: any) => r.studentId === fb.student?.id) || fb.parent?.studentRelations?.[0];
                const studentBatch = fb.student?.enrollments?.[0]?.batch;
                const parentName = fb.parent?.user?.fullName || 'Parent';

                return (
                <div
                  key={fb.id}
                  className="bg-white border border-blue-200/80 rounded-2xl shadow-sm hover:shadow-lg transition-all overflow-hidden flex flex-col lg:flex-row"
                >
                  {/* Left: Ticket Meta & Linked Student Rail */}
                  <div className="lg:w-64 bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-4 shrink-0">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200">
                          {fb.category}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                            fb.status === 'RESOLVED'
                              ? 'bg-slate-200 text-slate-800 border-slate-300'
                              : fb.status === 'RESPONDED'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                          }`}
                        >
                          {fb.status === 'OPEN' ? 'Awaiting Response' : fb.status}
                        </span>
                      </div>

                      {fb.staff?.fullName && (
                        <div className="text-[11px] font-bold text-violet-800 bg-violet-50 border border-violet-200 px-2.5 py-1 rounded-lg inline-block">
                          Assigned: {fb.staff.fullName}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                        <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>
                          {new Intl.DateTimeFormat('en-IN', {
                            timeZone: 'Asia/Kolkata',
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          }).format(new Date(fb.createdAt))}
                        </span>
                      </div>
                    </div>

                    {/* Linked Student Box */}
                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                        Regarding Student
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <GraduationCap className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span className="text-xs font-extrabold text-slate-900">
                          {fb.student?.firstName} {fb.student?.lastName}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        {fb.student?.admissionNumber && (
                          <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                            {fb.student.admissionNumber}
                          </span>
                        )}
                        <span className="font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                          {studentBatch?.name || 'Enrolled'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Parent Thread & Faculty Response */}
                  <div className="flex-1 p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-3.5">
                      {/* Parent Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-white font-extrabold text-sm flex items-center justify-center shadow-xs shrink-0">
                            {parentName[0]?.toUpperCase() || 'P'}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-extrabold text-slate-900">{parentName}</span>
                              {parentRel?.relation && (
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                                  {parentRel.relation}
                                </span>
                              )}
                              {parentRel?.isPrimaryContact && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Primary Contact
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-700 mt-0.5">
                              {fb.parent?.user?.phone && (
                                <a href={`tel:${fb.parent.user.phone}`} className="inline-flex items-center gap-1 text-blue-700 hover:underline font-mono font-bold">
                                  <Phone className="w-3 h-3" /> {fb.parent.user.phone}
                                </a>
                              )}
                              {fb.parent?.user?.email && (
                                <a href={`mailto:${fb.parent.user.email}`} className="inline-flex items-center gap-1 text-slate-700 hover:text-blue-700 hover:underline">
                                  <Mail className="w-3 h-3 text-slate-500" /> {fb.parent.user.email}
                                </a>
                              )}
                              {fb.parent?.occupation && (
                                <span className="inline-flex items-center gap-1 text-slate-600">
                                  <Briefcase className="w-3 h-3 text-slate-500" /> {fb.parent.occupation}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Parent Message Bubble */}
                      <div className="p-4 rounded-2xl rounded-tl-none bg-amber-50/60 border border-amber-200/80 text-sm font-medium text-slate-900 leading-relaxed">
                        "{fb.feedbackText}"
                      </div>

                      {/* Faculty Response Bubble */}
                      {fb.teacherResponse && (
                        <div className="ml-4 sm:ml-8 p-4 rounded-2xl rounded-tr-none bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-900">
                            <span className="flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                              Faculty Response {fb.respondedBy?.fullName ? `(${fb.respondedBy.fullName})` : ''}
                            </span>
                            {fb.respondedAt && (
                              <span className="text-[11px] font-semibold text-emerald-800">
                                {new Intl.DateTimeFormat('en-IN', {
                                  timeZone: 'Asia/Kolkata',
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                }).format(new Date(fb.respondedAt))}
                              </span>
                            )}
                          </div>
                          <p className="leading-relaxed font-medium">{fb.teacherResponse}</p>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    {isStaffOrAdmin && (
                      <div className="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => handleStartDirectChatWithParent(fb)}
                          disabled={startingParentChatId === fb.id || !fb.parent?.user?.id}
                          className="px-3.5 py-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-bold text-blue-700 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{startingParentChatId === fb.id ? 'Opening...' : 'Direct Chat with Parent'}</span>
                        </button>

                        <div className="flex flex-wrap items-center gap-2">
                          {fb.status !== 'RESOLVED' && (
                            <button
                              onClick={() => handleStaffUpdateStatus(fb.id, 'RESOLVED')}
                              className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-all cursor-pointer"
                            >
                              Mark as Resolved
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setRespondingFeedback(fb);
                              setStaffResponseText(fb.teacherResponse || '');
                              setStaffResponseStatus(fb.status === 'RESOLVED' ? 'RESOLVED' : 'RESPONDED');
                            }}
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            {fb.teacherResponse ? 'Update Response' : 'Reply to Parent'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
        );
      })()}

      {/* Response Modal for Parent Feedback */}
      {respondingFeedback && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-slate-50 rounded-2xl max-w-lg w-full overflow-hidden border border-slate-200 shadow-2xl text-slate-900">
            <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} border-b border-white/10 text-white flex items-center justify-between`}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-sky-300">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <h3 className="text-base font-extrabold text-white">Respond to Parent Feedback</h3>
              </div>
              <button
                onClick={() => setRespondingFeedback(null)}
                className="p-1.5 rounded-xl text-slate-200 hover:text-white bg-white/5 hover:bg-white/15 border border-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-700 font-bold">
                  <span>Student: {respondingFeedback.student?.firstName} {respondingFeedback.student?.lastName}</span>
                  <span className="text-blue-700">{respondingFeedback.category}</span>
                </div>
                <p className="italic text-slate-800 font-medium">"{respondingFeedback.feedbackText}"</p>
              </div>

              <form id="parent-feedback-reply-form" onSubmit={handleStaffSubmitResponse} className="space-y-3 bg-white p-4 rounded-xl border border-slate-200">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-600 mr-1">Quick Replies:</span>
                  {[
                    'Thank you for your feedback. We will review this with the concerned faculty and share an update.',
                    'We have noted your concern and scheduled extra attention during class.',
                    'Issue reviewed and resolved. Please reach out if you need further assistance.',
                  ].map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setStaffResponseText(tpl)}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold transition cursor-pointer"
                    >
                      {idx === 0 ? 'Acknowledge & Review' : idx === 1 ? 'Extra Attention' : 'Resolved'}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">Your Response *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Provide detailed feedback or resolution actions for the parent..."
                    value={staffResponseText}
                    onChange={(e) => setStaffResponseText(e.target.value)}
                    className="w-full bg-slate-50 focus:bg-white border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <label className="text-xs text-slate-700 font-bold">Update Status:</label>
                  <select
                    value={staffResponseStatus}
                    onChange={(e) => setStaffResponseStatus(e.target.value as any)}
                    className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900"
                  >
                    <option value="RESPONDED">Responded</option>
                    <option value="RESOLVED">Resolved</option>
                  </select>
                </div>
              </form>
            </div>

            <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRespondingFeedback(null)}
                className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="parent-feedback-reply-form"
                disabled={submittingStaffResponse}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submittingStaffResponse ? 'Saving...' : 'Submit Response'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* TAB 2: PRIVATE PARENT INQUIRIES */}
      {!isStudent && activeTab === 'inquiries' && (
        <div className="space-y-6">
          {/* Parent Submission Card */}
          {isParent && (
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-slate-500" /> Send Private Feedback to Faculty
              </h2>
              <p className="text-xs text-slate-500">
                Messages submitted here are strictly confidential and shared only with authorized teaching staff and administrators.
              </p>

              <form onSubmit={handleSubmitInquiry} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--role-primary)] mb-1">Select Child *</label>
                    <select
                      required
                      value={selectedChildId}
                      onChange={(e) => setSelectedChildId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-1 focus:ring-slate-400"
                    >
                      <option value="">Select Child</option>
                      {myChildren.map((c) => (
                        <option key={c.student.id} value={c.student.id}>
                          {c.student.firstName} {c.student.lastName} ({c.student.admissionNumber})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--role-primary)] mb-1">Category *</label>
                    <select
                      value={inquiryCategory}
                      onChange={(e) => setInquiryCategory(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-1 focus:ring-slate-400"
                    >
                      <option value="ACADEMIC">Academic Progress</option>
                      <option value="SCHEDULE">Class Timetable</option>
                      <option value="FACILITIES">Tuition Center Facilities</option>
                      <option value="BEHAVIOR">Student Behavior / Attendance</option>
                      <option value="BILLING">Fee & Finances</option>
                      <option value="GENERAL">General Feedback</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--role-primary)] mb-1">Subject / Topic *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mathematics problem sheet help"
                      value={inquirySubject}
                      onChange={(e) => setInquirySubject(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-1 focus:ring-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--role-primary)] mb-1">Message Details *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Provide details regarding your query or observation..."
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:ring-1 focus:ring-slate-400"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingInquiry}
                    className="flex items-center gap-1.5 px-5 py-2.5 bg-[var(--role-primary)] hover:bg-[var(--role-hover)] text-white rounded-xl text-xs font-bold shadow-sm transition-all disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submittingInquiry ? 'Sending...' : 'Send Private Inquiry'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Inquiries List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {isParent ? 'Your Feedback & Responses' : 'Parent Inquiries Feed'} ({filteredInquiries.length})
              </h3>

              {isStaffOrAdmin && (
                <div className="flex items-center gap-2">
                  <select
                    value={inquiryStatusFilter}
                    onChange={(e) => setInquiryStatusFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1 text-xs text-slate-900"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="NEW">New Inquiries</option>
                    <option value="REPLIED">Replied</option>
                    <option value="RESOLVED">Resolved</option>
                  </select>
                </div>
              )}
            </div>

            {loading ? (
              <div className="p-12 text-center text-xs text-slate-400">Loading inquiries...</div>
            ) : filteredInquiries.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 text-xs text-slate-400">
                No private parent feedback records found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredInquiries.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/40 text-[var(--role-primary)]">
                            {rev.category || 'GENERAL'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${rev.status === 'NEW'
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : rev.status === 'RESOLVED'
                                  ? 'bg-sky-100 text-sky-900 border border-sky-300'
                                  : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              }`}
                          >
                            {rev.status}
                          </span>
                        </div>
                        <h4 className="font-extrabold text-slate-900 text-sm mt-1.5">{rev.subject}</h4>
                        <span className="text-[11px] text-slate-500">
                          From: <strong>{rev.parent?.user?.fullName || 'Parent'}</strong>
                          {rev.student && (
                            <> &bull; Regarding: <strong>{rev.student.firstName} {rev.student.lastName}</strong></>
                          )}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">{new Date(rev.createdAt).toLocaleDateString()}</span>
                    </div>

                    <p className="text-xs text-slate-900 bg-slate-50 p-3 rounded-2xl border border-slate-200 leading-relaxed">
                      "{rev.reviewText}"
                    </p>

                    {/* Reply Section */}
                    {rev.replyText && (
                      <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-1">
                        <strong className="text-[10px] uppercase font-bold text-emerald-900 block flex items-center gap-1">
                          <CheckCircle className="w-3 h-3 text-emerald-700" /> Faculty Response:
                        </strong>
                        <p className="text-emerald-950 leading-relaxed">{rev.replyText}</p>
                        {rev.repliedAt && (
                          <span className="text-[10px] text-emerald-700 block text-right">
                            {new Date(rev.repliedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Staff Reply Controls */}
                    {isStaffOrAdmin && replyingReviewId !== rev.id && (
                      <div className="pt-1 flex justify-end">
                        <button
                          onClick={() => {
                            setReplyingReviewId(rev.id);
markNotificationEntityAsRead('PROGRESS_REPORT', rev.id);
                            setReplyText(rev.replyText || '');
                          }}
                          className="flex items-center gap-1 text-xs text-[var(--role-primary)] hover:underline font-bold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {rev.replyText ? 'Edit Response' : 'Reply to Parent'}
                        </button>
                      </div>
                    )}

                    {isStaffOrAdmin && replyingReviewId === rev.id && (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <textarea
                          rows={2}
                          placeholder="Type faculty response..."
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:ring-1 focus:ring-slate-400"
                        />
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-xs">
                            <label className="text-[11px] text-slate-500 font-semibold">Mark as:</label>
                            <select
                              value={replyStatus}
                              onChange={(e) => setReplyStatus(e.target.value as any)}
                              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-0.5 text-xs"
                            >
                              <option value="REPLIED">Replied</option>
                              <option value="RESOLVED">Resolved</option>
                            </select>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setReplyingReviewId(null)}
                              className="px-2.5 py-1 text-xs text-slate-400"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleSendReply(rev.id)}
                              disabled={submittingReply}
                              className="px-3.5 py-1 bg-[var(--role-primary)] hover:bg-[var(--role-hover)] text-white rounded-lg text-xs font-bold"
                            >
                              {submittingReply ? 'Sending...' : 'Submit Reply'}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LOG / EDIT ACADEMIC PROGRESS REPORT (FACULTY EVALUATION STUDIO) */}
      {isStaffOrAdmin && activeTab === 'log-report' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-md overflow-hidden">
          {/* Dark Executive Composer Banner */}
          <div className={`px-6 py-5 bg-gradient-to-r ${theme.darkBgGradient} text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4`}>
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center shrink-0 shadow-inner">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-white/15 text-blue-100 border border-white/15">
                    Evaluation Studio
                  </span>
                  {editingFeedbackId && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-amber-400/25 text-amber-200 border border-amber-300/30">
                      Editing Mode
                    </span>
                  )}
                  <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                    {editingFeedbackId ? 'Edit Academic Progress Report' : 'Log Academic Progress Report'}
                  </h2>
                </div>
                <p className="text-xs text-slate-200/90 mt-0.5">
                  {(() => {
                    const selectedStudent = batchStudents.find((st) => st.id === formStudentId);
                    if (selectedStudent) {
                      return `Drafting ${formPeriodType.toLowerCase()} evaluation for ${selectedStudent.firstName} ${selectedStudent.lastName} (${selectedStudent.admissionNumber})`;
                    }
                    return 'Select a batch & student to load live telemetry and compose an official progress dossier.';
                  })()}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
              {/* Interactive Star Rating Selector in Banner */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-200">Rating</span>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFormRating(star)}
                      title={`${star} Star${star > 1 ? 's' : ''}`}
                      className="p-0.5 transition-transform hover:scale-110 cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= formRating
                            ? 'text-amber-300 fill-amber-300'
                            : 'text-white/30'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-extrabold text-amber-200 ml-0.5">{formRating}/5</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  resetFeedbackForm();
                  setActiveTab('progress');
                }}
                className="px-3.5 py-2 text-xs font-bold text-white bg-white/15 hover:bg-white/25 rounded-xl transition border border-white/20 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Reports
              </button>
            </div>
          </div>

          {/* Asymmetric Studio Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* LEFT RAIL: Target Context, Live Telemetry HUD & Term Window */}
            <div className="lg:col-span-4 bg-slate-50/80 border-b lg:border-b-0 lg:border-r border-slate-200 p-5 space-y-5">
              {/* Step 1: Student & Scope */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center">1</span>
                    Student &amp; Scope
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Batch *</label>
                  <select
                    required
                    disabled={!!editingFeedbackId}
                    value={formBatchId}
                    onChange={(e) => handleBatchChange(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none disabled:opacity-60"
                  >
                    <option value="">Select Batch</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Student * {loadingBatchStudents && <span className="font-normal text-[10px] text-indigo-600">(Loading...)</span>}
                  </label>
                  <select
                    required
                    disabled={!!editingFeedbackId || !formBatchId}
                    value={formStudentId}
                    onChange={(e) => setFormStudentId(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none disabled:opacity-60"
                  >
                    <option value="">Select Student</option>
                    {batchStudents.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.firstName} {st.lastName} ({st.admissionNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Subject Focus (Optional)</label>
                  <select
                    disabled={!formBatchId}
                    value={formSubjectId}
                    onChange={(e) => setFormSubjectId(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none disabled:opacity-60"
                  >
                    <option value="">All / Batch-wide</option>
                    {modalAvailableSubjects.map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.code ? `(${s.code})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dark Telemetry HUD */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-200 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-300" /> Live Telemetry
                  </h3>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-slate-200">
                    Auto-synced
                  </span>
                </div>

                {loadingMetrics ? (
                  <div className="py-4 text-center text-xs font-semibold text-indigo-200">
                    Loading performance metrics...
                  </div>
                ) : metricsPreview ? (
                  <div className="space-y-2.5">
                    {[
                      {
                        label: 'Attendance',
                        rate: metricsPreview.attendance.attendanceRate,
                        sub: `${metricsPreview.attendance.presentCount}/${metricsPreview.attendance.totalSessions} sessions`,
                        barClass: 'bg-emerald-400',
                      },
                      {
                        label: 'Homework',
                        rate: metricsPreview.homework.homeworkRate,
                        sub: `${metricsPreview.homework.completedCount}/${metricsPreview.homework.totalAssigned} tasks`,
                        barClass: 'bg-sky-400',
                      },
                      {
                        label: 'Exams Avg',
                        rate: metricsPreview.exams.examAverage,
                        sub: `${metricsPreview.exams.passedCount}/${metricsPreview.exams.totalExams} passed`,
                        barClass: 'bg-amber-400',
                      },
                    ].map((m) => (
                      <div key={m.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-200">{m.label}</span>
                          <span className="font-extrabold text-white">
                            {m.rate !== null ? `${m.rate}%` : 'N/A'}{' '}
                            <span className="text-[10px] font-normal text-slate-400">({m.sub})</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${m.barClass} transition-all duration-500`}
                            style={{ width: `${Math.min(100, Math.max(0, m.rate ?? 0))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] font-medium text-slate-300 py-3 text-center rounded-xl border border-dashed border-white/15 bg-white/5 px-3">
                    Select a student above to inspect attendance, homework &amp; exam averages.
                  </p>
                )}
              </div>

              {/* Step 2: Evaluation Period & Dates */}
              <div className="space-y-3 pt-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center">2</span>
                  Term &amp; Window
                </span>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Report Title / Term *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Quarter 1 Progress Review"
                    value={formTermName}
                    onChange={(e) => setFormTermName(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">Evaluation Cycle</label>
                  <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/70">
                    {[
                      { value: 'WEEKLY', label: 'Weekly' },
                      { value: 'MONTHLY', label: 'Monthly' },
                      { value: 'TERM', label: 'Term' },
                      { value: 'ANNUAL', label: 'Annual' },
                    ].map((cycle) => (
                      <button
                        key={cycle.value}
                        type="button"
                        onClick={() => setFormPeriodType(cycle.value as any)}
                        className={`py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          formPeriodType === cycle.value
                            ? 'bg-white text-indigo-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {cycle.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Start Date (Optional)</label>
                    <input
                      type="date"
                      value={formStartDate}
                      onChange={(e) => setFormStartDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">End Date (Optional)</label>
                    <input
                      type="date"
                      value={formEndDate}
                      onChange={(e) => setFormEndDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT CANVAS: Editorial Observation Sheet & 3-Pillar Rubric */}
            <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between space-y-5 bg-white">
              <div className="space-y-5">
                {/* Quick-Fill Tone Presets Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center">3</span>
                    Faculty Observations &amp; Rubric
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">Quick Fill:</span>
                    {[
                      {
                        label: 'Excellent',
                        chipClass: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200',
                        remarks: 'Shows strong conceptual understanding, consistent class participation, and timely homework submission.',
                        strengths: 'Quick problem solving, neat presentation, active participation',
                        improvements: 'Challenge with higher-order application problems',
                        actions: 'Continue regular practice and attempt weekly bonus worksheets',
                      },
                      {
                        label: 'Consistent',
                        chipClass: 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200',
                        remarks: 'Steady academic progress with good effort in class. Continues to improve accuracy in tests.',
                        strengths: 'Regular attendance and attentive during lectures',
                        improvements: 'Speed and time management during timed tests',
                        actions: 'Practice 20 minutes daily revision and review solved examples',
                      },
                      {
                        label: 'Needs Support',
                        chipClass: 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200',
                        remarks: 'Requires additional focus on core fundamentals and regular revision to improve test scores.',
                        strengths: 'Willingness to ask questions when guided',
                        improvements: 'Concept retention and homework consistency',
                        actions: 'Attend Friday doubt-clearing sessions and complete daily practice sheets',
                      },
                    ].map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => {
                          setFormRemarks(tpl.remarks);
                          setFormStrengths(tpl.strengths);
                          setFormImprovements(tpl.improvements);
                          setFormRecommendations(tpl.actions);
                        }}
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-bold transition cursor-pointer ${tpl.chipClass}`}
                      >
                        + {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Editorial Remarks Block */}
                <div className="rounded-2xl border border-slate-200 border-l-4 border-l-indigo-600 bg-slate-50/40 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                      <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                      Teacher Remarks &amp; Observations <span className="text-rose-600">*</span>
                    </label>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {formRemarks.length} chars
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    required
                    placeholder="Write clear observations on comprehension, class participation, homework discipline, and progress..."
                    value={formRemarks}
                    onChange={(e) => setFormRemarks(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none leading-relaxed"
                  />
                </div>

                {/* 3-Pillar Structured Rubric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-1.5">
                    <label className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Key Strengths
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Quick problem solving, neat work"
                      value={formStrengths}
                      onChange={(e) => setFormStrengths(e.target.value)}
                      className="w-full bg-white border border-emerald-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/80 space-y-1.5">
                    <label className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-amber-600" /> Growth Areas
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Needs practice on speed & formulas"
                      value={formImprovements}
                      onChange={(e) => setFormImprovements(e.target.value)}
                      className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-200/80 space-y-1.5">
                  <label className="text-xs font-extrabold text-indigo-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> Recommended Actions for Student / Parent
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 20 minutes daily revision and Friday doubt-clearing"
                    value={formRecommendations}
                    onChange={(e) => setFormRecommendations(e.target.value)}
                    className="w-full bg-white border border-indigo-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Action Footer */}
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    resetFeedbackForm();
                    setActiveTab('progress');
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  Cancel &amp; Discard
                </button>

                <div className="w-full sm:w-auto flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={submittingFeedback}
                    onClick={() => handleSubmitFeedback(false)}
                    className="flex-1 sm:flex-none px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-50 cursor-pointer"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    disabled={submittingFeedback}
                    onClick={() => handleSubmitFeedback(true)}
                    className="flex-1 sm:flex-none px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4 text-emerald-300" />
                    <span>{submittingFeedback ? 'Publishing...' : 'Publish Official Report'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
