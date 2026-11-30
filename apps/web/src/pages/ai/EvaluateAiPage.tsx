import React, { useState, useEffect, useRef, useCallback } from 'react';
import { apiFetch, getAuthToken, getActiveInstituteId } from '../../services/api';
import {
  Sparkles,
  FileCheck,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Download,
  Share2,
  Mic,
  MicOff,
  PenTool,
  Check,
  X,
  Tag,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  BarChart3,
  FileText,
  Users,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Copy,
  ExternalLink,
  BookOpen,
} from 'lucide-react';

type EvaluateTab = 'dashboard' | 'wizard' | 'review' | 'gradebook';

function authUrl(url: string): string {
  const token = getAuthToken();
  const inst = getActiveInstituteId();
  const sep = url.includes('?') ? '&' : '?';
  const params = new URLSearchParams();
  if (token) params.set('token', token);
  if (inst) params.set('instituteId', inst);
  const qs = params.toString();
  return qs ? `${url}${sep}${qs}` : url;
}

export const EvaluateAiPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<EvaluateTab>('dashboard');
  const [health, setHealth] = useState<any>(null);
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Wizard state
  const [wizTitle, setWizTitle] = useState('');
  const [wizBoard, setWizBoard] = useState('CBSE');
  const [wizClass, setWizClass] = useState('Class 10');
  const [wizSubject, setWizSubject] = useState('Mathematics');
  const [wizPaperLang, setWizPaperLang] = useState('en');
  const [wizReportLang, setWizReportLang] = useState('en');
  const [wizStrictness, setWizStrictness] = useState<'standard' | 'lenient' | 'strict'>('standard');
  const [wizMode, setWizMode] = useState<'single' | 'batch'>('single');
  const [wizStudentName, setWizStudentName] = useState('');
  const [wizRollNo, setWizRollNo] = useState('');
  const [wizClassSection, setWizClassSection] = useState('');
  const [wizBatchAutoEval, setWizBatchAutoEval] = useState(true);
  const [wizInstructions, setWizInstructions] = useState('');
  const [qpFiles, setQpFiles] = useState<File[]>([]);
  const [sheetFiles, setSheetFiles] = useState<File[]>([]);
  const [keyFile, setKeyFile] = useState<File | null>(null);
  const [keyText, setKeyText] = useState('');
  const [progressStep, setProgressStep] = useState<{ pct: number; label: string } | null>(null);

  // Review state
  const [currentEval, setCurrentEval] = useState<any>(null);
  const [currentGradebook, setCurrentGradebook] = useState<any>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [penTool, setPenTool] = useState<'pen' | 'check' | 'cross' | 'tag' | null>(null);
  const [annotations, setAnnotations] = useState<any[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const currentStrokeRef = useRef<{ x: number; y: number }[]>([]);
  const [generalRemarks, setGeneralRemarks] = useState('');
  const [dictatingTarget, setDictatingTarget] = useState<string | null>(null);
  const [shareModal, setShareModal] = useState<any>(null);

  // Gradebook state
  const [gbExamId, setGbExamId] = useState('');
  const [gbSearch, setGbSearch] = useState('');

  const loadInitial = useCallback(async () => {
    try {
      const [h, ex] = await Promise.all([
        apiFetch('/ai/evaluate/health'),
        apiFetch('/ai/evaluate/exams'),
      ]);
      setHealth(h);
      const list = Array.isArray(ex) ? ex : [];
      setExams(list);
      if (list.length > 0 && !gbExamId) {
        setGbExamId(list[0].id);
      }
    } catch (err: any) {
      console.error(err);
    }
  }, [gbExamId]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const loadGradebook = useCallback(async (examId: string) => {
    if (!examId) return;
    setLoading(true);
    try {
      const gb = await apiFetch(`/ai/evaluate/exams/${examId}/gradebook`);
      setCurrentGradebook(gb);
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message || 'Failed to load gradebook' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'gradebook' && gbExamId) {
      loadGradebook(gbExamId);
    }
  }, [activeTab, gbExamId, loadGradebook]);

  const openEvaluation = async (evaluationId: string, examId?: string) => {
    setLoading(true);
    try {
      const ev = await apiFetch(`/ai/evaluate/evaluations/${evaluationId}`);
      setCurrentEval(ev);
      setAnnotations(Array.isArray(ev.annotations) ? ev.annotations : []);
      setGeneralRemarks(ev.teacher_general_remarks || '');
      setPageIdx(0);
      if (examId) {
        setGbExamId(examId);
        const gb = await apiFetch(`/ai/evaluate/exams/${examId}/gradebook`);
        setCurrentGradebook(gb);
      }
      setActiveTab('review');
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message || 'Failed to open evaluation' });
    } finally {
      setLoading(false);
    }
  };

  const handleSampleDemo = async (sampleType: 'cbse_maths' | 'tamil' | 'hindi') => {
    setLoading(true);
    setBanner(null);
    try {
      const res = await apiFetch(`/ai/evaluate/samples/${sampleType}`, { method: 'POST' });
      await loadInitial();
      if (res.evaluation?.id) {
        await openEvaluation(res.evaluation.id, res.exam?.id);
        setBanner({ type: 'success', text: `Sample ${sampleType.toUpperCase()} evaluation loaded!` });
      }
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message || 'Sample demo failed' });
    } finally {
      setLoading(false);
    }
  };

  const moveFile = (list: File[], setList: React.Dispatch<React.SetStateAction<File[]>>, idx: number, dir: -1 | 1) => {
    const next = [...list];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setList(next);
  };

  const handleWizardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qpFiles.length === 0 || sheetFiles.length === 0) {
      setBanner({ type: 'error', text: 'Please upload at least one Question Paper and one Student Answer Sheet.' });
      return;
    }
    setLoading(true);
    setBanner(null);
    try {
      setProgressStep({ pct: 20, label: 'Creating exam blueprint...' });
      const exam = await apiFetch('/ai/evaluate/exams', {
        method: 'POST',
        body: JSON.stringify({
          title: wizTitle || `${wizSubject} Evaluation`,
          board: wizBoard,
          class_name: wizClass,
          subject: wizSubject,
          paper_language: wizPaperLang,
          report_language: wizReportLang,
          strictness: wizStrictness,
          teacher_instructions: wizInstructions || undefined,
        }),
      });

      setProgressStep({ pct: 45, label: 'Extracting question paper & building marking rubric...' });
      const qpForm = new FormData();
      qpForm.append('exam_id', exam.id);
      qpFiles.forEach((f) => qpForm.append('files', f));
      if (keyFile) qpForm.append('answer_key_file', keyFile);
      if (keyText.trim()) qpForm.append('answer_key_text', keyText.trim());

      const token = getAuthToken();
      const inst = getActiveInstituteId();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (inst) headers['x-institute-id'] = inst;

      const qpResp = await fetch('/api/ai/evaluate/papers/question-paper/upload', {
        method: 'POST',
        headers,
        body: qpForm,
      });
      if (!qpResp.ok) throw new Error('Question paper upload failed');

      if (wizMode === 'batch') {
        setProgressStep({ pct: 75, label: 'Processing batch answer sheets...' });
        const bForm = new FormData();
        bForm.append('exam_id', exam.id);
        bForm.append('auto_evaluate', String(wizBatchAutoEval));
        sheetFiles.forEach((f) => bForm.append('files', f));
        const bResp = await fetch('/api/ai/evaluate/papers/batch-upload', {
          method: 'POST',
          headers,
          body: bForm,
        });
        if (!bResp.ok) throw new Error('Batch upload failed');
        setProgressStep({ pct: 100, label: 'Batch complete!' });
        await loadInitial();
        setGbExamId(exam.id);
        setActiveTab('gradebook');
      } else {
        setProgressStep({ pct: 70, label: 'Transcribing student answer sheet...' });
        const sForm = new FormData();
        sForm.append('exam_id', exam.id);
        sForm.append('student_name', wizStudentName || 'Student');
        sForm.append('roll_no', wizRollNo || '101');
        if (wizClassSection) sForm.append('class_section', wizClassSection);
        sheetFiles.forEach((f) => sForm.append('files', f));
        const sResp = await fetch('/api/ai/evaluate/papers/answer-sheet/upload', {
          method: 'POST',
          headers,
          body: sForm,
        });
        if (!sResp.ok) throw new Error('Answer sheet upload failed');
        const sheet = await sResp.json();

        setProgressStep({ pct: 90, label: 'Running 6-step AI rubric evaluation...' });
        const ev = await apiFetch(`/ai/evaluate/evaluations/evaluate/${sheet.id}`, { method: 'POST' });
        setProgressStep({ pct: 100, label: 'Evaluation ready for review!' });
        await loadInitial();
        await openEvaluation(ev.id, exam.id);
      }
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message || 'Evaluation failed' });
    } finally {
      setLoading(false);
      setTimeout(() => setProgressStep(null), 1200);
    }
  };

  // Red Pen Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const pageAnns = annotations.filter((a) => (a.page_index ?? 0) === pageIdx);
    for (const ann of pageAnns) {
      if (ann.type === 'pen' && Array.isArray(ann.points) && ann.points.length > 1) {
        ctx.strokeStyle = ann.color || '#EF4444';
        ctx.lineWidth = ann.stroke_width || 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ann.points.forEach((pt: { x: number; y: number }, i: number) => {
          const px = pt.x * canvas.width;
          const py = pt.y * canvas.height;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      } else if (ann.type === 'checkmark' || ann.type === 'cross' || ann.type === 'score') {
        const px = (ann.x || 0.5) * canvas.width;
        const py = (ann.y || 0.5) * canvas.height;
        ctx.font = 'bold 20px sans-serif';
        ctx.fillStyle = ann.type === 'checkmark' ? '#059669' : '#DC2626';
        const label = ann.type === 'checkmark' ? '✓' : ann.type === 'cross' ? '✗' : ann.text || '+1';
        ctx.fillText(label, px, py);
      }
    }
  }, [annotations, pageIdx, activeTab]);

  const handleCanvasDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!penTool || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    if (penTool === 'pen') {
      isDrawingRef.current = true;
      currentStrokeRef.current = [{ x, y }];
    } else if (penTool === 'check' || penTool === 'cross') {
      setAnnotations((prev) => [...prev, { page_index: pageIdx, type: penTool === 'check' ? 'checkmark' : 'cross', x, y }]);
    } else if (penTool === 'tag') {
      const text = window.prompt('Enter score tag (e.g. +1, +2):', '+1');
      if (text) {
        setAnnotations((prev) => [...prev, { page_index: pageIdx, type: 'score', x, y, text }]);
      }
    }
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || penTool !== 'pen' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    currentStrokeRef.current.push({ x, y });
  };

  const handleCanvasUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (currentStrokeRef.current.length > 1) {
      setAnnotations((prev) => [
        ...prev,
        { page_index: pageIdx, type: 'pen', points: currentStrokeRef.current, color: '#EF4444', stroke_width: 2.5 },
      ]);
    }
    currentStrokeRef.current = [];
  };

  const saveAnnotations = async () => {
    if (!currentEval) return;
    try {
      await apiFetch(`/ai/evaluate/evaluations/${currentEval.id}/annotations`, {
        method: 'PUT',
        body: JSON.stringify({ annotations }),
      });
      setBanner({ type: 'success', text: 'Red pen annotations saved!' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message });
    }
  };

  const handleOverride = async (qNumber: string, marks: number, remarks?: string) => {
    if (!currentEval) return;
    try {
      const updated = await apiFetch(`/ai/evaluate/evaluations/${currentEval.id}/override`, {
        method: 'POST',
        body: JSON.stringify({ q_number: qNumber, override_marks: marks, remarks }),
      });
      setCurrentEval(updated);
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message });
    }
  };

  const handleApprove = async () => {
    if (!currentEval) return;
    setLoading(true);
    try {
      const report = await apiFetch(`/ai/evaluate/evaluations/${currentEval.id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ general_remarks: generalRemarks }),
      });
      setShareModal(report);
      setCurrentEval((prev: any) => ({ ...prev, status: 'APPROVED', teacher_general_remarks: generalRemarks }));
      setBanner({ type: 'success', text: 'Evaluation approved and student report generated!' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceDictation = (targetKey: string, onText: (text: string) => void) => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setBanner({ type: 'error', text: 'Voice dictation is not supported in this browser.' });
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    setDictatingTarget(targetKey);
    rec.onresult = (ev: any) => {
      const txt = ev.results?.[0]?.[0]?.transcript || '';
      if (txt) onText(txt);
      setDictatingTarget(null);
    };
    rec.onerror = () => setDictatingTarget(null);
    rec.onend = () => setDictatingTarget(null);
    rec.start();
  };

  const handleBatchEvaluateAll = async () => {
    if (!gbExamId) return;
    setLoading(true);
    try {
      await apiFetch(`/ai/evaluate/exams/${gbExamId}/batch-evaluate`, { method: 'POST' });
      await loadGradebook(gbExamId);
      setBanner({ type: 'success', text: 'Batch evaluation completed!' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const studentsInGb: any[] = currentGradebook?.students || [];
  const filteredGbStudents = studentsInGb.filter(
    (s) =>
      s.student_name.toLowerCase().includes(gbSearch.toLowerCase()) ||
      s.roll_no.toLowerCase().includes(gbSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#D7CCC8] rounded-2xl p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#4E342E] text-white flex items-center justify-center shadow-sm">
              <FileCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#2D1E18] tracking-tight">Evaluate AI (MarkWise)</h1>
              <p className="text-xs text-[#6D4C41]">AI-assisted rubric grading, digital red-pen review, and class gradebook</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['dashboard', 'wizard', 'review', 'gradebook'] as EvaluateTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              disabled={tab === 'review' && !currentEval}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
                activeTab === tab
                  ? 'bg-[#4E342E] text-white shadow-sm'
                  : 'bg-[#FAF7F2] text-[#4E342E] border border-[#D7CCC8] hover:bg-[#EFEBE9]'
              }`}
            >
              {tab === 'dashboard'
                ? 'Dashboard'
                : tab === 'wizard'
                  ? 'New Evaluation'
                  : tab === 'review'
                    ? 'Review & Audit'
                    : 'Gradebook & Analytics'}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)} className="p-1 hover:opacity-70">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-[#3E2723] to-[#6D4C41] text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15">
                <Sparkles className="w-3.5 h-3.5" />
                {health?.gemini_api_key_configured ? 'Gemini Multimodal AI Active' : 'Deterministic Rubric Engine Active'}
              </span>
              <h2 className="text-2xl font-black tracking-tight">Grade Answer Sheets in Seconds</h2>
              <p className="text-xs text-[#EFEBE9] max-w-xl">
                Upload question papers & student answer scripts (single or batch ZIP), review AI step-marks with digital red-pen tools, and share verified reports.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('wizard')}
              className="px-5 py-3 rounded-xl bg-white text-[#3E2723] font-extrabold text-xs hover:bg-[#FAF7F2] transition shadow-sm shrink-0 cursor-pointer"
            >
              + Evaluate Paper Now
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase text-[#8D6E63]">Total Exams</div>
              <div className="text-2xl font-black text-[#2D1E18] mt-1">{exams.length}</div>
            </div>
            <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase text-[#8D6E63]">Languages</div>
              <div className="text-2xl font-black text-[#2D1E18] mt-1">EN / TA / HI / JA</div>
            </div>
            <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase text-[#8D6E63]">Pipeline</div>
              <div className="text-2xl font-black text-[#2D1E18] mt-1">6-Step Rubric</div>
            </div>
            <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase text-[#8D6E63]">Audit Trail</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">Active</div>
            </div>
          </div>

          {/* One-Click Sample Demos */}
          <div className="bg-white border border-[#D7CCC8] rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[#2D1E18]">One-Click Sample Evaluations</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { key: 'cbse_maths' as const, title: 'CBSE Class 10 Maths', desc: 'Quadratic equations & Pythagoras proof sample' },
                { key: 'tamil' as const, title: 'State Board Tamil', desc: 'Thirukkural literary answer evaluation sample' },
                { key: 'hindi' as const, title: 'Hindi Literature', desc: 'Kabir Das doha evaluation sample' },
              ].map((s) => (
                <button
                  key={s.key}
                  onClick={() => handleSampleDemo(s.key)}
                  disabled={loading}
                  className="p-4 rounded-xl border border-[#D7CCC8] bg-[#FAF7F2] hover:bg-[#EFEBE9] text-left transition cursor-pointer disabled:opacity-50"
                >
                  <div className="font-bold text-xs text-[#3E2723]">{s.title}</div>
                  <div className="text-[11px] text-[#6D4C41] mt-1">{s.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Recent Exams */}
          {exams.length > 0 && (
            <div className="bg-white border border-[#D7CCC8] rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-[#2D1E18]">Recent Evaluation Exams</h3>
              <div className="divide-y divide-[#EFEBE9]">
                {exams.slice(0, 6).map((ex) => (
                  <div key={ex.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-xs text-[#2D1E18]">{ex.title}</div>
                      <div className="text-[11px] text-[#6D4C41]">
                        {ex.board} • {ex.class_name} • {ex.subject} • {ex.total_marks} Marks
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setGbExamId(ex.id);
                        setActiveTab('gradebook');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#4E342E] text-white text-xs font-semibold hover:bg-[#3E2723] cursor-pointer"
                    >
                      Open Gradebook
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WIZARD */}
      {activeTab === 'wizard' && (
        <form onSubmit={handleWizardSubmit} className="bg-white border border-[#D7CCC8] rounded-2xl p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#2D1E18]">New Evaluation Wizard</h2>
            <button
              type="button"
              onClick={() => handleSampleDemo('cbse_maths')}
              className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#D7CCC8] text-xs font-semibold text-[#4E342E] hover:bg-[#EFEBE9] cursor-pointer"
            >
              Use Built-In Sample Files
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#4E342E] mb-1">Exam Title *</label>
              <input
                value={wizTitle}
                onChange={(e) => setWizTitle(e.target.value)}
                placeholder="e.g., Mid-Term Mathematics"
                className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4E342E] mb-1">Board / Type</label>
              <select value={wizBoard} onChange={(e) => setWizBoard(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs">
                {['CBSE', 'State Board', 'ICSE', 'University/College', 'Language Test', 'Custom'].map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4E342E] mb-1">Class / Subject</label>
              <div className="grid grid-cols-2 gap-2">
                <input value={wizClass} onChange={(e) => setWizClass(e.target.value)} placeholder="Class 10" className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs" />
                <input value={wizSubject} onChange={(e) => setWizSubject(e.target.value)} placeholder="Subject" className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#4E342E] mb-1">Paper Language</label>
              <select value={wizPaperLang} onChange={(e) => setWizPaperLang(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs">
                <option value="en">English (en)</option>
                <option value="ta">Tamil (ta)</option>
                <option value="hi">Hindi (hi)</option>
                <option value="ja">Japanese (ja)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4E342E] mb-1">Report Language</label>
              <select value={wizReportLang} onChange={(e) => setWizReportLang(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs">
                <option value="en">English (en)</option>
                <option value="ta">Tamil (ta)</option>
                <option value="hi">Hindi (hi)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4E342E] mb-1">Strictness</label>
              <select value={wizStrictness} onChange={(e) => setWizStrictness(e.target.value as any)} className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs">
                <option value="standard">Standard</option>
                <option value="lenient">Lenient</option>
                <option value="strict">Strict</option>
              </select>
            </div>
          </div>

          {/* Single vs Batch Toggle */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#EFEBE9] space-y-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWizMode('single')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${wizMode === 'single' ? 'bg-[#4E342E] text-white' : 'bg-white border border-[#D7CCC8] text-[#4E342E]'}`}
              >
                Single Student Paper
              </button>
              <button
                type="button"
                onClick={() => setWizMode('batch')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${wizMode === 'batch' ? 'bg-[#4E342E] text-white' : 'bg-white border border-[#D7CCC8] text-[#4E342E]'}`}
              >
                Batch Class Upload (ZIP / Multiple)
              </button>
            </div>

            {wizMode === 'single' ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input value={wizStudentName} onChange={(e) => setWizStudentName(e.target.value)} placeholder="Student Name (e.g., Aarav Sharma)" className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-white text-xs" />
                <input value={wizRollNo} onChange={(e) => setWizRollNo(e.target.value)} placeholder="Roll / Reg No" className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-white text-xs" />
                <input value={wizClassSection} onChange={(e) => setWizClassSection(e.target.value)} placeholder="Class / Section (optional)" className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-white text-xs" />
              </div>
            ) : (
              <label className="flex items-center gap-2 text-xs text-[#4E342E] font-semibold">
                <input type="checkbox" checked={wizBatchAutoEval} onChange={(e) => setWizBatchAutoEval(e.target.checked)} />
                Auto-evaluate all uploaded student sheets immediately (supports .zip, .pdf, images, .txt)
              </label>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4E342E] mb-1">Teacher Instructions (Optional)</label>
            <textarea value={wizInstructions} onChange={(e) => setWizInstructions(e.target.value)} rows={2} placeholder="e.g., Award step marks for correct formula even if final arithmetic has a slip..." className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs" />
          </div>

          {/* File Uploads */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-dashed border-[#BCAAA4] bg-[#FDFBF7] space-y-2">
              <div className="text-xs font-bold text-[#2D1E18] flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-[#4E342E]" /> Question Paper Files *
              </div>
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.webp,.txt"
                onChange={(e) => setQpFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
                className="text-xs w-full"
              />
              {qpFiles.map((f, idx) => (
                <div key={`${f.name}-${idx}`} className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-[#EFEBE9]">
                  <span className="truncate">{idx + 1}. {f.name} ({Math.round(f.size / 1024)} KB)</span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveFile(qpFiles, setQpFiles, idx, -1)} className="p-0.5 hover:bg-[#EFEBE9] rounded"><ArrowUp className="w-3 h-3" /></button>
                    <button type="button" onClick={() => moveFile(qpFiles, setQpFiles, idx, 1)} className="p-0.5 hover:bg-[#EFEBE9] rounded"><ArrowDown className="w-3 h-3" /></button>
                    <button type="button" onClick={() => setQpFiles((p) => p.filter((_, i) => i !== idx))} className="p-0.5 text-rose-600"><X className="w-3 h-3" /></button>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl border border-dashed border-[#BCAAA4] bg-[#FDFBF7] space-y-2">
              <div className="text-xs font-bold text-[#2D1E18] flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-[#4E342E]" /> Student Answer Sheets *
              </div>
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.zip"
                onChange={(e) => setSheetFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
                className="text-xs w-full"
              />
              {sheetFiles.map((f, idx) => (
                <div key={`${f.name}-${idx}`} className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-[#EFEBE9]">
                  <span className="truncate">{idx + 1}. {f.name} ({Math.round(f.size / 1024)} KB)</span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveFile(sheetFiles, setSheetFiles, idx, -1)} className="p-0.5 hover:bg-[#EFEBE9] rounded"><ArrowUp className="w-3 h-3" /></button>
                    <button type="button" onClick={() => moveFile(sheetFiles, setSheetFiles, idx, 1)} className="p-0.5 hover:bg-[#EFEBE9] rounded"><ArrowDown className="w-3 h-3" /></button>
                    <button type="button" onClick={() => setSheetFiles((p) => p.filter((_, i) => i !== idx))} className="p-0.5 text-rose-600"><X className="w-3 h-3" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <details className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFEBE9]">
            <summary className="text-xs font-bold text-[#4E342E] cursor-pointer">Optional Staff Answer Key</summary>
            <div className="mt-3 space-y-2">
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,.txt" onChange={(e) => setKeyFile(e.target.files?.[0] || null)} className="text-xs" />
              <textarea value={keyText} onChange={(e) => setKeyText(e.target.value)} rows={2} placeholder="Or paste staff answer key / marking points here..." className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] bg-white text-xs" />
            </div>
          </details>

          {progressStep && (
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#D7CCC8] space-y-2">
              <div className="flex justify-between text-xs font-bold text-[#3E2723]">
                <span>{progressStep.label}</span>
                <span>{progressStep.pct}%</span>
              </div>
              <div className="h-2 bg-[#EFEBE9] rounded-full overflow-hidden">
                <div className="h-full bg-[#4E342E] transition-all duration-300" style={{ width: `${progressStep.pct}%` }} />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#4E342E] hover:bg-[#3E2723] text-white font-extrabold text-xs shadow-sm disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Processing Evaluation...' : 'Start AI Evaluation'}
          </button>
        </form>
      )}

      {/* TAB 3: SIDE-BY-SIDE REVIEW & RED PEN */}
      {activeTab === 'review' && currentEval && (
        <div className="space-y-4">
          {/* Speed-Grading Header */}
          <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-extrabold text-[#2D1E18]">{currentEval.student_name}</h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#EFEBE9] text-[#4E342E]">
                  Roll: {currentEval.roll_no}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {currentEval.total_awarded} / {currentEval.total_max} ({currentEval.percentage}%) • Grade {currentEval.grade}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${currentEval.status === 'APPROVED' ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-900'}`}>
                  {currentEval.status}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {studentsInGb.length > 1 && (
                <select
                  value={currentEval.sheet_id}
                  onChange={(e) => {
                    const st = studentsInGb.find((s) => s.sheet_id === e.target.value);
                    if (st?.evaluation_id) openEvaluation(st.evaluation_id, gbExamId);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[#D7CCC8] text-xs bg-[#FDFBF7]"
                >
                  {studentsInGb.map((s) => (
                    <option key={s.sheet_id} value={s.sheet_id}>
                      {s.student_name} ({s.roll_no})
                    </option>
                  ))}
                </select>
              )}
              <a
                href={authUrl(`/api/ai/evaluate/evaluations/${currentEval.id}/remediation-pdf`)}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#D7CCC8] text-[#4E342E] text-xs font-bold flex items-center gap-1 hover:bg-[#EFEBE9]"
              >
                <Download className="w-3.5 h-3.5" /> Practice Worksheet
              </a>
              <button
                onClick={handleApprove}
                disabled={loading}
                className="px-4 py-1.5 rounded-lg bg-[#4E342E] hover:bg-[#3E2723] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Finalize Report
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Sheet Viewer + Red Pen */}
            <div className="lg:col-span-5 bg-white border border-[#D7CCC8] rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {([
                    { id: 'pen', label: 'Red Pen', icon: PenTool },
                    { id: 'check', label: '✓', icon: Check },
                    { id: 'cross', label: '✗', icon: X },
                    { id: 'tag', label: 'Tag', icon: Tag },
                  ] as const).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPenTool(penTool === t.id ? null : t.id)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                        penTool === t.id ? 'bg-rose-600 text-white' : 'bg-[#FAF7F2] border border-[#D7CCC8] text-[#4E342E]'
                      }`}
                    >
                      <t.icon className="w-3 h-3" /> {t.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAnnotations((p) => p.filter((a) => (a.page_index ?? 0) !== pageIdx))}
                    className="px-2 py-1 rounded-lg text-[11px] bg-[#FAF7F2] border border-[#D7CCC8] text-rose-700 cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={saveAnnotations}
                    className="px-2 py-1 rounded-lg text-[11px] bg-[#4E342E] text-white font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  className="p-1.5 rounded-lg border border-[#D7CCC8] text-[#4E342E] cursor-pointer"
                >
                  {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="relative border border-[#EFEBE9] rounded-xl bg-[#FAF7F2] overflow-auto max-h-[520px] min-h-[300px] flex items-center justify-center">
                {currentEval.page_images?.length > 0 ? (
                  <div className={`relative ${zoomed ? 'w-[160%]' : 'w-full'}`}>
                    <img
                      src={currentEval.page_images[pageIdx]}
                      alt={`Sheet page ${pageIdx + 1}`}
                      className="w-full h-auto block select-none"
                    />
                    <canvas
                      ref={canvasRef}
                      width={600}
                      height={800}
                      onMouseDown={handleCanvasDown}
                      onMouseMove={handleCanvasMove}
                      onMouseUp={handleCanvasUp}
                      className={`absolute inset-0 w-full h-full ${penTool ? 'cursor-crosshair' : 'pointer-events-none'}`}
                    />
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-[#6D4C41]">
                    Digital / Sample evaluation (no scanned image uploaded). Red-pen canvas still active below:
                    <canvas
                      ref={canvasRef}
                      width={500}
                      height={260}
                      onMouseDown={handleCanvasDown}
                      onMouseMove={handleCanvasMove}
                      onMouseUp={handleCanvasUp}
                      className="mt-2 w-full bg-white border border-[#D7CCC8] rounded-lg cursor-crosshair"
                    />
                  </div>
                )}
              </div>

              {currentEval.page_images?.length > 1 && (
                <div className="flex items-center justify-between text-xs">
                  <button onClick={() => setPageIdx((p) => Math.max(0, p - 1))} className="px-2.5 py-1 rounded-lg border border-[#D7CCC8] flex items-center gap-1">
                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                  </button>
                  <span className="font-bold text-[#4E342E]">Page {pageIdx + 1} of {currentEval.page_images.length}</span>
                  <button onClick={() => setPageIdx((p) => Math.min(currentEval.page_images.length - 1, p + 1))} className="px-2.5 py-1 rounded-lg border border-[#D7CCC8] flex items-center gap-1">
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFEBE9] text-xs text-[#4E342E]">
                <span className="font-bold">AI Motivational Note:</span> {currentEval.motivational_message}
              </div>
            </div>

            {/* Right: Question-Wise Review */}
            <div className="lg:col-span-7 space-y-3">
              {(currentEval.question_evaluations || []).map((qe: any) => {
                const effMarks = qe.teacher_override_marks ?? qe.marks_awarded;
                return (
                  <div
                    key={qe.id}
                    className={`bg-white border rounded-2xl p-4 space-y-2.5 ${
                      qe.flagged_for_review ? 'border-amber-400 bg-amber-50/30' : 'border-[#D7CCC8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#4E342E] text-white text-xs font-bold">
                          Q{qe.q_number}
                        </span>
                        <span className="text-xs font-semibold text-[#6D4C41]">
                          Max: {qe.max_marks} • OCR Conf: {Math.round((qe.confidence_score || 0.85) * 100)}%
                        </span>
                        {qe.flagged_for_review && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Needs Review
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-[11px] font-bold text-[#4E342E]">Marks:</label>
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={qe.max_marks}
                          defaultValue={effMarks}
                          onBlur={(e) => {
                            const v = parseFloat(e.target.value);
                            if (!isNaN(v) && v !== effMarks) {
                              handleOverride(qe.q_number, v, qe.teacher_remarks || undefined);
                            }
                          }}
                          className="w-20 px-2 py-1 rounded-lg border border-[#D7CCC8] text-xs font-bold text-center bg-[#FDFBF7]"
                        />
                      </div>
                    </div>

                    <div className="text-xs font-bold text-[#2D1E18]">{qe.question_text}</div>
                    <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFEBE9] text-xs text-[#4E342E]">
                      <span className="font-bold">Student Answer:</span> {qe.student_extracted_text || '—'}
                    </div>
                    <div className="text-xs text-[#5D4037]">{qe.evaluation_summary}</div>

                    {qe.step_marks_awarded?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {qe.step_marks_awarded.map((sm: any, i: number) => (
                          <span key={i} className="px-2 py-0.5 rounded-md bg-[#EFEBE9] text-[#4E342E] text-[10px] font-semibold">
                            Step {sm.step_number}: {sm.awarded}/{sm.max}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        defaultValue={qe.teacher_remarks || ''}
                        placeholder="Add teacher remark for this question..."
                        onBlur={(e) => {
                          if (e.target.value !== (qe.teacher_remarks || '')) {
                            handleOverride(qe.q_number, effMarks, e.target.value);
                          }
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#D7CCC8] text-xs bg-[#FDFBF7]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          toggleVoiceDictation(`q-${qe.q_number}`, (txt) =>
                            handleOverride(qe.q_number, effMarks, txt)
                          )
                        }
                        className="p-1.5 rounded-lg border border-[#D7CCC8] text-[#4E342E] hover:bg-[#EFEBE9] cursor-pointer"
                        title="Voice dictate remark"
                      >
                        {dictatingTarget === `q-${qe.q_number}` ? <MicOff className="w-3.5 h-3.5 text-rose-600" /> : <Mic className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Teacher General Remarks */}
              <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#2D1E18]">Teacher's Final Remarks</label>
                  <button
                    type="button"
                    onClick={() =>
                      toggleVoiceDictation('general', (txt) => setGeneralRemarks((r) => (r ? `${r} ${txt}` : txt)))
                    }
                    className="px-2.5 py-1 rounded-lg border border-[#D7CCC8] text-[11px] font-semibold text-[#4E342E] flex items-center gap-1 cursor-pointer"
                  >
                    <Mic className="w-3 h-3" /> Dictate
                  </button>
                </div>
                <textarea
                  value={generalRemarks}
                  onChange={(e) => setGeneralRemarks(e.target.value)}
                  rows={2}
                  placeholder="Overall feedback for student & parent..."
                  className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GRADEBOOK & ANALYTICS */}
      {activeTab === 'gradebook' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={gbExamId}
                onChange={(e) => setGbExamId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs font-bold"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.title}</option>
                ))}
              </select>
              <input
                value={gbSearch}
                onChange={(e) => setGbSearch(e.target.value)}
                placeholder="Search student or roll no..."
                className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleBatchEvaluateAll}
                disabled={loading || !gbExamId}
                className="px-3.5 py-2 rounded-xl bg-[#4E342E] text-white text-xs font-bold hover:bg-[#3E2723] cursor-pointer disabled:opacity-50"
              >
                Batch Evaluate All
              </button>
              {gbExamId && (
                <a
                  href={authUrl(`/api/ai/evaluate/exams/${gbExamId}/gradebook/export`)}
                  className="px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#D7CCC8] text-[#4E342E] text-xs font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </a>
              )}
            </div>
          </div>

          {currentGradebook && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
                  <div className="text-[11px] font-bold text-[#8D6E63]">Average Score</div>
                  <div className="text-xl font-black text-[#2D1E18] mt-1">
                    {currentGradebook.summary.average_score} ({currentGradebook.summary.average_percentage}%)
                  </div>
                </div>
                <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
                  <div className="text-[11px] font-bold text-[#8D6E63]">Pass Rate</div>
                  <div className="text-xl font-black text-emerald-700 mt-1">
                    {currentGradebook.summary.pass_percentage}% ({currentGradebook.summary.pass_count}/{currentGradebook.summary.evaluated_count})
                  </div>
                </div>
                <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
                  <div className="text-[11px] font-bold text-[#8D6E63]">Highest / Lowest</div>
                  <div className="text-xl font-black text-[#2D1E18] mt-1">
                    {currentGradebook.summary.highest_score} / {currentGradebook.summary.lowest_score}
                  </div>
                </div>
                <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
                  <div className="text-[11px] font-bold text-[#8D6E63]">Students</div>
                  <div className="text-xl font-black text-[#2D1E18] mt-1">{currentGradebook.summary.total_students}</div>
                </div>
              </div>

              {/* Student Roster */}
              <div className="bg-white border border-[#D7CCC8] rounded-2xl overflow-hidden">
                <div className="px-4 py-3 bg-[#FAF7F2] border-b border-[#EFEBE9] font-extrabold text-xs text-[#2D1E18]">
                  Student Roster ({filteredGbStudents.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#EFEBE9] text-[#6D4C41]">
                        <th className="py-2.5 px-4">Roll No</th>
                        <th className="py-2.5 px-4">Student</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4">Score</th>
                        <th className="py-2.5 px-4">Grade</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEBE9]">
                      {filteredGbStudents.map((s) => (
                        <tr key={s.sheet_id} className="hover:bg-[#FDFBF7]">
                          <td className="py-2.5 px-4 font-mono">{s.roll_no}</td>
                          <td className="py-2.5 px-4 font-bold text-[#2D1E18]">{s.student_name}</td>
                          <td className="py-2.5 px-4">{s.status}</td>
                          <td className="py-2.5 px-4 font-bold">
                            {s.total_awarded !== null ? `${s.total_awarded}/${s.total_max} (${s.percentage}%)` : '—'}
                          </td>
                          <td className="py-2.5 px-4 font-bold">{s.grade || '—'}</td>
                          <td className="py-2.5 px-4 text-right space-x-2">
                            {s.evaluation_id ? (
                              <button
                                onClick={() => openEvaluation(s.evaluation_id, gbExamId)}
                                className="px-2.5 py-1 rounded-lg bg-[#4E342E] text-white text-[11px] font-bold cursor-pointer"
                              >
                                Review / Override
                              </button>
                            ) : (
                              <button
                                onClick={async () => {
                                  const ev = await apiFetch(`/ai/evaluate/evaluations/evaluate/${s.sheet_id}`, { method: 'POST' });
                                  openEvaluation(ev.id, gbExamId);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Evaluate Now
                              </button>
                            )}
                            {s.share_token && (
                              <a
                                href={`/evaluate-report/${s.share_token}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1 rounded-lg border border-[#D7CCC8] text-[#4E342E] text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                Report <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Share Modal */}
      {shareModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D7CCC8] rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#2D1E18]">Report Finalized & Ready to Share</h3>
              <button onClick={() => setShareModal(null)} className="p-1 rounded-lg hover:bg-[#EFEBE9]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFEBE9] text-xs whitespace-pre-wrap text-[#4E342E]">
              {shareModal.whatsapp_summary}
            </pre>
            <div className="flex flex-wrap gap-2">
              <a
                href={shareModal.pdf_download_url}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-[#4E342E] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Download PDF
              </a>
              <a
                href={`/evaluate-report/${shareModal.share_token}`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#D7CCC8] text-[#4E342E] text-xs font-bold flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open Student Report
              </a>
              <a
                href={shareModal.whatsapp_share_url}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" /> WhatsApp
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/evaluate-report/${shareModal.share_token}`);
                  setBanner({ type: 'success', text: 'Report link copied to clipboard!' });
                }}
                className="px-3.5 py-2 rounded-xl border border-[#D7CCC8] text-xs font-bold text-[#4E342E] flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
