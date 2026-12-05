import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/useAuth';
import { getRoleTheme } from '../utils/roleTheme';
import { Batch } from '../types';
import { StudentAvatar } from '../components/StudentAvatar';
import {
  Calendar,
  Download,
  RefreshCw,
  Search,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UserX,
  UserCheck,
  FileSpreadsheet,
  Mic,
  Filter,
} from 'lucide-react';

export const StudentAttendanceReport: React.FC = () => {
  const { user, activeInstitute } = useAuth();
  const theme = getRoleTheme(user?.role);

  const [activeTab, setActiveTab] = useState<'daily' | 'range'>('daily');
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('ALL');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [staffFilter, setStaffFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [dailyData, setDailyData] = useState<any>(null);
  const [dailyLoading, setDailyLoading] = useState<boolean>(true);

  // Range / Period Logs state
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [rangeLogs, setRangeLogs] = useState<any[]>([]);
  const [rangeLoading, setRangeLoading] = useState<boolean>(false);

  // Load batches once
  useEffect(() => {
    apiFetch('/academics/batches')
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setBatches(res.data);
        }
      })
      .catch((err) => console.error('[StudentAttendanceReport] Failed to load batches:', err));
  }, []);

  const availableSubjects = useMemo(() => {
    if (selectedBatchId === 'ALL') {
      const map = new Map<string, any>();
      batches.forEach((b: any) => {
        (b.batchSubjects || []).forEach((bs: any) => {
          if (bs.subject && !map.has(bs.subject.id)) {
            map.set(bs.subject.id, bs.subject);
          }
        });
      });
      return Array.from(map.values());
    }
    const batch = batches.find((b) => b.id === selectedBatchId) as any;
    return (batch?.batchSubjects || []).map((bs: any) => bs.subject).filter(Boolean);
  }, [batches, selectedBatchId]);

  const loadDailySummary = useCallback(async () => {
    setDailyLoading(true);
    try {
      const q = new URLSearchParams();
      q.set('date', selectedDate);
      if (selectedBatchId && selectedBatchId !== 'ALL') q.set('batchId', selectedBatchId);
      if (selectedSubjectId) q.set('subjectId', selectedSubjectId);
      const res = await apiFetch(`/attendance/summary?${q.toString()}`);
      if (res.success) {
        setDailyData(res.data);
      }
    } catch (err) {
      console.error('[StudentAttendanceReport] Failed to fetch daily summary:', err);
    } finally {
      setDailyLoading(false);
    }
  }, [selectedDate, selectedBatchId, selectedSubjectId]);

  const loadRangeLogs = useCallback(async () => {
    setRangeLoading(true);
    try {
      const q = new URLSearchParams();
      q.set('startDate', startDate);
      q.set('endDate', endDate);
      if (selectedBatchId && selectedBatchId !== 'ALL') q.set('batchId', selectedBatchId);
      if (selectedSubjectId) q.set('subjectId', selectedSubjectId);
      const res = await apiFetch(`/attendance/reports?${q.toString()}`);
      if (res.success && Array.isArray(res.data)) {
        setRangeLogs(res.data);
      } else if (res.success && Array.isArray(res.data?.events)) {
        setRangeLogs(res.data.events);
      } else {
        setRangeLogs([]);
      }
    } catch (err) {
      console.error('[StudentAttendanceReport] Failed to fetch range logs:', err);
    } finally {
      setRangeLoading(false);
    }
  }, [startDate, endDate, selectedBatchId, selectedSubjectId]);

  useEffect(() => {
    if (activeTab === 'daily') {
      loadDailySummary();
    } else {
      loadRangeLogs();
    }
  }, [activeTab, loadDailySummary, loadRangeLogs]);

  const records: any[] = dailyData?.records || [];
  const counts = dailyData?.counts || {
    totalStudents: 0,
    presentTotal: 0,
    checkedInCount: 0,
    checkedOutCount: 0,
    leaveCount: 0,
    lateCount: 0,
    absentCount: 0,
  };

  // Staff-wise marking summary for the selected day
  const staffSummary = useMemo(() => {
    const map = new Map<string, { name: string; total: number; late: number; voice: number }>();
    records.forEach((r) => {
      if (!r.markedBy) return;
      const existing = map.get(r.markedBy) || { name: r.markedBy, total: 0, late: 0, voice: 0 };
      existing.total += 1;
      if (r.isLate) existing.late += 1;
      if (r.method === 'VOICE_CONFIRMED') existing.voice += 1;
      map.set(r.markedBy, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      if (staffFilter !== 'ALL') {
        if (staffFilter === 'UNMARKED' && item.markedBy) return false;
        if (staffFilter !== 'UNMARKED' && item.markedBy !== staffFilter) return false;
      }
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const name = (item.student?.name || '').toLowerCase();
        const adm = (item.student?.admissionNumber || '').toLowerCase();
        const batch = (item.student?.batchName || '').toLowerCase();
        const marker = (item.markedBy || '').toLowerCase();
        if (!name.includes(q) && !adm.includes(q) && !batch.includes(q) && !marker.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [records, staffFilter, statusFilter, searchQuery]);

  const attendanceRate =
    counts.totalStudents > 0
      ? Math.round((counts.presentTotal / counts.totalStudents) * 100)
      : 0;

  const handleDownloadDailyCsv = () => {
    const headers = [
      'Date',
      'Student Name',
      'Admission No',
      'Batch',
      'Status',
      'Late',
      'Check-In',
      'Check-Out',
      'Duration (mins)',
      'Method',
      'Marked By (Staff)',
    ];
    const rows = filteredRecords.map((r) => [
      selectedDate,
      r.student?.name || '',
      r.student?.admissionNumber || '',
      r.student?.batchName || '',
      r.status || '',
      r.isLate ? 'Yes' : 'No',
      r.checkInTimeFormatted || '',
      r.checkOutTimeFormatted || '',
      r.durationMinutes ?? '',
      r.method || '',
      r.markedBy || 'Not Marked',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student-attendance-report-${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Role-Themed Hero Banner */}
      <div
        className={`bg-gradient-to-r ${theme.darkBgGradient} rounded-2xl p-5 sm:p-6 text-white shadow-lg border border-white/10 space-y-5`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-sky-300 shadow-lg shrink-0">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Student Attendance Reports
              </h1>
              <p className="text-xs sm:text-sm text-slate-200/85 mt-0.5">
                Day-by-day student attendance register marked by teaching staff for{' '}
                <strong className="text-cyan-300">{activeInstitute?.name || 'Your Institute'}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => (activeTab === 'daily' ? loadDailySummary() : loadRangeLogs())}
              className="px-3.5 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${dailyLoading || rangeLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            {activeTab === 'daily' && (
              <button
                type="button"
                onClick={handleDownloadDailyCsv}
                disabled={filteredRecords.length === 0}
                className={`px-4 py-2 rounded-xl ${theme.primaryBtn} border border-white/20 text-xs font-bold shadow-lg transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Day CSV</span>
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center p-1.5 bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl w-full sm:w-fit gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('daily')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'daily'
                ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-sm'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Daily Staff-Marked Report</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('range')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'range'
                ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-sm'
                : 'text-slate-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Date Range Audit Logs</span>
          </button>
        </div>
      </div>

      {/* TAB 1: DAILY REPORT BY STAFF */}
      {activeTab === 'daily' && (
        <div className="space-y-6">
          {/* 6 Color-Coded KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-white to-blue-50/75 border border-blue-200/80 border-t-4 border-t-blue-500 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-800">Enrolled</span>
                <span className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-blue-950 mt-2">{counts.totalStudents}</div>
              <div className="text-[11px] text-slate-600 mt-0.5 font-medium">Total students</div>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-white to-emerald-50/75 border border-emerald-200/80 border-t-4 border-t-emerald-500 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">Present</span>
                <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-emerald-950 mt-2">{counts.presentTotal}</div>
              <div className="text-[11px] text-emerald-800 mt-0.5 font-bold">{attendanceRate}% attendance</div>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-white to-sky-50/75 border border-sky-200/80 border-t-4 border-t-sky-500 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-800">In Class</span>
                <span className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
                  <UserCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-sky-950 mt-2">{counts.checkedInCount}</div>
              <div className="text-[11px] text-slate-600 mt-0.5 font-medium">Currently checked in</div>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-white to-indigo-50/75 border border-indigo-200/80 border-t-4 border-t-indigo-500 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-800">Checked Out</span>
                <span className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-indigo-950 mt-2">{counts.checkedOutCount}</div>
              <div className="text-[11px] text-slate-600 mt-0.5 font-medium">Completed session</div>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-white to-amber-50/75 border border-amber-200/80 border-t-4 border-t-amber-500 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">Late / Leave</span>
                <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-amber-950 mt-2">
                {counts.lateCount} <span className="text-sm font-bold text-amber-700">/ {counts.leaveCount}</span>
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5 font-medium">Late / Short leave</div>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-white to-rose-50/75 border border-rose-200/80 border-t-4 border-t-rose-500 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-800">Absent</span>
                <span className="w-7 h-7 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
                  <UserX className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-rose-950 mt-2">{counts.absentCount}</div>
              <div className="text-[11px] text-rose-700 mt-0.5 font-medium">Not checked in</div>
            </div>
          </div>

          {/* Staff Marking Breakdown Strip */}
          {staffSummary.length > 0 && (
            <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
              <div className="px-5 py-3 bg-gradient-to-r from-indigo-50/90 via-blue-50/40 to-white border-b border-indigo-100 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-900">
                  <UserCheck className="w-4 h-4 text-indigo-600" />
                  <span>Attendance Marked By Staff ({staffSummary.length})</span>
                </div>
                {staffFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setStaffFilter('ALL')}
                    className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                  >
                    Clear Staff Filter
                  </button>
                )}
              </div>
              <div className="p-4 flex flex-wrap gap-3">
                {staffSummary.map((st) => {
                  const isActive = staffFilter === st.name;
                  return (
                    <button
                      key={st.name}
                      type="button"
                      onClick={() => setStaffFilter(isActive ? 'ALL' : st.name)}
                      className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-3 ${
                        isActive
                          ? 'bg-blue-600 text-white border-blue-700 shadow-sm'
                          : 'bg-slate-50 hover:bg-blue-50/70 border-slate-200 text-slate-900'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {st.name.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <div className="text-xs font-extrabold">{st.name}</div>
                        <div className={`text-[11px] font-medium ${isActive ? 'text-blue-100' : 'text-slate-600'}`}>
                          {st.total} marked • {st.voice} voice • {st.late} late
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-blue-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900">
                <Calendar className="w-4 h-4 text-blue-600" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
                className="px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-bold text-blue-700 transition cursor-pointer"
              >
                Today
              </button>

              <select
                value={selectedBatchId}
                onChange={(e) => {
                  setSelectedBatchId(e.target.value);
                  setSelectedSubjectId('');
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
              >
                <option value="ALL">All Batches</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              {availableSubjects.length > 0 && (
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  <option value="">All Subjects</option>
                  {availableSubjects.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="CHECKED_IN">In Class</option>
                <option value="CHECKED_OUT">Checked Out</option>
                <option value="LEAVE">Leave</option>
                <option value="ABSENT">Absent</option>
              </select>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-blue-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student, batch, staff..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Daily Report Table */}
          <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-900">
                <thead className="bg-slate-100/90 text-[11px] font-extrabold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Batch</th>
                    <th className="py-3.5 px-4">Check-In</th>
                    <th className="py-3.5 px-4">Check-Out</th>
                    <th className="py-3.5 px-4">Method</th>
                    <th className="py-3.5 px-4">Marked By (Staff)</th>
                    <th className="py-3.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dailyLoading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500 font-medium">
                        <RefreshCw className="w-5 h-5 animate-spin text-blue-600 mx-auto mb-2" />
                        Loading student attendance report...
                      </td>
                    </tr>
                  ) : filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-14 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200 text-blue-600 mx-auto mb-3 flex items-center justify-center">
                          <Filter className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-bold text-slate-800">No attendance records found</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Try selecting another date, batch, or clearing active filters.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((item) => (
                      <tr key={item.student.id} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <StudentAvatar
                              studentId={item.student.id}
                              photoUrl={item.student.photoUrl}
                              name={item.student.name}
                              size="sm"
                            />
                            <div>
                              <div className="font-bold text-slate-900">{item.student.name}</div>
                              <div className="text-[11px] font-mono text-slate-500">{item.student.admissionNumber}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-700">{item.student.batchName}</td>
                        <td className="py-3.5 px-4">
                          {item.checkInTimeFormatted ? (
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-emerald-800">{item.checkInTimeFormatted}</span>
                              {item.isLate && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold">
                                  Late
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {item.checkOutTimeFormatted ? (
                            <span className="font-mono font-bold text-indigo-700">{item.checkOutTimeFormatted}</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {item.method === 'VOICE_CONFIRMED' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-200 text-[10px] font-bold">
                              <Mic className="w-3 h-3" /> Voice
                            </span>
                          ) : item.method ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
                              Manual
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {item.markedBy ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-bold">
                              <UserCheck className="w-3 h-3 text-blue-600" />
                              {item.markedBy}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Not marked</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {item.status === 'CHECKED_IN' ? (
                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                              In Class
                            </span>
                          ) : item.status === 'CHECKED_OUT' ? (
                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                              Checked Out {typeof item.durationMinutes === 'number' ? `(${item.durationMinutes}m)` : ''}
                            </span>
                          ) : item.status === 'LEAVE' ? (
                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-300">
                              Leave {typeof item.durationMinutes === 'number' ? `(${item.durationMinutes}m)` : ''}
                            </span>
                          ) : (
                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                              Absent
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DATE RANGE AUDIT LOGS */}
      {activeTab === 'range' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-blue-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700">From:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700">To:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                />
              </div>
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
              >
                <option value="ALL">All Batches</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-blue-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-900">
                <thead className="bg-slate-100/90 text-[11px] font-extrabold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Date &amp; Time</th>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Batch</th>
                    <th className="py-3.5 px-4">Event</th>
                    <th className="py-3.5 px-4">Method</th>
                    <th className="py-3.5 px-4">Marked By (Staff)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rangeLoading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        Loading audit logs...
                      </td>
                    </tr>
                  ) : rangeLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        No attendance events found in this date range.
                      </td>
                    </tr>
                  ) : (
                    rangeLogs.map((ev: any) => (
                      <tr key={ev.id} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-3 px-4 font-mono text-slate-700">
                          {new Date(ev.eventTime).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {ev.student ? `${ev.student.firstName} ${ev.student.lastName}` : '—'}
                        </td>
                        <td className="py-3 px-4 text-slate-700">{ev.batch?.name || '—'}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              ev.eventType === 'CHECK_IN'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                            }`}
                          >
                            {ev.eventType}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-medium">{ev.method || 'MANUAL'}</td>
                        <td className="py-3 px-4">
                          {ev.markedBy?.fullName ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-bold">
                              {ev.markedBy.fullName}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
