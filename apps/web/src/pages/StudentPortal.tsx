import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../services/api';
import { StudentAvatar } from '../components/StudentAvatar';
import {
  StudentStudyBuddyAnimation,
  StudentTabletReaderAnimation,
  StudentFocusBadgeAnimation,
} from '../components/StudentAnimations';
import {
  GraduationCap,
  Calendar,
  Clock,
  CheckCircle,
  Building,
  Users,
  Sparkles,
  BookOpen,
  FileText,
  HelpCircle,
  ArrowRight,
  Award,
  MessageSquare,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';

interface StudyTask {
  id: string;
  text: string;
  done: boolean;
}

export const StudentPortal: React.FC = () => {
  const navigate = useNavigate();

  const formatKolkataDateTime = (dateString?: string | null) => {
    if (!dateString) return 'Not available';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return 'Not available';
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  };

  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBatchFilter, setSelectedBatchFilter] = useState<string>('ALL');
  const [recentMaterials, setRecentMaterials] = useState<any[]>([]);
  const [recentHomework, setRecentHomework] = useState<any[]>([]);
  const [recentQuizzes, setRecentQuizzes] = useState<any[]>([]);
  const [recentExams, setRecentExams] = useState<any[]>([]);

  // Built-in Pomodoro Focus Timer
  const [timerMode, setTimerMode] = useState<'FOCUS' | 'SPRINT' | 'BREAK'>('FOCUS');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [sessionsDone, setSessionsDone] = useState<number>(0);

  // Built-in Daily Study Checklist (persisted per student)
  const [studyTasks, setStudyTasks] = useState<StudyTask[]>([]);
  const [newTaskText, setNewTaskText] = useState<string>('');

  useEffect(() => {
    async function loadStudentData() {
      try {
        setLoading(true);
        const [profRes, matRes, hwRes, quizRes, examRes] = await Promise.allSettled([
          apiFetch('/students/my/profile'),
          apiFetch('/materials'),
          apiFetch('/homework'),
          apiFetch('/quizzes'),
          apiFetch('/exams'),
        ]);

        if (profRes.status === 'fulfilled' && profRes.value.success && profRes.value.data?.student) {
          const st = profRes.value.data.student;
          setStudent(st);
          try {
            const saved = localStorage.getItem(`student_study_tasks_${st.id}`);
            if (saved) {
              setStudyTasks(JSON.parse(saved));
            } else {
              setStudyTasks([
                { id: '1', text: 'Review today’s class notes', done: false },
                { id: '2', text: 'Practice 5 questions with Edugen AI', done: false },
              ]);
            }
          } catch {
            // ignore storage errors
          }
        } else {
          setError('Student record not found');
        }

        if (matRes.status === 'fulfilled' && matRes.value.success) {
          setRecentMaterials((matRes.value.data?.materials || []).slice(0, 4));
        }

        if (hwRes.status === 'fulfilled' && hwRes.value.success) {
          setRecentHomework((hwRes.value.data?.homework || []).slice(0, 4));
        }

        if (quizRes.status === 'fulfilled' && quizRes.value.success) {
          setRecentQuizzes((quizRes.value.data?.quizzes || []).slice(0, 4));
        }

        if (examRes.status === 'fulfilled' && examRes.value.success) {
          setRecentExams((examRes.value.data?.exams || []).slice(0, 4));
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    }

    loadStudentData();
  }, []);

  // Pomodoro tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          if (timerMode !== 'BREAK') setSessionsDone((s) => s + 1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerMode]);

  const switchTimerMode = (mode: 'FOCUS' | 'SPRINT' | 'BREAK') => {
    setTimerRunning(false);
    setTimerMode(mode);
    setSecondsLeft(mode === 'FOCUS' ? 25 * 60 : mode === 'SPRINT' ? 15 * 60 : 5 * 60);
  };

  const persistTasks = (next: StudyTask[]) => {
    setStudyTasks(next);
    if (student?.id) {
      try {
        localStorage.setItem(`student_study_tasks_${student.id}`, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    }
  };

  const handleAddStudyTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    persistTasks([...studyTasks, { id: String(Date.now()), text: newTaskText.trim(), done: false }]);
    setNewTaskText('');
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400 text-sm flex items-center justify-center gap-3">
        <div className="w-4 h-4 rounded-full bg-violet-500 animate-ping"></div>
        <span>Loading Student Learning Hub...</span>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="p-8 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm text-center">
        {error || 'No active student profile linked to this account. Please contact institute administration.'}
      </div>
    );
  }

  // Group active enrollments by batch
  const batchMap = new Map<string, { batch: any; subjects: Array<{ id: string; name: string; code?: string; teacherName?: string }> }>();
  for (const enr of student.enrollments || []) {
    if (enr.batch) {
      if (!batchMap.has(enr.batch.id)) {
        batchMap.set(enr.batch.id, { batch: enr.batch, subjects: [] });
      }
      if (enr.subject) {
        const bs = (enr.batch.batchSubjects || []).find((x: any) => x.subjectId === enr.subject.id);
        const teacherName = bs?.staffProfile?.user?.fullName || null;
        const exists = batchMap.get(enr.batch.id)!.subjects.some((s) => s.id === enr.subject.id);
        if (!exists) {
          batchMap.get(enr.batch.id)!.subjects.push({
            id: enr.subject.id,
            name: enr.subject.name,
            code: enr.subject.code,
            teacherName,
          });
        }
      }
    }
  }
  const enrolledBatches = Array.from(batchMap.values());
  const attendanceEvents = student?.attendanceEvents || [];
  const filteredAttendanceEvents =
    selectedBatchFilter === 'ALL'
      ? attendanceEvents
      : attendanceEvents.filter((evt: any) => evt.batchId === selectedBatchFilter);

  const pendingHomeworkCount = recentHomework.filter((h) => !h.isSubmitted).length;
  const completedTasksCount = studyTasks.filter((t) => t.done).length;
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      {/* Executive Student Hub Banner + Quick Launchpad */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-indigo-950 via-violet-900 to-purple-800 text-white shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="relative shrink-0">
              <StudentAvatar
                studentId={student.id}
                photoUrl={student.photoUrl || student.profilePhotoUrl}
                name={`${student.firstName} ${student.lastName}`}
                size="xl"
                className="ring-4 ring-white/25 shadow-xl rounded-2xl"
              />
              <span
                className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-indigo-950"
                title="Enrolled & Active"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> Enrolled Student
                </span>
                <span className="text-xs font-mono text-violet-200">
                  Adm: <strong className="text-white">{student.admissionNumber}</strong>
                </span>
                {student.rollNumber && (
                  <span className="text-xs font-mono text-violet-200">
                    Roll: <strong className="text-white">{student.rollNumber}</strong>
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white mt-1 tracking-tight">
                Welcome, {student.firstName} {student.lastName}
              </h1>
              <p className="text-xs sm:text-sm text-violet-200 mt-0.5 flex items-center gap-2">
                <Building className="w-3.5 h-3.5" />
                <span>{student.institute?.name} ({student.institute?.code})</span>
                <span>•</span>
                <span>Joined {formatKolkataDateTime(student.createdAt)}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            <div className="hidden sm:flex items-center justify-center p-1.5 rounded-2xl bg-white/10 border border-white/15">
              <StudentStudyBuddyAnimation className="w-14 h-14" />
            </div>
            <div className="px-4 py-2 rounded-2xl bg-white/10 border border-white/15 text-right">
              <span className="text-[10px] uppercase font-bold text-violet-200 block">Active Batches</span>
              <span className="text-base font-black text-white">
                {enrolledBatches.length > 0 ? `${enrolledBatches.length} Batch${enrolledBatches.length > 1 ? 'es' : ''}` : 'None'}
              </span>
            </div>
          </div>
        </div>

        {/* 1-Click Student Quick Launchpad */}
        <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-2">
          {[
            { label: 'Ask Edugen AI Tutor', path: '/edugen_ai', icon: Sparkles, primary: true },
            { label: 'Study Materials', path: '/materials', icon: BookOpen },
            { label: 'Homework', path: '/homework', icon: FileText },
            { label: 'Exams & Results', path: '/exams', icon: Award },
            { label: 'Academic Progress', path: '/progress_reviews', icon: TrendingUp },
            { label: 'Message Teachers', path: '/messaging', icon: MessageSquare },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.path}
                type="button"
                onClick={() => navigate(btn.path)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  btn.primary
                    ? 'bg-white text-violet-950 hover:bg-violet-50 shadow-md'
                    : 'bg-white/15 text-white hover:bg-white/25 border border-white/15'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Clickable Snapshot KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => navigate('/materials')}
          className="text-left p-4 rounded-2xl bg-white border border-slate-200 border-l-4 border-l-violet-600 shadow-sm hover:shadow-md transition cursor-pointer"
        >
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block">Study Materials</span>
          <span className="text-2xl font-black text-slate-900 block mt-1">{recentMaterials.length}</span>
          <span className="text-xs font-semibold text-violet-700 flex items-center gap-1 mt-1">
            Browse notes &amp; PDFs <ArrowRight className="w-3 h-3" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/homework')}
          className="text-left p-4 rounded-2xl bg-white border border-slate-200 border-l-4 border-l-amber-500 shadow-sm hover:shadow-md transition cursor-pointer"
        >
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block">Pending Homework</span>
          <span className="text-2xl font-black text-amber-700 block mt-1">{pendingHomeworkCount}</span>
          <span className="text-xs font-semibold text-amber-700 flex items-center gap-1 mt-1">
            View assignments <ArrowRight className="w-3 h-3" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/exams')}
          className="text-left p-4 rounded-2xl bg-white border border-slate-200 border-l-4 border-l-indigo-600 shadow-sm hover:shadow-md transition cursor-pointer"
        >
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block">Exams &amp; Tests</span>
          <span className="text-2xl font-black text-indigo-700 block mt-1">{recentExams.length}</span>
          <span className="text-xs font-semibold text-indigo-700 flex items-center gap-1 mt-1">
            Schedule &amp; results <ArrowRight className="w-3 h-3" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/edugen_ai')}
          className="text-left p-4 rounded-2xl bg-white border border-slate-200 border-l-4 border-l-emerald-500 shadow-sm hover:shadow-md transition cursor-pointer"
        >
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block">Available Quizzes</span>
          <span className="text-2xl font-black text-emerald-700 block mt-1">{recentQuizzes.length}</span>
          <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1 mt-1">
            Practice with AI <ArrowRight className="w-3 h-3" />
          </span>
        </button>
      </div>

      {/* Main 2-Column Student Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN (8 cols): Curriculum, Exams, Batches, Guardians & Attendance */}
        <div className="lg:col-span-8 space-y-6">
          {/* Curriculum Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Recent Study Materials */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-violet-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <BookOpen className="w-4 h-4" /> Recent Study Materials
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/materials')}
                  className="text-xs font-bold text-violet-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  View All <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              {recentMaterials.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1.5">
                  <StudentTabletReaderAnimation className="w-16 h-16 mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">No materials published yet.</p>
                  <button
                    type="button"
                    onClick={() => navigate('/edugen_ai')}
                    className="text-xs font-bold text-violet-700 hover:underline cursor-pointer"
                  >
                    Ask Edugen AI Tutor for study notes →
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentMaterials.map((m: any) => (
                    <div
                      key={m.id}
                      onClick={() => navigate('/materials')}
                      className="p-2.5 rounded-xl bg-violet-50/60 hover:bg-violet-50 border border-violet-100 flex items-center justify-between text-xs cursor-pointer transition"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-bold text-slate-900 truncate">{m.title}</p>
                        <span className="text-[11px] text-slate-500">{m.batch?.name} • {m.type}</span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white text-violet-700 border border-violet-200 shrink-0">
                        {m.type}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Homework & Assigned Tasks */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-violet-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <FileText className="w-4 h-4" /> Homework &amp; Tasks
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/homework')}
                  className="text-xs font-bold text-violet-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  Open <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              {recentHomework.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1.5">
                  <StudentStudyBuddyAnimation className="w-14 h-14 mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">No homework assignments due right now.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentHomework.map((hw: any) => {
                    const isGraded = hw.studentStatus === 'GRADED' || Boolean(hw.grade);
                    const isOverdue = hw.studentStatus === 'OVERDUE' || (hw.isOverdue && !hw.isSubmitted);
                    return (
                      <div
                        key={hw.id}
                        onClick={() => navigate('/homework')}
                        className="p-2.5 rounded-xl bg-slate-50 hover:bg-violet-50/50 border border-slate-200 flex items-center justify-between text-xs cursor-pointer transition"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-bold text-slate-900 truncate">{hw.title}</p>
                          <span className="text-[11px] text-slate-500">
                            Due: {hw.dueDate ? new Date(hw.dueDate).toLocaleDateString('en-IN') : 'No date'}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${
                            isGraded
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : isOverdue
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : hw.isSubmitted
                              ? 'bg-blue-100 text-blue-800 border-blue-300'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                          }`}
                        >
                          {isGraded ? `Graded (${hw.grade})` : hw.isSubmitted ? 'Submitted' : isOverdue ? 'Overdue' : 'Pending'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Exams & Results */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-indigo-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <Award className="w-4 h-4" /> Exams &amp; Results
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/exams')}
                  className="text-xs font-bold text-indigo-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  View All <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              {recentExams.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center">
                  <p className="text-xs font-semibold text-slate-600">No upcoming exams scheduled.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentExams.map((ex: any) => (
                    <div
                      key={ex.id}
                      onClick={() => navigate('/exams')}
                      className="p-2.5 rounded-xl bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100 flex items-center justify-between text-xs cursor-pointer transition"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-bold text-slate-900 truncate">{ex.title}</p>
                        <span className="text-[11px] text-slate-500">
                          {ex.examDate ? new Date(ex.examDate).toLocaleDateString('en-IN') : ''} • Max: {ex.maxMarks}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white text-indigo-700 border border-indigo-200 shrink-0">
                        {ex.status?.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Available Quizzes */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-emerald-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <HelpCircle className="w-4 h-4" /> Available Quizzes
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/edugen_ai')}
                  className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  AI Quiz <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              {recentQuizzes.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600">No active batch quizzes.</p>
                  <button
                    type="button"
                    onClick={() => navigate('/edugen_ai')}
                    className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    Generate a practice quiz in Edugen AI →
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentQuizzes.map((q: any) => (
                    <div key={q.id} className="p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-200/60 flex items-center justify-between text-xs">
                      <div className="min-w-0 pr-2">
                        <p className="font-bold text-slate-900 truncate">{q.title}</p>
                        <span className="text-[11px] text-emerald-800">
                          {q.durationMinutes ? `${q.durationMinutes} mins • ` : ''}{q._count?.questions || 0} Questions
                        </span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0">
                        {q.myAttempt ? 'Completed' : 'Available'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* My Active Batches & Subjects (Dedicated Card) */}
          <div className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-sm sm:text-base">
                <GraduationCap className="w-5 h-5 text-violet-300" />
                <span>My Active Batches &amp; Subjects</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 text-violet-200">
                {enrolledBatches.length} Enrolled Batch{enrolledBatches.length > 1 ? 'es' : ''}
              </span>
            </div>

            <div className="p-5 sm:p-6">
              {enrolledBatches.length === 0 ? (
                <div className="p-4 rounded-2xl bg-violet-50/60 border border-violet-100 text-xs text-slate-500 text-center">
                  No active batch allocations found for this student.
                </div>
              ) : (
                <div className="space-y-4">
                  {enrolledBatches.map(({ batch, subjects }) => (
                    <div key={batch.id} className="p-4 rounded-2xl bg-violet-50/50 border border-violet-100 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-violet-100">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-black text-slate-900 text-base">{batch.name}</h4>
                            {batch.code && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white border border-violet-200 text-violet-700">
                                {batch.code}
                              </span>
                            )}
                          </div>
                          {batch.academicYear && (
                            <span className="text-xs text-slate-500 font-medium">Academic Year: {batch.academicYear}</span>
                          )}
                        </div>
                        {batch.schedule && (
                          <div className="px-3 py-1 rounded-xl bg-white border border-violet-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5 self-start sm:self-auto">
                            <Calendar className="w-3.5 h-3.5 text-violet-600" />
                            <span>{batch.schedule}</span>
                          </div>
                        )}
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-extrabold text-slate-500 tracking-wider block mb-2">
                          Allocated Subjects &amp; Teachers
                        </span>
                        {subjects.length === 0 ? (
                          <span className="text-xs text-slate-500 italic">Standard batch curriculum</span>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {subjects.map((sub) => (
                              <div
                                key={sub.id}
                                className="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <span className="font-extrabold text-slate-900 block truncate">{sub.name}</span>
                                  <span className="text-[11px] text-slate-500">
                                    {sub.teacherName ? `Teacher: ${sub.teacherName}` : 'Assigned Curriculum'}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => navigate('/materials')}
                                  className="px-2.5 py-1 rounded-lg bg-violet-50 hover:bg-violet-600 text-violet-700 hover:text-white text-[11px] font-bold transition shrink-0 cursor-pointer"
                                >
                                  Notes
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 2-Column Split: Linked Guardians & Recent Attendance Activity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Linked Guardians Card */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                  <Users className="w-4 h-4 text-violet-600" />
                  <span>Linked Guardians</span>
                </div>
              </div>

              {!student.parentRelations || student.parentRelations.length === 0 ? (
                <p className="text-xs text-slate-500 italic p-3 bg-slate-50 rounded-xl border border-slate-200">
                  No guardians linked yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {student.parentRelations.map((rel: any, idx: number) => {
                    const gName = rel.parent?.user?.fullName || 'Parent';
                    return (
                      <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-800 font-black flex items-center justify-center shrink-0">
                            {gName.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 block truncate">{gName}</span>
                            <span className="text-slate-500 text-[11px] block">
                              {rel.relationship} {rel.isPrimaryContact && '• Primary'}
                            </span>
                          </div>
                        </div>
                        {rel.canReceiveSms && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold shrink-0">
                            SMS Alerts
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Attendance Activity Card */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                  <Clock className="w-4 h-4 text-violet-600" />
                  <span>Attendance Activity</span>
                </div>
                {enrolledBatches.length > 1 && (
                  <select
                    value={selectedBatchFilter}
                    onChange={(e) => setSelectedBatchFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] text-slate-900"
                  >
                    <option value="ALL">All Batches</option>
                    {enrolledBatches.map(({ batch }) => (
                      <option key={batch.id} value={batch.id}>
                        {batch.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {filteredAttendanceEvents.length === 0 ? (
                <p className="text-xs text-slate-500 italic p-3 bg-slate-50 rounded-xl border border-slate-200">
                  {selectedBatchFilter === 'ALL'
                    ? 'No attendance scans recorded for this term yet.'
                    : 'No attendance scans recorded for the selected batch.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {filteredAttendanceEvents.slice(0, 5).map((evt: any, i: number) => (
                    <div key={evt.id || i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${evt.eventType === 'CHECK_IN' ? 'bg-emerald-600' : 'bg-amber-600'}`}></span>
                        <span className="font-semibold text-slate-900">
                          {evt.eventType === 'CHECK_IN' ? 'Check-In' : 'Check-Out'} (#{evt.sessionNumber})
                        </span>
                        {evt.isLate && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-100 text-amber-800 border border-amber-300">Late</span>
                        )}
                      </div>
                      <span className="text-slate-500 font-mono text-[10px]">
                        {new Date(evt.eventTime).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols): Built-In Student Study Toolkit */}
        <div className="lg:col-span-4 space-y-5">
          {/* 1. Pomodoro Focus Study Timer */}
          <div className="p-5 rounded-3xl bg-slate-900 text-white shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> Focus Study Timer
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-emerald-300">
                {sessionsDone} session{sessionsDone === 1 ? '' : 's'} today
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/10 text-[11px] font-bold">
              {[
                { id: 'FOCUS', label: '25m Focus' },
                { id: 'SPRINT', label: '15m Sprint' },
                { id: 'BREAK', label: '5m Break' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => switchTimerMode(m.id as any)}
                  className={`py-1.5 rounded-lg transition cursor-pointer ${
                    timerMode === m.id ? 'bg-violet-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-center gap-3 py-2">
              <StudentFocusBadgeAnimation active={timerRunning} mode={timerMode} />
              <div className="text-center">
                <div className="text-4xl font-black font-mono tracking-wider text-white">
                  {mins}:{secs}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 text-center -mt-2">
              {timerRunning ? 'Stay focused! You are doing great.' : 'Pick a mode and press Start to begin studying.'}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{timerRunning ? 'Pause' : 'Start Focus'}</span>
              </button>
              <button
                type="button"
                onClick={() => switchTimerMode(timerMode)}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                title="Reset Timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 2. Personal Daily Study Checklist */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> My Study Checklist
              </span>
              <span className="text-[11px] font-bold text-slate-500">
                {completedTasksCount}/{studyTasks.length} done
              </span>
            </div>

            {studyTasks.length > 0 && (
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.round((completedTasksCount / studyTasks.length) * 100)}%` }}
                />
              </div>
            )}

            <form onSubmit={handleAddStudyTask} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Add revision goal..."
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:border-violet-500 focus:outline-none"
              />
              <button
                type="submit"
                className="p-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white cursor-pointer"
                title="Add Goal"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {studyTasks.length === 0 ? (
                <p className="text-xs text-slate-400 italic text-center py-2">Add your daily study goals above.</p>
              ) : (
                studyTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                      task.done ? 'bg-emerald-50/60 border-emerald-200' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={task.done}
                        onChange={() =>
                          persistTasks(studyTasks.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)))
                        }
                        className="w-4 h-4 rounded text-emerald-600"
                      />
                      <span className={`truncate font-medium ${task.done ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                        {task.text}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => persistTasks(studyTasks.filter((t) => t.id !== task.id))}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
