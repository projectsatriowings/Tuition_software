import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { apiFetch, getAuthToken, getActiveInstituteId } from '../../services/api';
import { StudentMathDoubtAnimation } from '../../components/StudentAnimations';
import {
  Sparkles,
  MessageSquare,
  BookOpen,
  FileText,
  Award,
  Layers,
  Compass,
  BarChart3,
  Send,
  Volume2,
  Copy,
  Printer,
  RefreshCw,
  Flame,
  Trophy,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Bookmark,
  Trash2,
  X,
} from 'lucide-react';

type EduTab = 'qa' | 'explain' | 'summarize' | 'quiz' | 'flashcards' | 'learn' | 'dashboard';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
  followups?: string[];
}

export const EdugenAiPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<EduTab>('qa');
  const [loading, setLoading] = useState(false);

  // Gamification (XP & Streak)
  const [stats, setStats] = useState<{ xp: number; streak: number; masteredCount: number }>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('edugenie_student_stats') || '{}');
      return { xp: saved.xp || 100, streak: saved.streak || 1, masteredCount: saved.masteredCount || 0 };
    } catch {
      return { xp: 100, streak: 1, masteredCount: 0 };
    }
  });

  const addXp = useCallback((amount: number, extraMastered = 0) => {
    setStats((prev) => {
      const next = {
        xp: prev.xp + amount,
        streak: prev.streak,
        masteredCount: prev.masteredCount + extraMastered,
      };
      localStorage.setItem('edugenie_student_stats', JSON.stringify(next));
      return next;
    });
  }, []);

  // Saved AI Notes (Bookmarks)
  const [savedNotes, setSavedNotes] = useState<Array<{ id: string; title: string; content: string; source: string; createdAt: string }>>(() => {
    try {
      return JSON.parse(localStorage.getItem('edugenie_saved_notes') || '[]');
    } catch {
      return [];
    }
  });
  const [showSavedNotes, setShowSavedNotes] = useState(false);

  const saveStudyNote = (title: string, content: string, source: string) => {
    const cleanTitle = (title || 'Study Note').slice(0, 60);
    const next = [
      { id: String(Date.now()), title: cleanTitle, content, source, createdAt: new Date().toLocaleDateString('en-IN') },
      ...savedNotes,
    ].slice(0, 30);
    setSavedNotes(next);
    try {
      localStorage.setItem('edugenie_saved_notes', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const deleteSavedNote = (id: string) => {
    const next = savedNotes.filter((n) => n.id !== id);
    setSavedNotes(next);
    try {
      localStorage.setItem('edugenie_saved_notes', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Tab 1: Q&A
  const [qaGrade, setQaGrade] = useState('');
  const [qaSubject, setQaSubject] = useState('');
  const [qaLang, setQaLang] = useState('english');
  const [qaStyle, setQaStyle] = useState('standard');
  const [qaLength, setQaLength] = useState<'short' | 'normal' | 'detailed'>('detailed');
  const [qaInput, setQaInput] = useState('');
  const [convId, setConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);

  // Tab 2: Explain
  const [expLevel, setExpLevel] = useState('');
  const [expStyle, setExpStyle] = useState('');
  const [expTopic, setExpTopic] = useState('');
  const [expResult, setExpResult] = useState<string | null>(null);

  // Tab 3: Summarize
  const [sumFormat, setSumFormat] = useState('short');
  const [sumLength, setSumLength] = useState('medium');
  const [sumTopic, setSumTopic] = useState('');
  const [sumText, setSumText] = useState('');
  const [sumChecklist, setSumChecklist] = useState(true);
  const [sumPractice, setSumPractice] = useState(false);
  const [sumResult, setSumResult] = useState<string | null>(null);

  // Tab 4: Quiz
  const [quizTopic, setQuizTopic] = useState('');
  const [quizItems, setQuizItems] = useState<any[]>([]);
  const [quizSelections, setQuizSelections] = useState<Record<number, string>>({});
  const [quizChecked, setQuizChecked] = useState<Record<number, boolean>>({});
  const [latestQuizSession, setLatestQuizSession] = useState<any>(null);

  // Tab 5: Flashcards
  const [fcSubject, setFcSubject] = useState('');
  const [fcCount, setFcCount] = useState(5);
  const [fcTopic, setFcTopic] = useState('');
  const [fcDeck, setFcDeck] = useState<any[]>([]);
  const [fcIdx, setFcIdx] = useState(0);
  const [fcFlipped, setFcFlipped] = useState(false);
  const [fcMastered, setFcMastered] = useState(0);
  const [fcReview, setFcReview] = useState(0);

  // Tab 6: Learning Path & Study Plan
  const [learnMode, setLearnMode] = useState<'path' | 'plan'>('path');
  const [learnSubject, setLearnSubject] = useState('');
  const [learnDiff, setLearnDiff] = useState('');
  const [learnTopic, setLearnTopic] = useState('');
  const [learnGoals, setLearnGoals] = useState('');
  const [useQuizSession, setUseQuizSession] = useState(false);
  const [learnResult, setLearnResult] = useState<any>(null);

  const [planSubject, setPlanSubject] = useState('');
  const [planLevel, setPlanLevel] = useState('beginner');
  const [planGoal, setPlanGoal] = useState('');
  const [planTime, setPlanTime] = useState('1 hour / day');
  const [planTargetDate, setPlanTargetDate] = useState('');
  const [planResult, setPlanResult] = useState<string | null>(null);

  // Tab 7: Dashboard
  const [dashboard, setDashboard] = useState<any>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const d = await apiFetch('/ai/edugenie/progress/dashboard');
      setDashboard(d);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text.replace(/[#*`$]/g, ''));
    utt.lang = qaLang === 'tamil' ? 'ta-IN' : 'en-IN';
    window.speechSynthesis.speak(utt);
  };

  const sendQaMessage = async (overrideQuestion?: string) => {
    const q = (overrideQuestion ?? qaInput).trim();
    if (!q || loading) return;
    if (!overrideQuestion) setQaInput('');

    setMessages((prev) => [...prev, { role: 'user', content: q }, { role: 'assistant', content: '' }]);
    setLoading(true);

    const diffValues = ['standard', 'beginner', 'intermediate', 'advanced'];
    const payload = {
      question: q,
      conversation_id: convId || undefined,
      subject: qaSubject || undefined,
      grade_level: qaGrade || undefined,
      language: qaLang,
      difficulty: diffValues.includes(qaStyle) ? qaStyle : 'standard',
      explanation_style: qaStyle,
      response_length: qaLength,
    };

    try {
      const token = getAuthToken();
      const inst = getActiveInstituteId();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (inst) headers['x-institute-id'] = inst;

      const resp = await fetch('/api/ai/edugenie/qa/stream', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!resp.ok || !resp.body) throw new Error('Stream unavailable');
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunkText = decoder.decode(value, { stream: true });
        for (const line of chunkText.split('\n')) {
          if (!line.startsWith('data: ')) continue;
          try {
            const parsed = JSON.parse(line.slice(6));
            if (parsed.chunk) {
              accumulated += parsed.chunk;
              setMessages((prev) => {
                const copy = [...prev];
                copy[copy.length - 1] = { role: 'assistant', content: accumulated };
                return copy;
              });
            }
            if (parsed.done) {
              if (parsed.conversation_id) setConvId(parsed.conversation_id);
              setMessages((prev) => {
                const copy = [...prev];
                copy[copy.length - 1] = {
                  role: 'assistant',
                  content: accumulated,
                  followups: parsed.suggested_followups || [],
                };
                return copy;
              });
            }
          } catch {
            // ignore partial SSE line
          }
        }
      }
      addXp(15);
    } catch {
      try {
        const res = await apiFetch('/ai/edugenie/qa', { method: 'POST', body: JSON.stringify(payload) });
        if (res.conversation_id) setConvId(res.conversation_id);
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = {
            role: 'assistant',
            content: res.answer,
            followups: res.suggested_followups || [],
          };
          return copy;
        });
        addXp(15);
      } catch (err: any) {
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: 'assistant', content: `Error: ${err.message}` };
          return copy;
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = async () => {
    try {
      const res = await apiFetch('/ai/edugenie/qa/new-chat', { method: 'POST' });
      setConvId(res.conversation_id);
    } catch {
      setConvId(null);
    }
    setMessages([]);
  };

  const handleExplain = async (e?: React.FormEvent, topicOverride?: string) => {
    if (e) e.preventDefault();
    const topic = (topicOverride ?? expTopic).trim();
    if (!topic) return;
    setLoading(true);
    try {
      const res = await apiFetch('/ai/edugenie/explain', {
        method: 'POST',
        body: JSON.stringify({ topic, level: expLevel || undefined, style: expStyle || undefined }),
      });
      setExpResult(res.explanation);
      addXp(20);
      await apiFetch('/ai/edugenie/progress/activities', {
        method: 'POST',
        body: JSON.stringify({ activity_type: 'explanation', topic, difficulty: expLevel || undefined }),
      });
      loadDashboard();
    } finally {
      setLoading(false);
    }
  };

  const handleSummarize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sumText.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch('/ai/edugenie/summarize', {
        method: 'POST',
        body: JSON.stringify({
          text: sumText,
          format: sumFormat,
          length: sumLength,
          topic: sumTopic || undefined,
          include_checklist: sumChecklist,
          include_practice_questions: sumPractice,
        }),
      });
      setSumResult(res.summary);
      addXp(20);
      await apiFetch('/ai/edugenie/progress/activities', {
        method: 'POST',
        body: JSON.stringify({ activity_type: 'summary', topic: sumTopic || 'Study Summary' }),
      });
      loadDashboard();
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQuiz = async (e?: React.FormEvent, topicOverride?: string) => {
    if (e) e.preventDefault();
    const t = (topicOverride ?? quizTopic).trim() || 'General Knowledge';
    setLoading(true);
    setQuizSelections({});
    setQuizChecked({});
    try {
      const res = await apiFetch('/ai/edugenie/quiz', { method: 'POST', body: JSON.stringify({ text: t }) });
      setQuizItems(res.quiz || []);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckQuizAnswer = async (idx: number) => {
    if (!quizSelections[idx]) return;
    const nextChecked = { ...quizChecked, [idx]: true };
    setQuizChecked(nextChecked);

    if (Object.keys(nextChecked).length === quizItems.length) {
      const details = quizItems.map((q, i) => ({
        question: q.question,
        selected_answer: quizSelections[i],
        correct_answer: q.answer,
        is_correct: quizSelections[i] === q.answer,
      }));
      const correctCount = details.filter((d) => d.is_correct).length;
      setLatestQuizSession({ topic: quizTopic || 'General Knowledge', details, correctCount, total: quizItems.length });
      addXp(correctCount === quizItems.length ? 50 : 30);
      await apiFetch('/ai/edugenie/progress/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          topic: quizTopic || 'General Knowledge',
          total_questions: quizItems.length,
          correct_answers: correctCount,
          details,
        }),
      });
      loadDashboard();
    }
  };

  const handleGenerateFlashcards = async (e?: React.FormEvent, topicOverride?: string) => {
    if (e) e.preventDefault();
    const t = (topicOverride ?? fcTopic).trim();
    if (!t) return;
    setLoading(true);
    try {
      const res = await apiFetch('/ai/edugenie/flashcards/generate', {
        method: 'POST',
        body: JSON.stringify({ topic: t, subject: fcSubject || undefined, count: fcCount }),
      });
      setFcDeck(res.cards || []);
      setFcIdx(0);
      setFcFlipped(false);
      setFcMastered(0);
      setFcReview(0);
      addXp(20);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateLearningPath = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!learnTopic.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch('/ai/edugenie/learn/recommendations', {
        method: 'POST',
        body: JSON.stringify({
          topic: learnTopic,
          subject: learnSubject || undefined,
          difficulty: learnDiff || undefined,
          goals: learnGoals || undefined,
          quiz_results: useQuizSession && latestQuizSession ? latestQuizSession.details : undefined,
        }),
      });
      setLearnResult(res);
      addXp(25);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStudyPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planGoal.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch('/ai/edugenie/learn/study-plan', {
        method: 'POST',
        body: JSON.stringify({
          goal: planGoal,
          subject: planSubject || undefined,
          level: planLevel,
          available_time: planTime,
          target_date: planTargetDate || undefined,
        }),
      });
      setPlanResult(res.plan);
      await apiFetch('/ai/edugenie/progress/study-plans', {
        method: 'POST',
        body: JSON.stringify({
          goal: planGoal,
          subject: planSubject || undefined,
          level: planLevel,
          available_time: planTime,
          target_date: planTargetDate || undefined,
          total_sessions: 7,
          plan_content: res.plan,
        }),
      });
      addXp(25);
      loadDashboard();
    } finally {
      setLoading(false);
    }
  };

  const activeToolMeta: Record<EduTab, { title: string; hint: string }> = {
    qa: { title: 'AI Chat & Doubt Solver', hint: 'Ask any textbook question, homework doubt, or concept in English, Tamil, or Tanglish.' },
    explain: { title: 'Concept Explainer', hint: 'Get clear step-by-step, analogy-based, or exam-oriented explanations for any topic.' },
    summarize: { title: 'Smart Note Summarizer', hint: 'Paste long textbook paragraphs or lecture notes to turn them into crisp revision points.' },
    quiz: { title: 'Practice Quiz Generator', hint: 'Generate instant multiple-choice practice quizzes on any topic to test your readiness.' },
    flashcards: { title: '3D Active-Recall Flashcards', hint: 'Create interactive flip cards with hints and earn +10 XP for every card you master.' },
    learn: { title: 'Learning Path & Study Plan', hint: 'Build a personalized daily study schedule or an adaptive roadmap based on your quiz scores.' },
    dashboard: { title: 'AI Study Progress Dashboard', hint: 'Track your quiz accuracy, active study plans, and recommended revision topics.' },
  };

  const level = Math.floor(stats.xp / 100) + 1;

  return (
    <div className="space-y-6">
      {/* Dark Violet-Indigo Edugen AI Studio Header */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-950 via-violet-900 to-purple-800 p-5 sm:p-6 text-white shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shadow-inner shrink-0">
              <Sparkles className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/15 text-violet-100 border border-white/20">
                  AI Study Studio &bull; Level {level}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5">
                Edugen AI — Personal Study Tutor
              </h1>
              <p className="text-xs sm:text-sm text-violet-200">
                {activeToolMeta[activeTab].hint}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="px-3.5 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-200 text-xs font-extrabold flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-300" /> {stats.streak} Day Streak
            </div>
            <div className="px-3.5 py-1.5 rounded-full bg-white/15 border border-white/20 text-white text-xs font-extrabold flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-emerald-300" /> {stats.xp} XP
            </div>
            <button
              type="button"
              onClick={() => setShowSavedNotes((s) => !s)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 border transition cursor-pointer ${
                showSavedNotes
                  ? 'bg-white text-violet-950 border-white'
                  : 'bg-white/15 hover:bg-white/25 text-white border-white/25'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" /> Saved Notes ({savedNotes.length})
            </button>
          </div>
        </div>

        {/* Integrated 7-Mode Studio Navigation (Single Clean Row) */}
        <div className="pt-3.5 border-t border-white/15 flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {([
            { id: 'qa', label: 'AI Chat & Q&A', icon: MessageSquare },
            { id: 'explain', label: 'Explain Concept', icon: BookOpen },
            { id: 'summarize', label: 'Summarize Text', icon: FileText },
            { id: 'quiz', label: 'Generate Quiz', icon: Award },
            { id: 'flashcards', label: '3D Flashcards', icon: Layers },
            { id: 'learn', label: 'Learning Path', icon: Compass },
            { id: 'dashboard', label: 'Progress Dashboard', icon: BarChart3 },
          ] as const).map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                activeTab === t.id
                  ? 'bg-white text-violet-950 shadow-md'
                  : 'bg-white/10 text-violet-100 hover:bg-white/20 hover:text-white'
              }`}
            >
              <t.icon className={`w-3.5 h-3.5 ${activeTab === t.id ? 'text-violet-700' : ''}`} /> {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Saved AI Study Notes Drawer */}
      {showSavedNotes && (
        <div className="bg-white border-2 border-violet-200 rounded-3xl p-5 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-violet-600" />
              <h3 className="text-sm font-extrabold text-slate-900">My Saved AI Study Notes ({savedNotes.length})</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowSavedNotes(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {savedNotes.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">
              No saved notes yet. Click <strong>Save Note</strong> on any AI chat answer, explanation, or summary to keep it here!
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {savedNotes.map((note) => (
                <div key={note.id} className="p-3.5 rounded-2xl bg-violet-50/50 border border-violet-100 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-extrabold uppercase text-violet-700">{note.source} &bull; {note.createdAt}</span>
                      <h4 className="text-xs font-extrabold text-slate-900 truncate">{note.title}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSavedNote(note.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      title="Delete Note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 line-clamp-4 whitespace-pre-wrap leading-relaxed">{note.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: AI CHAT & Q&A (2-COLUMN ANIMATED STUDENT STUDIO) */}
      {activeTab === 'qa' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Interactive Chat Canvas (8 cols) */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-5 space-y-4 shadow-sm flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 flex-1">
                <select value={qaGrade} onChange={(e) => setQaGrade(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800">
                  <option value="">Grade: Auto</option>
                  {['primary', 'middle', 'high_school', 'higher_secondary', 'college'].map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
                <select value={qaSubject} onChange={(e) => setQaSubject(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800">
                  <option value="">Subject: All</option>
                  {['Mathematics', 'Science', 'Computer Science', 'English', 'Social Science', 'General'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={qaLang} onChange={(e) => setQaLang(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800">
                  <option value="english">English</option>
                  <option value="tamil">Tamil</option>
                  <option value="tanglish">Tanglish</option>
                </select>
                <select value={qaStyle} onChange={(e) => setQaStyle(e.target.value)} className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800">
                  <option value="standard">Style: Standard</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="eli5">ELI5 (Simple)</option>
                  <option value="socratic">Socratic</option>
                  <option value="exam">Exam-Oriented</option>
                </select>
                <select value={qaLength} onChange={(e) => setQaLength(e.target.value as any)} className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800">
                  <option value="detailed">Length: Detailed</option>
                  <option value="normal">Normal</option>
                  <option value="short">Short</option>
                </select>
              </div>
              <button onClick={handleNewChat} className="px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-xs font-bold text-violet-700 cursor-pointer">
                + New Chat
              </button>
            </div>

            {messages.length === 0 ? (
              <div className="py-4 space-y-5">
                {/* Cute Animated EduGenie Mascot Greeting */}
                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-gradient-to-r from-violet-50 via-indigo-50/70 to-fuchsia-50/50 border border-violet-100">
                  <StudentMathDoubtAnimation className="w-20 h-20 shrink-0" />
                  <div className="text-center sm:text-left">
                    <div className="text-base font-black text-slate-900">Hi! I&apos;m EduGenie — Your Study Buddy</div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Stuck on a math equation or tough concept? Pick a subject card below or type any doubt for step-by-step help!
                    </p>
                  </div>
                </div>

                {/* Color-coded Animated Starter Cards (Zero Empty Whitespace) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { tag: 'Science', prompt: 'Explain photosynthesis with an analogy', color: 'bg-emerald-50/70 border-emerald-200 text-emerald-900', pill: 'bg-emerald-100 text-emerald-800' },
                    { tag: 'Math', prompt: 'Solve step-by-step: 3x + 12 = 27', color: 'bg-blue-50/70 border-blue-200 text-blue-900', pill: 'bg-blue-100 text-blue-800' },
                    { tag: 'Coding', prompt: 'Python for loop vs while loop', color: 'bg-violet-50/70 border-violet-200 text-violet-900', pill: 'bg-violet-100 text-violet-800' },
                    { tag: 'Tamil & Exams', prompt: "Newton's laws in Tamil", color: 'bg-amber-50/70 border-amber-200 text-amber-900', pill: 'bg-amber-100 text-amber-800' },
                  ].map((item) => (
                    <motion.button
                      key={item.prompt}
                      type="button"
                      whileHover={{ y: -2, scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => sendQaMessage(item.prompt)}
                      className={`p-3.5 rounded-2xl border text-left transition shadow-2xs cursor-pointer space-y-1.5 ${item.color}`}
                    >
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider inline-block ${item.pill}`}>
                        {item.tag}
                      </span>
                      <div className="text-xs font-extrabold leading-snug">{item.prompt}</div>
                    </motion.button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3 max-h-[440px] overflow-y-auto pr-1">
                {messages.map((m, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl p-4 text-sm space-y-2.5 ${
                        m.role === 'user'
                          ? 'bg-violet-700 text-white shadow-sm'
                          : 'bg-slate-50 border border-slate-200 text-slate-900'
                      }`}
                    >
                      <div className="whitespace-pre-wrap leading-relaxed">{m.content || (loading ? 'Thinking...' : '')}</div>
                      {m.role === 'assistant' && m.content && (
                        <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-slate-200">
                          <button onClick={() => speakText(m.content)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-violet-700 flex items-center gap-1 cursor-pointer"><Volume2 className="w-3 h-3" /> Listen</button>
                          <button onClick={() => navigator.clipboard.writeText(m.content)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-violet-700 flex items-center gap-1 cursor-pointer"><Copy className="w-3 h-3" /> Copy</button>
                          <button onClick={() => saveStudyNote(messages[idx - 1]?.content || 'AI Chat Note', m.content, 'AI Chat')} className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800 flex items-center gap-1 cursor-pointer"><Bookmark className="w-3 h-3" /> Save Note</button>
                          <button onClick={() => { setFcTopic(messages[idx - 1]?.content || 'Topic'); setActiveTab('flashcards'); handleGenerateFlashcards(undefined, messages[idx - 1]?.content); }} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-violet-700 cursor-pointer">Flashcards</button>
                          <button onClick={() => sendQaMessage(`Explain that more simply: ${messages[idx - 1]?.content || ''}`)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-violet-700 cursor-pointer">Simpler</button>
                          <button onClick={() => sendQaMessage(`Give real-world examples for: ${messages[idx - 1]?.content || ''}`)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-violet-700 cursor-pointer">Examples</button>
                          <button onClick={() => { const t = messages[idx - 1]?.content || 'Topic'; setQuizTopic(t); setActiveTab('quiz'); handleGenerateQuiz(undefined, t); }} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-violet-700 cursor-pointer">Quiz Me</button>
                          <button onClick={() => { setPlanGoal(messages[idx - 1]?.content || ''); setLearnMode('plan'); setActiveTab('learn'); }} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-violet-700 cursor-pointer">Study Plan</button>
                          <button onClick={() => window.print()} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-violet-700 flex items-center gap-1 cursor-pointer"><Printer className="w-3 h-3" /> Print</button>
                        </div>
                      )}
                      {m.followups && m.followups.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {m.followups.map((f, fi) => (
                            <button key={fi} onClick={() => sendQaMessage(f)} className="px-3 py-1 rounded-full bg-white border border-violet-200 text-[11px] font-semibold text-violet-700 hover:bg-violet-50 cursor-pointer">
                              → {f}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <textarea
                value={qaInput}
                onChange={(e) => setQaInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendQaMessage();
                  }
                }}
                rows={2}
                maxLength={5000}
                placeholder="Type your question here... (Press Enter to send)"
                className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:border-violet-500 focus:outline-none resize-none"
              />
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => sendQaMessage()}
                disabled={loading || !qaInput.trim()}
                className="px-6 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold flex items-center gap-1.5 disabled:opacity-50 shadow-sm cursor-pointer"
              >
                <Send className="w-4 h-4" /> Ask
              </motion.button>
            </div>
          </div>

          {/* Right: Cute Animated Study Companion Sidebar (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            {/* Level & XP Progress Card */}
            <div className="p-5 rounded-3xl bg-slate-900 text-white shadow-lg space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-violet-300">
                  Study Rank &bull; Level {level}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300">
                  {stats.xp % 100}/100 XP
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, stats.xp % 100 || 15)}%` }}
                  transition={{ duration: 0.6 }}
                  className="h-full rounded-full bg-gradient-to-r from-violet-400 to-emerald-400"
                />
              </div>
              <p className="text-xs text-slate-300">
                Earn XP by asking doubts, taking quizzes, and mastering 3D flashcards!
              </p>
            </div>

            {/* Quick Tool Shortcuts */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Explore EduGenie Tools
              </h3>
              <div className="space-y-2">
                {[
                  { id: 'explain' as EduTab, title: 'Explain Any Concept', desc: 'Simple analogies & step-by-step guides', icon: BookOpen, cls: 'bg-blue-50 text-blue-700' },
                  { id: 'quiz' as EduTab, title: 'Practice Quiz', desc: 'Test yourself with instant MCQs', icon: Award, cls: 'bg-emerald-50 text-emerald-700' },
                  { id: 'flashcards' as EduTab, title: '3D Flip Flashcards', desc: 'Active recall cards (+10 XP each)', icon: Layers, cls: 'bg-violet-50 text-violet-700' },
                  { id: 'summarize' as EduTab, title: 'Summarize Notes', desc: 'Turn chapters into quick bullet points', icon: FileText, cls: 'bg-amber-50 text-amber-700' },
                ].map((tool) => (
                  <motion.button
                    key={tool.id}
                    type="button"
                    whileHover={{ x: 3 }}
                    onClick={() => setActiveTab(tool.id)}
                    className="w-full p-2.5 rounded-2xl border border-slate-200 hover:border-violet-300 bg-slate-50/70 hover:bg-white flex items-center gap-3 text-left transition cursor-pointer"
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tool.cls}`}>
                      <tool.icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900">{tool.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">{tool.desc}</div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EXPLAIN CONCEPT */}
      {activeTab === 'explain' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
          <form onSubmit={(e) => handleExplain(e)} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select value={expLevel} onChange={(e) => setExpLevel(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-800">
              <option value="">Level: Auto</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <select value={expStyle} onChange={(e) => setExpStyle(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-800">
              <option value="">Style: Standard</option>
              <option value="simple explanation">Simple Explanation</option>
              <option value="step-by-step explanation">Step-by-Step</option>
              <option value="real-world example">Real-World Example</option>
              <option value="analogy-based explanation">Analogy-Based</option>
              <option value="exam-oriented explanation">Exam-Oriented</option>
            </select>
            <input value={expTopic} onChange={(e) => setExpTopic(e.target.value)} placeholder="Concept / Topic (e.g., Photosynthesis)" className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900" required />
            <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold shadow-sm cursor-pointer">
              {loading ? 'Explaining...' : 'Explain Concept'}
            </button>
          </form>
          {!expResult && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-500">Try a topic:</span>
              {['HTML Semantic Tags', 'Pythagoras Theorem', 'Ohm’s Law', 'Active vs Passive Voice'].map((t) => (
                <button key={t} type="button" onClick={() => { setExpTopic(t); handleExplain(undefined, t); }} className="px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-700 font-bold hover:bg-violet-100 cursor-pointer">
                  {t}
                </button>
              ))}
            </div>
          )}
          {expResult && (
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap gap-2">
                <button onClick={() => speakText(expResult)} className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-violet-700 flex items-center gap-1 cursor-pointer"><Volume2 className="w-3.5 h-3.5" /> Listen</button>
                <button onClick={() => saveStudyNote(expTopic || 'Concept Explanation', expResult, 'Concept Explainer')} className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-1 cursor-pointer"><Bookmark className="w-3.5 h-3.5" /> Save Note</button>
                <button onClick={() => window.print()} className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-violet-700 flex items-center gap-1 cursor-pointer"><Printer className="w-3.5 h-3.5" /> Print</button>
              </div>
              <div className="text-sm whitespace-pre-wrap text-slate-900 leading-relaxed">{expResult}</div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SUMMARIZE TEXT */}
      {activeTab === 'summarize' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
          <form onSubmit={handleSummarize} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select value={sumFormat} onChange={(e) => setSumFormat(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-800">
                <option value="short">Short Summary</option>
                <option value="detailed">Detailed Summary</option>
                <option value="revision_notes">Revision Notes</option>
                <option value="key_concepts">Key Concepts</option>
                <option value="important_points">Important Points</option>
                <option value="step_by_step">Step-by-Step</option>
              </select>
              <select value={sumLength} onChange={(e) => setSumLength(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-800">
                <option value="short">Length: Short</option>
                <option value="medium">Length: Medium</option>
                <option value="detailed">Length: Detailed</option>
              </select>
              <input value={sumTopic} onChange={(e) => setSumTopic(e.target.value)} placeholder="Focus Topic (optional)" className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900" />
            </div>
            <textarea value={sumText} onChange={(e) => setSumText(e.target.value)} rows={5} placeholder="Paste chapter text or lecture notes here..." className="w-full px-4 py-3 rounded-2xl border border-slate-300 bg-slate-50 text-sm text-slate-900" required />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-violet-700">
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={sumChecklist} onChange={(e) => setSumChecklist(e.target.checked)} /> Include Revision Checklist</label>
                <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={sumPractice} onChange={(e) => setSumPractice(e.target.checked)} /> Include Practice Questions</label>
              </div>
              <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold shadow-sm cursor-pointer">
                {loading ? 'Summarizing...' : 'Summarize Material'}
              </button>
            </div>
          </form>
          {sumResult && (
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap gap-2">
                <button onClick={() => speakText(sumResult)} className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-violet-700 flex items-center gap-1 cursor-pointer"><Volume2 className="w-3.5 h-3.5" /> Listen</button>
                <button onClick={() => saveStudyNote(sumTopic || 'Summarized Notes', sumResult, 'Smart Summarizer')} className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-1 cursor-pointer"><Bookmark className="w-3.5 h-3.5" /> Save Note</button>
              </div>
              <div className="text-sm whitespace-pre-wrap text-slate-900 leading-relaxed">{sumResult}</div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: GENERATE QUIZ */}
      {activeTab === 'quiz' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
          <form onSubmit={(e) => handleGenerateQuiz(e)} className="flex flex-col sm:flex-row gap-2.5">
            <input value={quizTopic} onChange={(e) => setQuizTopic(e.target.value)} placeholder="Topic for practice quiz (e.g., Pythagoras Theorem)" className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900" required />
            <button type="submit" disabled={loading} className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold shadow-sm cursor-pointer">
              {loading ? 'Generating...' : 'Generate Quiz'}
            </button>
          </form>
          {quizItems.length === 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-500">Quick Quiz Topics:</span>
              {['HTML Basics', 'Quadratic Equations', 'Newton’s Laws', 'Human Nervous System'].map((t) => (
                <button key={t} type="button" onClick={() => { setQuizTopic(t); handleGenerateQuiz(undefined, t); }} className="px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-700 font-bold hover:bg-violet-100 cursor-pointer">
                  {t}
                </button>
              ))}
            </div>
          )}

          {quizItems.map((q, idx) => {
            const isDone = quizChecked[idx];
            const isCorrect = quizSelections[idx] === q.answer;
            return (
              <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-violet-50/50 space-y-2.5">
                <div className="font-bold text-xs text-slate-900">{idx + 1}. {q.question}</div>
                <div className="space-y-1.5">
                  {(q.options || []).map((opt: string, oi: number) => (
                    <label key={oi} className="flex items-center gap-2 text-xs bg-white px-3 py-2 rounded-lg border border-slate-100 cursor-pointer">
                      <input type="radio" name={`q-${idx}`} disabled={isDone} checked={quizSelections[idx] === opt} onChange={() => setQuizSelections((p) => ({ ...p, [idx]: opt }))} />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {!isDone ? (
                  <button onClick={() => handleCheckQuizAnswer(idx)} disabled={!quizSelections[idx]} className="px-3.5 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer">
                    Check Answer
                  </button>
                ) : (
                  <div className={`text-xs font-bold flex items-center gap-1.5 ${isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    {isCorrect ? 'Correct!' : `Incorrect. Correct answer: ${q.answer}`}
                  </div>
                )}
              </div>
            );
          })}

          {latestQuizSession && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-bold text-emerald-900">
                Quiz Completed: {latestQuizSession.correctCount}/{latestQuizSession.total} scored!
              </div>
              <button
                onClick={() => {
                  setLearnTopic(latestQuizSession.topic);
                  setUseQuizSession(true);
                  setLearnMode('path');
                  setActiveTab('learn');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-bold cursor-pointer"
              >
                Get Adaptive Recommendations from this Quiz →
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: 3D FLASHCARDS */}
      {activeTab === 'flashcards' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          <form onSubmit={(e) => handleGenerateFlashcards(e)} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input value={fcSubject} onChange={(e) => setFcSubject(e.target.value)} placeholder="Subject (optional)" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <select value={fcCount} onChange={(e) => setFcCount(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-slate-200 text-xs">
              <option value={3}>3 Cards</option>
              <option value={5}>5 Cards</option>
              <option value={8}>8 Cards</option>
            </select>
            <input value={fcTopic} onChange={(e) => setFcTopic(e.target.value)} placeholder="Topic for Flashcards" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" required />
            <button type="submit" disabled={loading} className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer">
              {loading ? 'Creating...' : 'Create Deck'}
            </button>
          </form>

          {fcDeck.length > 0 && (
            <div className="max-w-xl mx-auto space-y-4">
              <div className="flex justify-between text-xs font-bold text-slate-500">
                <span>Card {fcIdx + 1} of {fcDeck.length}</span>
                <span>Mastered: {fcMastered} • Review: {fcReview}</span>
              </div>
              <motion.div
                onClick={() => setFcFlipped((f) => !f)}
                animate={{ rotateY: fcFlipped ? 180 : 0 }}
                transition={{ duration: 0.45, type: 'spring', stiffness: 260, damping: 22 }}
                style={{ transformStyle: 'preserve-3d' }}
                className="min-h-[210px] p-6 rounded-2xl border-2 border-violet-200 bg-gradient-to-br from-violet-50/70 via-white to-fuchsia-50/40 flex flex-col items-center justify-center text-center cursor-pointer shadow-md hover:shadow-lg transition-shadow"
              >
                <div style={{ transform: fcFlipped ? 'rotateY(180deg)' : 'none' }}>
                  <div className="text-[10px] font-bold uppercase text-violet-500 mb-2">
                    {fcFlipped ? 'Answer (Back)' : 'Prompt (Front) — Click to Flip'}
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {fcFlipped ? fcDeck[fcIdx].back : fcDeck[fcIdx].front}
                  </div>
                  {!fcFlipped && fcDeck[fcIdx].hint && (
                    <div className="text-[11px] text-slate-500 mt-3 italic">Hint: {fcDeck[fcIdx].hint}</div>
                  )}
                </div>
              </motion.div>
              <div className="flex flex-wrap justify-center gap-2">
                <button onClick={() => { setFcIdx((i) => Math.max(0, i - 1)); setFcFlipped(false); }} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold cursor-pointer">Previous</button>
                <button onClick={() => setFcFlipped((f) => !f)} className="px-3 py-1.5 rounded-lg bg-slate-100 text-violet-700 text-xs font-bold cursor-pointer">Flip Card</button>
                <button onClick={() => { setFcReview((r) => r + 1); setFcIdx((i) => (i + 1) % fcDeck.length); setFcFlipped(false); }} className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold cursor-pointer">Review Again</button>
                <button onClick={() => { setFcMastered((m) => m + 1); addXp(10, 1); setFcIdx((i) => (i + 1) % fcDeck.length); setFcFlipped(false); }} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">Mastered (+10 XP)</button>
                <button onClick={() => { setFcIdx((i) => (i + 1) % fcDeck.length); setFcFlipped(false); }} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold cursor-pointer">Next</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: LEARNING PATH & STUDY PLAN */}
      {activeTab === 'learn' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex gap-2">
            <button onClick={() => setLearnMode('path')} className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${learnMode === 'path' ? 'bg-violet-600 text-white' : 'bg-violet-50/50 border border-slate-200 text-violet-600'}`}>
              Adaptive Learning Path
            </button>
            <button onClick={() => setLearnMode('plan')} className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${learnMode === 'plan' ? 'bg-violet-600 text-white' : 'bg-violet-50/50 border border-slate-200 text-violet-600'}`}>
              Personalized Study Plan
            </button>
          </div>

          {learnMode === 'path' ? (
            <form onSubmit={handleGenerateLearningPath} className="space-y-3">
              {latestQuizSession && (
                <label className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                  <input type="checkbox" checked={useQuizSession} onChange={(e) => setUseQuizSession(e.target.checked)} />
                  Adapt recommendations using my latest quiz ({latestQuizSession.correctCount}/{latestQuizSession.total})
                </label>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input value={learnSubject} onChange={(e) => setLearnSubject(e.target.value)} placeholder="Subject (optional)" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <select value={learnDiff} onChange={(e) => setLearnDiff(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs">
                  <option value="">Target Level: Auto</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
                <input value={learnTopic} onChange={(e) => setLearnTopic(e.target.value)} placeholder="Topic *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" required />
              </div>
              <input value={learnGoals} onChange={(e) => setLearnGoals(e.target.value)} placeholder="Goals (optional, e.g., Score 90%+ in upcoming unit test)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer">
                {loading ? 'Generating Roadmap...' : 'Generate Adaptive Path'}
              </button>
              {learnResult && (
                <div className="p-4 rounded-xl bg-violet-50/50 border border-slate-200 text-xs whitespace-pre-wrap text-slate-900">
                  {learnResult.recommendation}
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleCreateStudyPlan} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input value={planSubject} onChange={(e) => setPlanSubject(e.target.value)} placeholder="Subject Area (optional)" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
                <select value={planLevel} onChange={(e) => setPlanLevel(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs">
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <input value={planGoal} onChange={(e) => setPlanGoal(e.target.value)} placeholder="Primary Learning Goal *" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" required />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <select value={planTime} onChange={(e) => setPlanTime(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs">
                  <option value="30 minutes / day">30 minutes / day</option>
                  <option value="1 hour / day">1 hour / day</option>
                  <option value="2 hours / day">2 hours / day</option>
                  <option value="5 hours / week">5 hours / week</option>
                  <option value="Weekend sprint (8 hours)">Weekend sprint (8 hours)</option>
                </select>
                <input value={planTargetDate} onChange={(e) => setPlanTargetDate(e.target.value)} placeholder="Target Timeframe (optional)" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>
              <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer">
                {loading ? 'Building Plan...' : 'Create & Save Study Plan'}
              </button>
              {planResult && (
                <div className="p-4 rounded-xl bg-violet-50/50 border border-slate-200 text-xs whitespace-pre-wrap text-slate-900">
                  {planResult}
                </div>
              )}
            </form>
          )}
        </div>
      )}

      {/* TAB 7: PROGRESS DASHBOARD */}
      {activeTab === 'dashboard' && dashboard && (
        <div className="space-y-4">
          <div className="flex justify-end gap-2">
            <button onClick={loadDashboard} className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-violet-600 flex items-center gap-1 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              onClick={async () => {
                if (!window.confirm('Reset your AI study progress?')) return;
                await apiFetch('/ai/edugenie/progress/reset', { method: 'POST' });
                loadDashboard();
              }}
              className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Progress
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-[11px] font-bold text-slate-400">Quizzes Taken</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{dashboard.total_quizzes}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-[11px] font-bold text-slate-400">Average Score</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{dashboard.average_quiz_score}%</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-[11px] font-bold text-slate-400">Best Score</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">{dashboard.best_quiz_score}%</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-[11px] font-bold text-slate-400">Topics Studied</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{dashboard.completed_topics_count}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
              <h3 className="text-xs font-extrabold text-slate-900">Active Study Plans</h3>
              {(dashboard.active_study_plans || []).length === 0 ? (
                <div className="text-xs text-slate-500">No active study plans yet.</div>
              ) : (
                dashboard.active_study_plans.map((p: any) => (
                  <div key={p.id} className="p-3 rounded-xl bg-violet-50/50 border border-slate-100 space-y-1.5 text-xs">
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>{p.goal}</span>
                      <span>{p.completed_sessions}/{p.total_sessions} ({p.progress_percentage}%)</span>
                    </div>
                    <button
                      onClick={async () => {
                        await apiFetch(`/ai/edugenie/progress/study-plans/${p.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ completed_sessions: p.completed_sessions + 1 }),
                        });
                        loadDashboard();
                      }}
                      disabled={p.completed_sessions >= p.total_sessions}
                      className="px-2.5 py-1 rounded-lg bg-violet-600 text-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Mark Next Session Done
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
              <h3 className="text-xs font-extrabold text-slate-900">Recommended Practice</h3>
              {(dashboard.recommended_practice || []).map((r: any, idx: number) => (
                <div key={idx} className="p-3 rounded-xl bg-violet-50/50 border border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{r.topic}</div>
                    <div className="text-[11px] text-slate-500">{r.reason}</div>
                  </div>
                  <button
                    onClick={() => {
                      setExpTopic(r.topic);
                      setActiveTab('explain');
                      handleExplain(undefined, r.topic);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-violet-600 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    Study →
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
