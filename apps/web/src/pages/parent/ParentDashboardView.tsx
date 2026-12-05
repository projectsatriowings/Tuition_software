import React from 'react';
import {
  Calendar,
  Clock,
  CreditCard,
  Award,
  MessageSquare,
  Bell,
  BookOpen,
  User,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Sparkles,
} from 'lucide-react';

interface ParentDashboardViewProps {
  summary: any;
  activeStudent: any;
  onNavigateTab: (tab: string) => void;
  formatCurrency: (val: number | string | undefined) => string;
}

export const ParentDashboardView: React.FC<ParentDashboardViewProps> = ({
  summary,
  activeStudent,
  onNavigateTab,
  formatCurrency,
}) => {
  const studentData = summary?.children?.find(
    (c: any) => c.studentId === activeStudent?.id
  ) || summary?.children?.[0];

  const parentName = summary?.parent?.fullName || 'Parent';
  const todayAtt = studentData?.todayAttendance;
  const monthlyAtt = studentData?.monthlyAttendance;
  const fees = studentData?.fees;
  const latestExam = studentData?.latestExamResult;

  const formatTime = (timeStr?: string | null) => {
    if (!timeStr) return '--:--';
    const d = new Date(timeStr);
    return isNaN(d.getTime())
      ? '--:--'
      : new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }).format(d);
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? 'N/A'
      : new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }).format(d);
  };

  return (
    <div className="space-y-6">
      {/* Compact Sky-Cyan Greeting Strip */}
      <div className="px-5 py-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            Welcome back, {parentName}
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Monitoring academic growth, attendance, fee dues, and teacher updates for{' '}
            <strong className="text-rose-800">{activeStudent?.firstName} {activeStudent?.lastName}</strong>{' '}
            ({activeStudent?.enrollments?.[0]?.batch?.name || 'Class 10'}).
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-rose-200 text-[11px] font-bold text-rose-700 shrink-0 self-start sm:self-auto">
          <Sparkles className="w-3.5 h-3.5 text-rose-600" />
          Verified Guardian Portal
        </span>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Today's Attendance Card */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-white via-white to-rose-50/80 border border-rose-200/80 border-l-4 border-l-rose-600 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-600 text-[11px] font-extrabold uppercase tracking-wider">
              <span>Today's Attendance</span>
              <span className="w-7 h-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
                <Calendar className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2.5">
              {todayAtt?.status === 'CHECKED_OUT' ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <CheckCircle className="w-3.5 h-3.5" /> Checked Out
                </div>
              ) : todayAtt?.status === 'CHECKED_IN' ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <CheckCircle className="w-3.5 h-3.5" /> Present in Class
                </div>
              ) : todayAtt?.status === 'LATE' ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                  <Clock className="w-3.5 h-3.5" /> Late Arrival
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                  <Clock className="w-3.5 h-3.5" /> Not Marked Yet
                </div>
              )}
            </div>
            <div className="mt-2.5 text-xs text-slate-500 space-y-1 bg-white/80 rounded-xl p-2 border border-rose-100">
              <div className="flex justify-between">
                <span>Check-in:</span>
                <strong className="text-slate-900 font-mono">{formatTime(todayAtt?.checkInTime)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Check-out:</span>
                <strong className="text-slate-900 font-mono">{formatTime(todayAtt?.checkOutTime)}</strong>
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('attendance')}
            className="mt-3 text-xs font-bold text-rose-600 hover:text-slate-900 inline-flex items-center justify-between pt-2 border-t border-rose-100 w-full cursor-pointer"
          >
            <span>Monthly Calendar</span> <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Monthly Attendance Card */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-white via-white to-emerald-50/70 border border-emerald-200/80 border-l-4 border-l-emerald-600 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-600 text-[11px] font-extrabold uppercase tracking-wider">
              <span>Monthly Attendance</span>
              <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <TrendingUp className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">
                {monthlyAtt?.percentage ?? 100}%
              </span>
              <span className="text-xs font-semibold text-emerald-700">present</span>
            </div>
            <div className="w-full bg-slate-200/70 rounded-full h-2 mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  (monthlyAtt?.percentage ?? 100) >= 80
                    ? 'bg-emerald-600'
                    : (monthlyAtt?.percentage ?? 100) >= 60
                    ? 'bg-pink-500'
                    : 'bg-rose-600'
                }`}
                style={{ width: `${Math.min(100, monthlyAtt?.percentage ?? 100)}%` }}
              ></div>
            </div>
            <p className="text-xs text-slate-600 mt-2">
              Attended <strong className="text-slate-900">{monthlyAtt?.presentDays || 0}</strong> of{' '}
              <strong className="text-slate-900">{monthlyAtt?.totalWorkingDays || 0}</strong> working sessions.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('attendance')}
            className="mt-3 text-xs font-bold text-emerald-700 hover:text-slate-900 inline-flex items-center justify-between pt-2 border-t border-emerald-100 w-full cursor-pointer"
          >
            <span>Full Attendance Log</span> <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Pending Tuition Fees Card */}
        <div
          className={`p-4 rounded-2xl bg-gradient-to-br border border-l-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
            (fees?.pendingAmount || 0) > 0
              ? 'from-white via-white to-rose-50/80 border-rose-200/80 border-l-rose-600'
              : 'from-white via-white to-emerald-50/70 border-emerald-200/80 border-l-emerald-600'
          }`}
        >
          <div>
            <div className="flex items-center justify-between text-slate-600 text-[11px] font-extrabold uppercase tracking-wider">
              <span>Pending Tuition Fees</span>
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                  (fees?.pendingAmount || 0) > 0 ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2.5">
              <span
                className={`text-2xl font-black ${
                  (fees?.pendingAmount || 0) > 0 ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {formatCurrency(fees?.pendingAmount || 0)}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5">
              {summary?.financialOverview?.nextUpcomingDueDate ? (
                <>
                  Due by:{' '}
                  <strong className="text-slate-900">
                    {formatDate(summary.financialOverview.nextUpcomingDueDate)}
                  </strong>
                </>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  All dues cleared
                </span>
              )}
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('fees')}
            className="mt-3 text-xs font-bold text-rose-600 hover:text-slate-900 inline-flex items-center justify-between pt-2 border-t border-slate-100 w-full cursor-pointer"
          >
            <span>{(fees?.pendingAmount || 0) > 0 ? 'Pay Online Now' : 'View Receipts'}</span> <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Latest Test Result Card */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-white via-white to-pink-50/70 border border-pink-200/80 border-l-4 border-l-pink-600 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-600 text-[11px] font-extrabold uppercase tracking-wider">
              <span>Latest Test Result</span>
              <span className="w-7 h-7 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center">
                <Award className="w-3.5 h-3.5" />
              </span>
            </div>
            {latestExam ? (
              <div className="mt-2.5 space-y-1.5">
                <span className="text-sm font-bold text-slate-900 block truncate">
                  {latestExam.subject} &bull; {latestExam.examTitle}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-slate-900">
                    {latestExam.score} / {latestExam.totalMarks}
                  </span>
                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                      latestExam.percentage >= 40
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {latestExam.percentage}%
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-3 text-xs text-slate-400 italic">No published exams yet</div>
            )}
          </div>
          <button
            onClick={() => onNavigateTab('results')}
            className="mt-3 text-xs font-bold text-pink-600 hover:text-slate-900 inline-flex items-center justify-between pt-2 border-t border-pink-100 w-full cursor-pointer"
          >
            <span>All Examination Marks</span> <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quick Action Navigation Cards */}
      <div className="p-4 rounded-2xl bg-slate-100/70 border border-slate-200/80">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-extrabold text-slate-600 uppercase tracking-wider">
            Parent Quick Access Modules
          </h2>
          <span className="text-[11px] font-semibold text-rose-600">6 Modules</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <button
            onClick={() => onNavigateTab('attendance')}
            className="p-3 rounded-xl bg-white border border-slate-200 hover:border-rose-500 hover:bg-rose-50/40 shadow-xs hover:shadow-md transition-all text-center flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <Calendar className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-900">Daily Attendance</span>
          </button>

          <button
            onClick={() => onNavigateTab('communication')}
            className="p-3 rounded-xl bg-white border border-slate-200 hover:border-rose-500 hover:bg-rose-50/40 shadow-xs hover:shadow-md transition-all text-center flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center group-hover:bg-pink-600 group-hover:text-white transition-colors">
              <MessageSquare className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-900">Teacher Chat</span>
          </button>

          <button
            onClick={() => onNavigateTab('fees')}
            className="p-3 rounded-xl bg-white border border-slate-200 hover:border-rose-500 hover:bg-rose-50/40 shadow-xs hover:shadow-md transition-all text-center flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <CreditCard className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-900">Fee Payments</span>
          </button>

          <button
            onClick={() => onNavigateTab('academics')}
            className="p-3 rounded-xl bg-white border border-slate-200 hover:border-rose-500 hover:bg-rose-50/40 shadow-xs hover:shadow-md transition-all text-center flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-900">Academic Reports</span>
          </button>

          <button
            onClick={() => onNavigateTab('results')}
            className="p-3 rounded-xl bg-white border border-slate-200 hover:border-rose-500 hover:bg-rose-50/40 shadow-xs hover:shadow-md transition-all text-center flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center group-hover:bg-pink-600 group-hover:text-white transition-colors">
              <Award className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-900">Test Results</span>
          </button>

          <button
            onClick={() => onNavigateTab('profile')}
            className="p-3 rounded-xl bg-white border border-slate-200 hover:border-rose-500 hover:bg-rose-50/40 shadow-xs hover:shadow-md transition-all text-center flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center group-hover:bg-slate-800 group-hover:text-white transition-colors">
              <User className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-900">Student Profile</span>
          </button>
        </div>
      </div>

      {/* Two-Column Activity & Communication Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Child Profile & Batch Overview */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-gradient-to-r from-slate-900 to-rose-950 text-white flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <User className="w-4 h-4 text-rose-300" /> Linked Student Profile
            </h3>
            <span className="text-xs font-mono font-bold text-rose-200 bg-white/10 px-2.5 py-0.5 rounded-lg border border-white/15">
              {activeStudent?.admissionNumber}
            </span>
          </div>

          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">Full Name</span>
                <span className="text-slate-900 font-bold mt-0.5 block truncate">
                  {activeStudent?.firstName} {activeStudent?.lastName}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">Batch Class</span>
                <span className="text-slate-900 font-bold mt-0.5 block truncate">
                  {activeStudent?.enrollments?.[0]?.batch?.name || 'Class 10'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
                <span className="text-emerald-700 text-[10px] uppercase font-bold block">Status</span>
                <span className="text-emerald-800 font-bold mt-0.5 block">Active Enrolled</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">Gender</span>
                <span className="text-slate-900 font-medium mt-0.5 block">
                  {activeStudent?.gender || 'Not specified'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">Blood Group</span>
                <span className="text-slate-900 font-medium mt-0.5 block">
                  {activeStudent?.bloodGroup || 'Not specified'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">Institute</span>
                <span className="text-slate-900 font-medium mt-0.5 block truncate">
                  {activeStudent?.institute?.name || 'Tuition Institute'}
                </span>
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <button
                onClick={() => onNavigateTab('profile')}
                className="text-xs font-bold text-rose-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
              >
                View Full Profile & Attendance QR Pass <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Communication & Notifications Banner */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="px-5 py-3.5 bg-gradient-to-r from-rose-950 to-pink-900 text-white flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-pink-300" /> Teacher Communication & Alerts
            </h3>
            {(summary?.unreadCounts?.messages || 0) > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500 text-white">
                {summary.unreadCounts.messages} unread
              </span>
            )}
          </div>

          <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
            <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200/80 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <h4 className="font-bold text-slate-900">Direct Faculty Channel</h4>
                <p className="text-slate-600 mt-0.5">
                  Have questions about your child's progress, homework, or attendance? Send a direct message to their class and subject teachers.
                </p>
                <button
                  onClick={() => onNavigateTab('communication')}
                  className="mt-2.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Start / Continue Conversation
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-950">
              <span className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-rose-600" />
                <span>
                  You have <strong className="font-bold">{summary?.unreadCounts?.notifications || 0}</strong> unread notifications
                </span>
              </span>
              <button
                onClick={() => onNavigateTab('notifications')}
                className="font-bold text-rose-700 hover:underline cursor-pointer"
              >
                View Alerts
              </button>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 italic pt-2 border-t border-slate-100">
            Note: All teacher remarks and marks are officially verified by institute faculty.
          </div>
        </div>
      </div>
    </div>
  );
};
