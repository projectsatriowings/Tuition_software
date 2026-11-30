import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch, getAuthToken, getActiveInstituteId } from '../../services/api';
import {
  Sparkles,
  FileText,
  BookOpen,
  Layers,
  CheckCircle2,
  Download,
  Share2,
  Trash2,
  Edit2,
  RefreshCw,
  Plus,
  Settings as SettingsIcon,
  Search,
  Copy,
  ExternalLink,
  ShieldCheck,
  X,
  Upload,
} from 'lucide-react';

type QpgTab =
  | 'dashboard'
  | 'create'
  | 'workbench'
  | 'papers'
  | 'syllabus'
  | 'questions'
  | 'answers'
  | 'shared'
  | 'settings';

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

export const QuestionPaperGeneratorPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<QpgTab>('dashboard');
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [boards, setBoards] = useState<any[]>([]);
  const [papers, setPapers] = useState<any[]>([]);
  const [syllabi, setSyllabi] = useState<any[]>([]);
  const [aiSettings, setAiSettings] = useState<any>(null);

  // Create Wizard State
  const [wizStep, setWizStep] = useState<1 | 2 | 3>(1);
  const [wizSubject, setWizSubject] = useState('');
  const [wizBoard, setWizBoard] = useState('CBSE');
  const [wizStd, setWizStd] = useState('Class 10');
  const [wizMedium, setWizMedium] = useState('English');
  const [wizFiles, setWizFiles] = useState<File[]>([]);
  const [wizSyllabusDoc, setWizSyllabusDoc] = useState<any>(null);
  const [wizRawText, setWizRawText] = useState('');
  const [wizAnalysis, setWizAnalysis] = useState<any>(null);

  const [wizInstName, setWizInstName] = useState('TuitionOS Institute');
  const [wizExamName, setWizExamName] = useState('Mid-Term Examination');
  const [wizTotalMarks, setWizTotalMarks] = useState(50);
  const [wizDuration, setWizDuration] = useState(90);
  const [wizDiffMode, setWizDiffMode] = useState<'MIXED' | 'BASIC' | 'MEDIUM' | 'HARD'>('MIXED');
  const [wizBasicPct, setWizBasicPct] = useState(30);
  const [wizMedPct, setWizMedPct] = useState(50);
  const [wizHardPct, setWizHardPct] = useState(20);
  const [wizSections, setWizSections] = useState([
    { sectionName: 'A', sectionTitle: 'Multiple Choice Questions', questionType: 'MCQ', numberOfQuestions: 10, marksPerQuestion: 1 },
    { sectionName: 'B', sectionTitle: 'Short Answer Questions', questionType: 'SHORT_ANSWER', numberOfQuestions: 5, marksPerQuestion: 2 },
    { sectionName: 'C', sectionTitle: 'Long Answer Questions', questionType: 'LONG_ANSWER', numberOfQuestions: 6, marksPerQuestion: 5 },
  ]);

  // Workbench State
  const [currentPaper, setCurrentPaper] = useState<any>(null);
  const [wbTab, setWbTab] = useState<'paper' | 'answers' | 'audit'>('paper');
  const [editingQ, setEditingQ] = useState<{ id: string; questionText: string; marks: number } | null>(null);
  const [shareModal, setShareModal] = useState<any>(null);
  const [includeAnsInShare, setIncludeAnsInShare] = useState(false);

  // Syllabus modal
  const [viewSyllabusModal, setViewSyllabusModal] = useState<any>(null);

  // Question Bank filters
  const [qbSearch, setQbSearch] = useState('');
  const [qbDiff, setQbDiff] = useState('ALL');
  const [qbType, setQbType] = useState('ALL');

  // Settings form
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [modelInput, setModelInput] = useState('gemini-2.5-flash');
  const [testResult, setTestResult] = useState<any>(null);
  const [instNameInput, setInstNameInput] = useState('');
  const [instAddrInput, setInstAddrInput] = useState('');
  const [instEmailInput, setInstEmailInput] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [bRes, pRes, sRes, stRes] = await Promise.all([
        apiFetch('/ai/qpg/boards'),
        apiFetch('/ai/qpg/papers'),
        apiFetch('/ai/qpg/syllabus'),
        apiFetch('/ai/qpg/settings/ai'),
      ]);
      setBoards(bRes.boards || []);
      setPapers(pRes.papers || []);
      setSyllabi(sRes.documents || []);
      setAiSettings(stRes);
      if (stRes?.model) setModelInput(stRes.model);
      if (stRes?.institution?.name) {
        setInstNameInput(stRes.institution.name);
        setWizInstName(stRes.institution.name);
      }
      if (stRes?.institution?.address) setInstAddrInput(stRes.institution.address);
      if (stRes?.institution?.contactEmail) setInstEmailInput(stRes.institution.contactEmail);
    } catch (err: any) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openWorkbench = async (paperId: string) => {
    setLoading(true);
    try {
      const res = await apiFetch(`/ai/qpg/papers/${paperId}`);
      setCurrentPaper(res.paper);
      setWbTab('paper');
      setActiveTab('workbench');
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUploadSyllabus = async () => {
    if (wizFiles.length === 0) {
      setBanner({ type: 'error', text: 'Please select at least one syllabus file (PDF, image, or TXT).' });
      return;
    }
    setLoading(true);
    setBanner(null);
    try {
      const form = new FormData();
      wizFiles.forEach((f) => form.append('files', f));
      form.append('subjectName', wizSubject || 'General');
      form.append('standardOrSemester', wizStd);
      form.append('medium', wizMedium);

      const token = getAuthToken();
      const inst = getActiveInstituteId();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (inst) headers['x-institute-id'] = inst;

      const resp = await fetch('/api/ai/qpg/syllabus/upload', { method: 'POST', headers, body: form });
      const data = await resp.json();
      if (!resp.ok || !data.success) throw new Error(data.message || 'Syllabus upload failed');
      setWizSyllabusDoc(data.document);
      setWizRawText(data.document.extractedRawText || '');
      await loadAll();
      setBanner({ type: 'success', text: 'Syllabus extracted! Review text or run AI analysis.' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeSyllabus = async () => {
    if (!wizSyllabusDoc) return;
    setLoading(true);
    try {
      await apiFetch(`/ai/qpg/syllabus/${wizSyllabusDoc.id}/text`, {
        method: 'PUT',
        body: JSON.stringify({ extractedRawText: wizRawText }),
      });
      const res = await apiFetch(`/ai/qpg/syllabus/${wizSyllabusDoc.id}/analyze`, {
        method: 'POST',
        body: JSON.stringify({ subjectName: wizSubject, boardName: wizBoard, standardOrSemester: wizStd }),
      });
      setWizAnalysis(res.result);
      setWizStep(2);
      await loadAll();
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const calculatedMarks = wizSections.reduce((s, sec) => s + sec.numberOfQuestions * sec.marksPerQuestion, 0);

  const handleGeneratePaper = async () => {
    if (calculatedMarks !== wizTotalMarks) {
      setBanner({ type: 'error', text: `Section marks (${calculatedMarks}) must equal Target Total Marks (${wizTotalMarks}).` });
      return;
    }
    setLoading(true);
    try {
      const created = await apiFetch('/ai/qpg/papers', {
        method: 'POST',
        body: JSON.stringify({
          institutionName: wizInstName,
          examName: wizExamName,
          subjectName: wizSubject || 'General',
          boardName: wizBoard,
          standardOrSemester: wizStd,
          durationMinutes: wizDuration,
          totalMarks: wizTotalMarks,
          difficultyDistribution: {
            mode: wizDiffMode,
            basicPercentage: wizBasicPct,
            mediumPercentage: wizMedPct,
            hardPercentage: wizHardPct,
          },
          patternConfig: wizSections,
          syllabusDocId: wizSyllabusDoc?.id || null,
        }),
      });
      const paperId = created.paper.id;
      await apiFetch(`/ai/qpg/papers/${paperId}/generate`, { method: 'POST' });
      try {
        await apiFetch(`/ai/qpg/papers/${paperId}/answer-key/generate`, { method: 'POST' });
      } catch {
        // non-fatal
      }
      await loadAll();
      await openWorkbench(paperId);
      setBanner({ type: 'success', text: 'Question paper & answer key generated!' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenShare = async (paperId: string) => {
    try {
      const res = await apiFetch(`/ai/qpg/papers/${paperId}/share`, {
        method: 'POST',
        body: JSON.stringify({ includeAnswerKey: includeAnsInShare, allowDownload: true, expiresDays: 14 }),
      });
      setShareModal(res.shareLink);
      await loadAll();
    } catch (err: any) {
      setBanner({ type: 'error', text: err.message });
    }
  };

  const totalGeneratedQuestions = papers.reduce((s, p) => s + (p.questions?.length || 0), 0);
  const activeShareCount = papers.filter((p) => (p.sharedLinks?.length || 0) > 0).length;

  const allBankQuestions = papers.flatMap((p) =>
    (p.questions || []).map((q: any) => ({ ...q, paperTitle: p.title, subjectName: p.subjectName }))
  );
  const filteredBankQuestions = allBankQuestions.filter((q) => {
    const matchQ =
      !qbSearch ||
      q.questionText.toLowerCase().includes(qbSearch.toLowerCase()) ||
      (q.topicTag || '').toLowerCase().includes(qbSearch.toLowerCase()) ||
      (q.subjectName || '').toLowerCase().includes(qbSearch.toLowerCase());
    const matchD = qbDiff === 'ALL' || q.difficulty === qbDiff;
    const matchT = qbType === 'ALL' || q.questionType === qbType;
    return matchQ && matchD && matchT;
  });

  const allSharedLinks = papers.flatMap((p) =>
    (p.sharedLinks || []).map((l: any) => ({ ...l, paperTitle: p.title, subjectName: p.subjectName }))
  );

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-white border border-[#D7CCC8] rounded-2xl p-5 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#4E342E] text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#2D1E18] tracking-tight">Question Paper Generator (Q-GEN AI)</h1>
            <p className="text-xs text-[#6D4C41]">
              {aiSettings?.isConfigured ? `Gemini AI Active (${aiSettings.model})` : 'Deterministic Blueprint Engine'} • Multi-board paper synthesis & audit
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {([
            { id: 'dashboard', label: 'Dashboard' },
            { id: 'create', label: '+ Create Paper' },
            { id: 'syllabus', label: 'Syllabus Library' },
            { id: 'questions', label: 'Question Bank' },
            { id: 'papers', label: 'Papers' },
            { id: 'answers', label: 'Answer Keys' },
            { id: 'shared', label: 'Shared Links' },
            { id: 'settings', label: 'Settings' },
          ] as { id: QpgTab; label: string }[]).map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === t.id
                  ? 'bg-[#4E342E] text-white shadow-sm'
                  : 'bg-[#FAF7F2] text-[#4E342E] border border-[#D7CCC8] hover:bg-[#EFEBE9]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            banner.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* TAB: DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-[#3E2723] to-[#6D4C41] text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
            <div>
              <h2 className="text-2xl font-black">AI Exam Blueprinting & Paper Synthesis</h2>
              <p className="text-xs text-[#EFEBE9] mt-1">
                Ingest syllabus PDFs/images, calibrate difficulty & Bloom levels, audit marks integrity, and export print-ready PDFs.
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => { setWizStep(1); setActiveTab('create'); }} className="px-4 py-2.5 rounded-xl bg-white text-[#3E2723] text-xs font-extrabold cursor-pointer">
                + Create Paper
              </button>
              <button onClick={() => setActiveTab('syllabus')} className="px-4 py-2.5 rounded-xl bg-white/15 text-white text-xs font-bold cursor-pointer">
                Syllabus Library
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase text-[#8D6E63]">Question Papers</div>
              <div className="text-2xl font-black text-[#2D1E18] mt-1">{papers.length}</div>
            </div>
            <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase text-[#8D6E63]">Analysed Syllabi</div>
              <div className="text-2xl font-black text-[#2D1E18] mt-1">{syllabi.length}</div>
            </div>
            <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase text-[#8D6E63]">Generated Questions</div>
              <div className="text-2xl font-black text-[#2D1E18] mt-1">{totalGeneratedQuestions}</div>
            </div>
            <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase text-[#8D6E63]">Active Share Links</div>
              <div className="text-2xl font-black text-[#2D1E18] mt-1">{activeShareCount}</div>
            </div>
          </div>

          <div className="bg-white border border-[#D7CCC8] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#FAF7F2] border-b border-[#EFEBE9] font-extrabold text-xs text-[#2D1E18]">
              Recent Question Papers
            </div>
            {papers.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#6D4C41]">No papers generated yet. Click "+ Create Paper" to begin.</div>
            ) : (
              <div className="divide-y divide-[#EFEBE9]">
                {papers.slice(0, 5).map((p) => (
                  <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-xs text-[#2D1E18]">{p.title}</div>
                      <div className="text-[11px] text-[#6D4C41]">{p.boardName} • {p.standardOrSemester} • {p.totalMarks} Marks • Status: {p.status}</div>
                    </div>
                    <button onClick={() => openWorkbench(p.id)} className="px-3 py-1.5 rounded-lg bg-[#4E342E] text-white text-xs font-bold cursor-pointer">
                      Open Workbench
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: CREATE WIZARD (3-Step Flow) */}
      {activeTab === 'create' && (
        <div className="bg-white border border-[#D7CCC8] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#EFEBE9] pb-4">
            {[
              { step: 1 as const, label: '1. Syllabus Ingestion' },
              { step: 2 as const, label: '2. AI Analysis Preview' },
              { step: 3 as const, label: '3. Blueprint & Synthesis' },
            ].map((s) => (
              <button
                key={s.step}
                onClick={() => setWizStep(s.step)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  wizStep === s.step ? 'bg-[#4E342E] text-white' : 'bg-[#FAF7F2] text-[#6D4C41] border border-[#D7CCC8]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {wizStep === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input value={wizSubject} onChange={(e) => setWizSubject(e.target.value)} placeholder="Subject Name (e.g., Physics)" className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs" />
                <select value={wizBoard} onChange={(e) => setWizBoard(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs">
                  {boards.map((b) => (
                    <option key={b.id} value={b.code}>{b.name} ({b.category})</option>
                  ))}
                </select>
                <input value={wizStd} onChange={(e) => setWizStd(e.target.value)} placeholder="Class / Semester" className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs" />
                <select value={wizMedium} onChange={(e) => setWizMedium(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs">
                  <option value="English">English</option>
                  <option value="Tamil">Tamil</option>
                  <option value="Bilingual">Bilingual</option>
                </select>
              </div>

              <div className="p-4 rounded-xl border border-dashed border-[#BCAAA4] bg-[#FDFBF7] space-y-2">
                <div className="text-xs font-bold text-[#2D1E18] flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-[#4E342E]" /> Upload Syllabus Files (.pdf, .jpg, .png, .txt)
                </div>
                <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.txt" onChange={(e) => setWizFiles(Array.from(e.target.files || []))} className="text-xs" />
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={handleUploadSyllabus} disabled={loading} className="px-4 py-2 rounded-xl bg-[#4E342E] text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                    {loading ? 'Extracting...' : 'Extract Syllabus Text'}
                  </button>
                  <button type="button" onClick={() => setWizStep(3)} className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#D7CCC8] text-[#4E342E] text-xs font-bold cursor-pointer">
                    Skip to Blueprint →
                  </button>
                </div>
              </div>

              {wizSyllabusDoc && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-emerald-700">
                    Extracted ({wizSyllabusDoc.ocrConfidence}% confidence)
                  </div>
                  <textarea value={wizRawText} onChange={(e) => setWizRawText(e.target.value)} rows={6} className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs font-mono" />
                  <button type="button" onClick={handleAnalyzeSyllabus} disabled={loading} className="px-5 py-2.5 rounded-xl bg-[#4E342E] text-white text-xs font-extrabold cursor-pointer">
                    Run AI Syllabus Analysis →
                  </button>
                </div>
              )}
            </div>
          )}

          {wizStep === 2 && (
            <div className="space-y-4">
              {wizAnalysis ? (
                <>
                  <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#D7CCC8] text-xs text-[#4E342E]">
                    <span className="font-bold">Summary:</span> {wizAnalysis.summary}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(wizAnalysis.units || []).map((u: any) => (
                      <div key={u.id} className="p-4 rounded-xl border border-[#D7CCC8] bg-white space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-[#2D1E18]">Unit {u.unitNumber}: {u.title}</span>
                          <span className="px-2 py-0.5 rounded-full bg-[#EFEBE9] text-[#4E342E] text-[10px] font-bold">{u.weightagePercent}%</span>
                        </div>
                        <div className="text-[11px] text-[#6D4C41]">{u.description}</div>
                        <div className="flex flex-wrap gap-1">
                          {(u.topics || []).map((t: any) => (
                            <span key={t.id} className="px-2 py-0.5 rounded-md bg-[#FAF7F2] border border-[#EFEBE9] text-[10px] text-[#4E342E]">
                              {t.topicName}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-xs text-[#6D4C41]">No syllabus analyzed yet. Upload a syllabus in Step 1 or proceed directly to Step 3.</div>
              )}
              <button onClick={() => setWizStep(3)} className="px-5 py-2.5 rounded-xl bg-[#4E342E] text-white text-xs font-extrabold cursor-pointer">
                Proceed to Blueprint & Synthesis →
              </button>
            </div>
          )}

          {wizStep === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input value={wizInstName} onChange={(e) => setWizInstName(e.target.value)} placeholder="Institution Name" className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs" />
                <input value={wizExamName} onChange={(e) => setWizExamName(e.target.value)} placeholder="Exam Title" className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs" />
                <input type="number" value={wizTotalMarks} onChange={(e) => setWizTotalMarks(Number(e.target.value))} placeholder="Total Marks" className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs" />
                <input type="number" value={wizDuration} onChange={(e) => setWizDuration(Number(e.target.value))} placeholder="Duration (mins)" className="px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FDFBF7] text-xs" />
              </div>

              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#EFEBE9] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#2D1E18]">Difficulty Calibration</span>
                  <select value={wizDiffMode} onChange={(e) => setWizDiffMode(e.target.value as any)} className="px-2.5 py-1 rounded-lg border border-[#D7CCC8] bg-white text-xs">
                    <option value="MIXED">Mixed Distribution</option>
                    <option value="BASIC">Basic</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </div>
                {wizDiffMode === 'MIXED' && (
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <label>Basic ({wizBasicPct}%)<input type="range" min={0} max={100} value={wizBasicPct} onChange={(e) => setWizBasicPct(Number(e.target.value))} className="w-full" /></label>
                    <label>Medium ({wizMedPct}%)<input type="range" min={0} max={100} value={wizMedPct} onChange={(e) => setWizMedPct(Number(e.target.value))} className="w-full" /></label>
                    <label>Hard ({wizHardPct}%)<input type="range" min={0} max={100} value={wizHardPct} onChange={(e) => setWizHardPct(Number(e.target.value))} className="w-full" /></label>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#2D1E18]">Section Pattern Builder</span>
                  <button
                    type="button"
                    onClick={() =>
                      setWizSections((prev) => [
                        ...prev,
                        { sectionName: String.fromCharCode(65 + prev.length), sectionTitle: 'New Section', questionType: 'SHORT_ANSWER', numberOfQuestions: 2, marksPerQuestion: 5 },
                      ])
                    }
                    className="px-2.5 py-1 rounded-lg border border-[#D7CCC8] text-xs font-bold text-[#4E342E] cursor-pointer"
                  >
                    + Add Section
                  </button>
                </div>

                {wizSections.map((sec, idx) => (
                  <div key={idx} className="grid grid-cols-2 md:grid-cols-6 gap-2 items-center bg-[#FDFBF7] p-2.5 rounded-xl border border-[#EFEBE9]">
                    <input value={sec.sectionName} onChange={(e) => setWizSections((p) => p.map((x, i) => (i === idx ? { ...x, sectionName: e.target.value } : x)))} placeholder="Sec" className="px-2 py-1.5 rounded-lg border border-[#D7CCC8] text-xs" />
                    <input value={sec.sectionTitle} onChange={(e) => setWizSections((p) => p.map((x, i) => (i === idx ? { ...x, sectionTitle: e.target.value } : x)))} placeholder="Title" className="px-2 py-1.5 rounded-lg border border-[#D7CCC8] text-xs col-span-1 md:col-span-2" />
                    <select value={sec.questionType} onChange={(e) => setWizSections((p) => p.map((x, i) => (i === idx ? { ...x, questionType: e.target.value } : x)))} className="px-2 py-1.5 rounded-lg border border-[#D7CCC8] text-xs">
                      {['MCQ', 'SHORT_ANSWER', 'LONG_ANSWER', 'NUMERICAL', 'APPLICATION', 'ESSAY'].map((qt) => (
                        <option key={qt} value={qt}>{qt}</option>
                      ))}
                    </select>
                    <input type="number" min={1} value={sec.numberOfQuestions} onChange={(e) => setWizSections((p) => p.map((x, i) => (i === idx ? { ...x, numberOfQuestions: Number(e.target.value) } : x)))} className="px-2 py-1.5 rounded-lg border border-[#D7CCC8] text-xs" title="Questions" />
                    <div className="flex items-center gap-1">
                      <input type="number" min={1} value={sec.marksPerQuestion} onChange={(e) => setWizSections((p) => p.map((x, i) => (i === idx ? { ...x, marksPerQuestion: Number(e.target.value) } : x)))} className="w-full px-2 py-1.5 rounded-lg border border-[#D7CCC8] text-xs" title="Marks/Q" />
                      <button type="button" onClick={() => setWizSections((p) => p.filter((_, i) => i !== idx))} className="p-1 text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}

                <div className={`p-3 rounded-xl text-xs font-bold border ${calculatedMarks === wizTotalMarks ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
                  Calculated Section Marks: {calculatedMarks} / Target Total Marks: {wizTotalMarks} {calculatedMarks === wizTotalMarks ? '✓ Valid Blueprint' : '— Adjust counts/marks to match'}
                </div>
              </div>

              <button
                type="button"
                onClick={handleGeneratePaper}
                disabled={loading || calculatedMarks !== wizTotalMarks}
                className="w-full py-3 rounded-xl bg-[#4E342E] hover:bg-[#3E2723] text-white font-extrabold text-xs disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Synthesizing Paper & Answer Key...' : 'Generate Question Paper & Answer Key'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB: PAPER WORKBENCH */}
      {activeTab === 'workbench' && currentPaper && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#2D1E18]">{currentPaper.title}</h2>
              <p className="text-xs text-[#6D4C41]">{currentPaper.boardName} • {currentPaper.standardOrSemester} • {currentPaper.totalMarks} Marks • {currentPaper.status}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={`/api/ai/qpg/papers/${currentPaper.id}/pdf/questions`} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-xl bg-[#4E342E] text-white text-xs font-bold flex items-center gap-1">
                <Download className="w-3.5 h-3.5" /> Question Paper PDF
              </a>
              <a href={authUrl(`/api/ai/qpg/papers/${currentPaper.id}/pdf/answers`)} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#D7CCC8] text-[#4E342E] text-xs font-bold flex items-center gap-1">
                <Download className="w-3.5 h-3.5" /> Answer Key PDF
              </a>
              <button onClick={() => handleOpenShare(currentPaper.id)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                <Share2 className="w-3.5 h-3.5" /> Share with Students
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            {(['paper', 'answers', 'audit'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setWbTab(t)}
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${wbTab === t ? 'bg-[#4E342E] text-white' : 'bg-white border border-[#D7CCC8] text-[#4E342E]'}`}
              >
                {t === 'paper' ? `Questions (${currentPaper.questions?.length || 0})` : t === 'answers' ? 'Official Answer Key' : '10-Point Quality Audit'}
              </button>
            ))}
          </div>

          {wbTab === 'paper' && (
            <div className="space-y-3">
              {(currentPaper.questions || []).map((q: any) => (
                <div key={q.id} className="bg-white border border-[#D7CCC8] rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-lg bg-[#4E342E] text-white text-xs font-bold">Q{q.questionNumber}</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#EFEBE9] text-[#4E342E] text-[10px] font-bold">Sec {q.sectionName}</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#FAF7F2] border border-[#D7CCC8] text-[10px] font-bold">{q.questionType}</span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-bold">{q.difficulty}</span>
                      <span className="text-xs font-bold text-[#3E2723]">[{q.marks} Marks]</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setEditingQ({ id: q.id, questionText: q.questionText, marks: q.marks })} className="p-1.5 rounded-lg border border-[#D7CCC8] text-[#4E342E] cursor-pointer" title="Edit"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button
                        onClick={async () => {
                          await apiFetch(`/ai/qpg/papers/${currentPaper.id}/questions/${q.id}/regenerate`, { method: 'POST' });
                          openWorkbench(currentPaper.id);
                        }}
                        className="p-1.5 rounded-lg border border-[#D7CCC8] text-[#4E342E] cursor-pointer"
                        title="AI Regenerate"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={async () => {
                          await apiFetch(`/ai/qpg/papers/${currentPaper.id}/questions/${q.id}`, { method: 'DELETE' });
                          openWorkbench(currentPaper.id);
                        }}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-[#2D1E18] font-medium">{q.questionText}</div>
                  {q.options?.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                      {q.options.map((o: string, idx: number) => (
                        <div key={idx} className="text-[11px] bg-[#FAF7F2] px-2.5 py-1 rounded-lg border border-[#EFEBE9]">
                          ({String.fromCharCode(65 + idx)}) {o}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {wbTab === 'answers' && (
            <div className="space-y-3">
              <button
                onClick={async () => {
                  await apiFetch(`/ai/qpg/papers/${currentPaper.id}/answer-key/generate`, { method: 'POST' });
                  openWorkbench(currentPaper.id);
                }}
                className="px-4 py-2 rounded-xl bg-[#4E342E] text-white text-xs font-bold cursor-pointer"
              >
                Sync / Regenerate Answer Key
              </button>
              {(currentPaper.questions || []).map((q: any) => (
                <div key={q.id} className="bg-white border border-[#D7CCC8] rounded-2xl p-4 space-y-1.5">
                  <div className="font-bold text-xs text-[#2D1E18]">Q{q.questionNumber}: {q.questionText}</div>
                  <div className="text-xs text-emerald-800 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                    <span className="font-bold">Model Answer:</span> {q.answer?.solutionText || 'Not generated yet.'}
                  </div>
                  {q.answer?.rationaleExplanation && (
                    <div className="text-[11px] text-[#6D4C41]">Rationale: {q.answer.rationaleExplanation}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          {wbTab === 'audit' && (
            <div className="bg-white border border-[#D7CCC8] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-[#2D1E18]">Quality & Mark Sanity Audit</h3>
                  {currentPaper.auditReport && (
                    <div className="text-xs font-bold text-emerald-700 mt-0.5">Overall Score: {currentPaper.auditReport.overallScore}%</div>
                  )}
                </div>
                <button
                  onClick={async () => {
                    await apiFetch(`/ai/qpg/papers/${currentPaper.id}/audit`, { method: 'POST' });
                    openWorkbench(currentPaper.id);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#4E342E] text-white text-xs font-bold cursor-pointer"
                >
                  Run Audit
                </button>
              </div>
              <div className="space-y-2">
                {(currentPaper.auditReport?.feedback || []).map((f: any, idx: number) => (
                  <div key={idx} className={`p-3 rounded-xl border text-xs flex items-center justify-between ${f.passed ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
                    <div>
                      <span className="font-bold">{f.rule}</span> — {f.note}
                    </div>
                    <span className="font-extrabold">{f.passed ? 'PASS' : 'FAIL'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: PAPERS LIST */}
      {activeTab === 'papers' && (
        <div className="bg-white border border-[#D7CCC8] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FAF7F2] border-b border-[#EFEBE9] font-extrabold text-xs text-[#2D1E18]">All Question Papers ({papers.length})</div>
          <div className="divide-y divide-[#EFEBE9]">
            {papers.map((p) => (
              <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-xs text-[#2D1E18]">{p.title}</div>
                  <div className="text-[11px] text-[#6D4C41]">{p.boardName} • {p.totalMarks} Marks • {p.status}</div>
                </div>
                <div className="flex items-center gap-2">
                  <a href={`/api/ai/qpg/papers/${p.id}/pdf/questions`} target="_blank" rel="noreferrer" className="px-2.5 py-1 rounded-lg border border-[#D7CCC8] text-xs font-bold text-[#4E342E]">PDF</a>
                  <button onClick={() => openWorkbench(p.id)} className="px-3 py-1 rounded-lg bg-[#4E342E] text-white text-xs font-bold cursor-pointer">Workbench</button>
                  <button
                    onClick={async () => {
                      await apiFetch(`/ai/qpg/papers/${p.id}`, { method: 'DELETE' });
                      loadAll();
                    }}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: SYLLABUS LIBRARY */}
      {activeTab === 'syllabus' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => { setWizStep(1); setActiveTab('create'); }} className="px-4 py-2 rounded-xl bg-[#4E342E] text-white text-xs font-bold cursor-pointer">
              + Upload & Ingest Syllabus
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {syllabi.map((s) => (
              <div key={s.id} className="bg-white border border-[#D7CCC8] rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-md bg-[#EFEBE9] text-[#4E342E] text-[10px] font-bold">{s.ocrApplied ? 'OCR' : s.fileType}</span>
                  <span className="text-[10px] text-[#8D6E63]">{Math.round(s.fileSize / 1024)} KB</span>
                </div>
                <div className="font-bold text-xs text-[#2D1E18]">{s.title}</div>
                <div className="text-[11px] text-[#6D4C41] truncate">{s.originalFileName}</div>
                <div className="flex gap-2 pt-2">
                  <button onClick={() => setViewSyllabusModal(s)} className="flex-1 py-1.5 rounded-lg border border-[#D7CCC8] text-[11px] font-bold text-[#4E342E] cursor-pointer">View Text</button>
                  <button
                    onClick={async () => {
                      await apiFetch(`/ai/qpg/syllabus/${s.id}`, { method: 'DELETE' });
                      loadAll();
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-[11px] cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: QUESTION BANK */}
      {activeTab === 'questions' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4 flex flex-wrap gap-3">
            <input value={qbSearch} onChange={(e) => setQbSearch(e.target.value)} placeholder="Search question text, topic, or subject..." className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#D7CCC8] text-xs" />
            <select value={qbDiff} onChange={(e) => setQbDiff(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D7CCC8] text-xs">
              <option value="ALL">All Difficulties</option>
              <option value="BASIC">Basic</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
            <select value={qbType} onChange={(e) => setQbType(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D7CCC8] text-xs">
              <option value="ALL">All Types</option>
              {['MCQ', 'SHORT_ANSWER', 'LONG_ANSWER', 'NUMERICAL', 'ESSAY'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            {filteredBankQuestions.map((q) => (
              <div key={q.id} className="bg-white border border-[#D7CCC8] rounded-xl p-3.5 text-xs space-y-1">
                <div className="flex justify-between font-bold text-[#4E342E]">
                  <span>{q.paperTitle} • {q.questionType}</span>
                  <span>{q.difficulty} • {q.marks}m</span>
                </div>
                <div className="text-[#2D1E18]">{q.questionText}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: ANSWER KEYS */}
      {activeTab === 'answers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {papers.map((p) => (
            <div key={p.id} className="bg-white border border-[#D7CCC8] rounded-2xl p-4 space-y-2">
              <div className="font-bold text-xs text-[#2D1E18]">{p.title}</div>
              <div className="text-[11px] text-[#6D4C41]">{p.subjectName} • {p.totalMarks} Marks</div>
              <div className="flex gap-2 pt-1">
                <a href={authUrl(`/api/ai/qpg/papers/${p.id}/pdf/answers`)} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-[#4E342E] text-white text-xs font-bold">Download Answer Key PDF</a>
                <button onClick={() => openWorkbench(p.id)} className="px-3 py-1.5 rounded-lg border border-[#D7CCC8] text-xs font-bold text-[#4E342E] cursor-pointer">View in Workbench</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: SHARED LINKS */}
      {activeTab === 'shared' && (
        <div className="bg-white border border-[#D7CCC8] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FAF7F2] border-b border-[#EFEBE9] font-extrabold text-xs text-[#2D1E18]">Shared Question Paper Links ({allSharedLinks.length})</div>
          <div className="divide-y divide-[#EFEBE9]">
            {allSharedLinks.map((l) => (
              <div key={l.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-[#2D1E18]">{l.paperTitle}</div>
                  <div className="text-[11px] text-[#6D4C41]">
                    {l.includeAnswerKey ? 'Answers Visible' : 'Answer Key Locked'} • Views: {l.viewCount} • Expires: {new Date(l.expiresAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/qpg-shared/${l.shareToken}`);
                      setBanner({ type: 'success', text: 'Share link copied!' });
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[#D7CCC8] font-bold text-[#4E342E] cursor-pointer"
                  >
                    Copy Link
                  </button>
                  <a href={`/qpg-shared/${l.shareToken}`} target="_blank" rel="noreferrer" className="px-2.5 py-1 rounded-lg bg-[#4E342E] text-white font-bold">Open</a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: SETTINGS */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-[#D7CCC8] rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[#2D1E18]">Gemini AI Engine Configuration</h3>
            <div className="text-xs text-[#6D4C41]">
              Status: <span className="font-bold">{aiSettings?.isConfigured ? `Configured (${aiSettings.maskedKey})` : 'Not Configured'}</span>
            </div>
            <input type="password" value={apiKeyInput} onChange={(e) => setApiKeyInput(e.target.value)} placeholder="Enter Gemini API Key (AIza...)" className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] text-xs" />
            <select value={modelInput} onChange={(e) => setModelInput(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] text-xs">
              {(aiSettings?.availableModels || []).map((m: any) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  const res = await apiFetch('/ai/qpg/settings/ai/test', {
                    method: 'POST',
                    body: JSON.stringify({ apiKey: apiKeyInput || undefined }),
                  });
                  setTestResult(res);
                }}
                className="px-3.5 py-2 rounded-xl border border-[#D7CCC8] text-xs font-bold text-[#4E342E] cursor-pointer"
              >
                Test AI Connection
              </button>
              <button
                onClick={async () => {
                  await apiFetch('/ai/qpg/settings/ai', {
                    method: 'PUT',
                    body: JSON.stringify({ apiKey: apiKeyInput || undefined, model: modelInput }),
                  });
                  setApiKeyInput('');
                  loadAll();
                  setBanner({ type: 'success', text: 'AI settings saved!' });
                }}
                className="px-4 py-2 rounded-xl bg-[#4E342E] text-white text-xs font-bold cursor-pointer"
              >
                Save AI Configuration
              </button>
            </div>
            {testResult && (
              <div className={`p-2.5 rounded-xl text-xs ${testResult.success ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>
                {testResult.message} ({testResult.latencyMs}ms)
              </div>
            )}
          </div>

          <div className="bg-white border border-[#D7CCC8] rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[#2D1E18]">Institution Header & Branding</h3>
            <input value={instNameInput} onChange={(e) => setInstNameInput(e.target.value)} placeholder="Institution Name" className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] text-xs" />
            <input value={instAddrInput} onChange={(e) => setInstAddrInput(e.target.value)} placeholder="Address / Affiliation" className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] text-xs" />
            <input value={instEmailInput} onChange={(e) => setInstEmailInput(e.target.value)} placeholder="Contact Email" className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] text-xs" />
            <button
              onClick={async () => {
                await apiFetch('/ai/qpg/settings/institution', {
                  method: 'PUT',
                  body: JSON.stringify({ name: instNameInput, address: instAddrInput, contactEmail: instEmailInput }),
                });
                loadAll();
                setBanner({ type: 'success', text: 'Institution branding saved!' });
              }}
              className="px-4 py-2 rounded-xl bg-[#4E342E] text-white text-xs font-bold cursor-pointer"
            >
              Save Institution Details
            </button>
          </div>
        </div>
      )}

      {/* Edit Question Modal */}
      {editingQ && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D7CCC8] rounded-2xl max-w-lg w-full p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[#2D1E18]">Edit Question</h3>
            <textarea value={editingQ.questionText} onChange={(e) => setEditingQ({ ...editingQ, questionText: e.target.value })} rows={4} className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] text-xs" />
            <input type="number" value={editingQ.marks} onChange={(e) => setEditingQ({ ...editingQ, marks: Number(e.target.value) })} className="w-28 px-3 py-1.5 rounded-xl border border-[#D7CCC8] text-xs" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditingQ(null)} className="px-3 py-1.5 rounded-xl border border-[#D7CCC8] text-xs font-bold">Cancel</button>
              <button
                onClick={async () => {
                  await apiFetch(`/ai/qpg/papers/${currentPaper.id}/questions/${editingQ.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ questionText: editingQ.questionText, marks: editingQ.marks }),
                  });
                  setEditingQ(null);
                  openWorkbench(currentPaper.id);
                }}
                className="px-4 py-1.5 rounded-xl bg-[#4E342E] text-white text-xs font-bold"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {shareModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D7CCC8] rounded-2xl max-w-md w-full p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#2D1E18]">Share Paper with Students</h3>
              <button onClick={() => setShareModal(null)}><X className="w-4 h-4" /></button>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#4E342E]">
              <input type="checkbox" checked={includeAnsInShare} onChange={(e) => setIncludeAnsInShare(e.target.checked)} />
              Include Answer Key in shared view
            </label>
            <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#D7CCC8] text-xs font-mono break-all">
              {`${window.location.origin}${shareModal.shareUrl}`}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}${shareModal.shareUrl}`);
                  setBanner({ type: 'success', text: 'Link copied!' });
                }}
                className="px-3.5 py-2 rounded-xl bg-[#4E342E] text-white text-xs font-bold"
              >
                Copy Link
              </button>
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Question Paper: ${window.location.origin}${shareModal.shareUrl}`)}`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Syllabus Text Modal */}
      {viewSyllabusModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D7CCC8] rounded-2xl max-w-2xl w-full p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#2D1E18]">{viewSyllabusModal.title}</h3>
              <button onClick={() => setViewSyllabusModal(null)}><X className="w-4 h-4" /></button>
            </div>
            <textarea readOnly value={viewSyllabusModal.extractedRawText} rows={12} className="w-full px-3 py-2 rounded-xl border border-[#D7CCC8] bg-[#FAF7F2] text-xs font-mono" />
          </div>
        </div>
      )}
    </div>
  );
};
