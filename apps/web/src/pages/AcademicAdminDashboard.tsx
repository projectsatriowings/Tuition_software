import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/useAuth';
import { getRoleTheme } from '../utils/roleTheme';
import {
  GraduationCap,
  Users,
  Layers,
  CheckCircle2,
  ArrowRight,
  Compass,
  Sparkles,
  UserCheck,
  BookOpen,
  Award,
} from 'lucide-react';

interface AcademicAdminDashboardProps {
  onNavigateTab: (tab: string) => void;
}

export const AcademicAdminDashboard: React.FC<AcademicAdminDashboardProps> = ({ onNavigateTab }) => {
  const { activeInstitute, user } = useAuth();
  const theme = getRoleTheme(user?.role);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch('/institutes/dashboard/summary')
      .then((res) => {
        setData(res.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const metrics = data?.metrics;

  return (
    <div className="space-y-7">
      {/* Hero Banner */}
      <div className={`rounded-3xl bg-gradient-to-r ${theme.darkBgGradient} text-white p-6 sm:p-8 shadow-lg relative overflow-hidden`}>
        <div className={`absolute -top-16 -right-16 w-64 h-64 rounded-full ${theme.orbPrimary} blur-3xl pointer-events-none`} />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold text-white/90 mb-3">
              <Sparkles className="w-3.5 h-3.5" /> {theme.badgeText}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {data?.institute?.name || activeInstitute?.name || 'Institute Dashboard'}
            </h1>
            <p className="text-xs sm:text-sm text-white/80 mt-1.5 max-w-2xl">
              Academic operations, student enrollment, faculty oversight, and AI-powered tools in one workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => onNavigateTab('students')}
              className={`px-4 py-2.5 rounded-xl ${theme.primaryBtn} border border-white/20 text-xs font-extrabold transition shadow-lg cursor-pointer`}
            >
              + Student Admissions
            </button>
            {user?.role === 'ACADEMIC_ADMIN' && (
              <button
                onClick={() => onNavigateTab('fees')}
                className="px-4 py-2.5 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-bold hover:bg-white/25 transition cursor-pointer"
              >
                Fees &amp; Finances
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          whileHover={{ y: -2 }}
          className="p-5 rounded-2xl bg-gradient-to-br from-white to-teal-50/75 border border-teal-200/80 border-t-4 border-t-teal-500 shadow-sm hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-teal-800">Active Students</span>
            <div className="w-9 h-9 rounded-xl bg-teal-100 border border-teal-200 flex items-center justify-center text-teal-700">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-teal-950 mt-3">
            {loading ? '...' : metrics?.activeStudents ?? 0}
          </div>
          <div className="text-xs font-medium text-slate-600 mt-1">Enrolled and attending</div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="p-5 rounded-2xl bg-gradient-to-br from-white to-emerald-50/75 border border-emerald-200/80 border-t-4 border-t-emerald-500 shadow-sm hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">Total Staff</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-950 mt-3">
            {loading ? '...' : metrics?.totalStaff ?? 0}
          </div>
          <div className="text-xs font-medium text-slate-600 mt-1">Teaching &amp; operations</div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="p-5 rounded-2xl bg-gradient-to-br from-white to-sky-50/75 border border-sky-200/80 border-t-4 border-t-sky-500 shadow-sm hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-800">Academic Batches</span>
            <div className="w-9 h-9 rounded-xl bg-sky-100 border border-sky-200 flex items-center justify-center text-sky-700">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-sky-950 mt-3">
            {loading ? '...' : metrics?.totalBatches ?? 0}
          </div>
          <div className="text-xs font-medium text-slate-600 mt-1">Active class sections</div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="p-5 rounded-2xl bg-gradient-to-br from-white to-violet-50/75 border border-violet-200/80 border-t-4 border-t-violet-500 shadow-sm hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-violet-800">Passed / Alumni</span>
            <div className="w-9 h-9 rounded-xl bg-violet-100 border border-violet-200 flex items-center justify-center text-violet-700">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-violet-950 mt-3">
            {loading ? '...' : metrics?.passedOutStudents ?? 0}
          </div>
          <div className="text-xs font-medium text-slate-600 mt-1">Archived records preserved</div>
        </motion.div>
      </div>

      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigateTab('students')}
          className="p-5 rounded-2xl bg-gradient-to-br from-white to-teal-50/50 border border-teal-200/80 hover:border-teal-400 text-left transition-all group shadow-sm hover:shadow-md cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 border border-teal-200 flex items-center justify-center mb-4">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base group-hover:text-teal-800 transition">
              Student Admissions
            </h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Admit students, assign roll numbers, and organize class batches.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold mt-4 px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 w-fit">
            Manage Students <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
          </span>
        </button>

        {user?.role === 'ACADEMIC_ADMIN' ? (
          <>
            <button
              onClick={() => onNavigateTab('staff')}
              className="p-5 rounded-2xl bg-gradient-to-br from-white to-emerald-50/50 border border-emerald-200/80 hover:border-emerald-400 text-left transition-all group shadow-sm hover:shadow-md cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center mb-4">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-base group-hover:text-emerald-800 transition">
                  Staff &amp; Faculty
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Provision faculty accounts, assign subjects, and configure permissions.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold mt-4 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 w-fit">
                Manage Staff <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('staff_attendance')}
              className="p-5 rounded-2xl bg-gradient-to-br from-white to-violet-50/50 border border-violet-200/80 hover:border-violet-400 text-left transition-all group shadow-sm hover:shadow-md cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 border border-violet-200 flex items-center justify-center mb-4">
                  <Compass className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-base group-hover:text-violet-800 transition">
                  Staff Attendance
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Monitor GPS geofenced check-ins, daily staff register, and geofence radius.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold mt-4 px-3 py-1.5 rounded-lg bg-violet-50 border border-violet-200 text-violet-800 w-fit">
                View Register <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('academics')}
              className="p-5 rounded-2xl bg-gradient-to-br from-white to-amber-50/50 border border-amber-200/80 hover:border-amber-400 text-left transition-all group shadow-sm hover:shadow-md cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 border border-amber-200 flex items-center justify-center mb-4">
                  <Layers className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-base group-hover:text-amber-800 transition">
                  Batches &amp; Curriculum
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Manage academic batches, assign subjects, faculty, and student rosters.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold mt-4 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 w-fit">
                Manage Batches <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </span>
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => onNavigateTab('attendance')}
              className="p-5 rounded-2xl bg-gradient-to-br from-white to-emerald-50/50 border border-emerald-200/80 hover:border-emerald-400 text-left transition-all group shadow-sm hover:shadow-md cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center mb-4">
                  <UserCheck className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-base group-hover:text-emerald-800 transition">
                  Student Attendance
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Mark daily batch attendance by voice recognition or quick roster check-in.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold mt-4 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 w-fit">
                Open Attendance <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('materials')}
              className="p-5 rounded-2xl bg-gradient-to-br from-white to-sky-50/50 border border-sky-200/80 hover:border-sky-400 text-left transition-all group shadow-sm hover:shadow-md cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 border border-sky-200 flex items-center justify-center mb-4">
                  <BookOpen className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-base group-hover:text-sky-800 transition">
                  Learning Materials
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Share lecture notes, PDFs, and study resources with your assigned batches.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold mt-4 px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 w-fit">
                View Materials <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('exams')}
              className="p-5 rounded-2xl bg-gradient-to-br from-white to-violet-50/50 border border-violet-200/80 hover:border-violet-400 text-left transition-all group shadow-sm hover:shadow-md cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 border border-violet-200 flex items-center justify-center mb-4">
                  <Award className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-base group-hover:text-violet-800 transition">
                  Exams &amp; Grading
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Conduct exams, evaluate answer sheets, and publish student scorecards.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold mt-4 px-3 py-1.5 rounded-lg bg-violet-50 border border-violet-200 text-violet-800 w-fit">
                Open Grading <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
