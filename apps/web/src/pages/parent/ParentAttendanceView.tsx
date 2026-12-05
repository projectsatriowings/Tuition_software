import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  RotateCw,
  QrCode,
  Info,
} from 'lucide-react';

interface ParentAttendanceViewProps {
  student: any;
}

export const ParentAttendanceView: React.FC<ParentAttendanceViewProps> = ({ student }) => {
  const now = new Date();
  const [currentMonth, setCurrentMonth] = useState<number>(now.getMonth() + 1);
  const [currentYear, setCurrentYear] = useState<number>(now.getFullYear());
  const [attendanceData, setAttendanceData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedDay, setSelectedDay] = useState<any>(null);

  const fetchAttendance = async () => {
    if (!student?.id) return;
    try {
      setLoading(true);
      const res = await apiFetch(
        `/parents/students/${student.id}/attendance?month=${currentMonth}&year=${currentYear}`
      );
      if (res.success && res.data) {
        setAttendanceData(res.data);
      }
    } catch (err) {
      console.error('[Attendance Fetch Error]', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [student?.id, currentMonth, currentYear]);

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const formatKolkataTime = (timeStr?: string | null) => {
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

  // First day of month offset (0 = Sunday, 1 = Monday, ...)
  const firstDayOfMonth = new Date(currentYear, currentMonth - 1, 1).getDay();

  const metrics = attendanceData?.metrics || {
    totalWorkingDays: 0,
    presentDays: 0,
    absentDays: 0,
    lateDays: 0,
    attendancePercentage: 100,
  };

  return (
    <div className="space-y-6">
      {/* Header and Month Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-slate-500" /> Attendance Report & Calendar
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified check-in / check-out timestamps for{' '}
            <strong className="text-slate-900">{student?.firstName} {student?.lastName}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-2xl border border-slate-200 shadow-sm">
          <button
            onClick={handlePrevMonth}
            className="p-1 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-slate-900 transition-colors"
            title="Previous Month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-slate-900 min-w-[120px] text-center select-none">
            {monthNames[currentMonth - 1]} {currentYear}
          </span>
          <button
            onClick={handleNextMonth}
            className="p-1 rounded-lg hover:bg-slate-50 text-slate-500 hover:text-slate-900 transition-colors"
            title="Next Month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={fetchAttendance}
            className="p-1.5 ml-1 rounded-lg bg-slate-50 hover:bg-rose-50 text-rose-600 transition-colors"
            title="Refresh Attendance from Teacher Portal"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-white to-slate-100/80 border border-slate-200 border-l-4 border-l-slate-700 shadow-sm">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
            Working Days
          </span>
          <span className="text-2xl font-black text-slate-900 block mt-1">
            {metrics.totalWorkingDays}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-white to-emerald-50/90 border border-emerald-200 border-l-4 border-l-emerald-600 shadow-sm">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 block">
            Present Days
          </span>
          <span className="text-2xl font-black text-emerald-900 block mt-1">
            {metrics.presentDays}
          </span>
        </div>

        <div
          className={`p-3.5 rounded-2xl bg-gradient-to-br border border-l-4 shadow-sm ${
            metrics.lateDays > 0
              ? 'from-white to-pink-50/90 border-pink-200 border-l-pink-500'
              : 'from-white to-slate-50 border-slate-200 border-l-slate-400'
          }`}
        >
          <span
            className={`text-[10px] font-extrabold uppercase tracking-wider block ${
              metrics.lateDays > 0 ? 'text-pink-700' : 'text-slate-500'
            }`}
          >
            Late Arrivals
          </span>
          <span
            className={`text-2xl font-black block mt-1 ${
              metrics.lateDays > 0 ? 'text-pink-900' : 'text-slate-800'
            }`}
          >
            {metrics.lateDays}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-white to-rose-50/90 border border-rose-200 border-l-4 border-l-rose-600 shadow-sm">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700 block">
            Absent Days
          </span>
          <span className="text-2xl font-black text-rose-900 block mt-1">
            {metrics.absentDays}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-md col-span-2 sm:col-span-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-100 block">
            Attendance Rate
          </span>
          <span className="text-2xl font-black text-white block mt-1">
            {metrics.attendancePercentage}%
          </span>
        </div>
      </div>

      {/* Two-Column Calendar & Session Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Calendar Grid Container */}
        <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden min-w-0">
          <div className="px-4 py-3 bg-gradient-to-r from-slate-900 to-rose-950 text-white flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-100">
              {monthNames[currentMonth - 1]} {currentYear} Attendance Sheet
            </span>
            <span className="text-[11px] text-rose-200 font-semibold">
              Tap any date to inspect
            </span>
          </div>

          <div className="p-4 space-y-3 overflow-x-auto">
            {/* Day of Week Headers */}
            <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-slate-500 uppercase tracking-wider pb-2 border-b border-slate-100">
              <span className="text-rose-600">Sun</span>
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-xs text-slate-400">
                Loading attendance records for {monthNames[currentMonth - 1]} {currentYear}...
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-1.5">
                {/* Blank offset days */}
                {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                  <div
                    key={`blank-${i}`}
                    className={`min-h-[52px] sm:min-h-[62px] rounded-xl border border-dashed border-slate-200/70 ${
                      i === 0 ? 'bg-rose-50/40' : 'bg-slate-50/60'
                    }`}
                  />
                ))}

                {/* Calendar Days */}
                {attendanceData?.calendar?.map((dayRecord: any, idx: number) => {
                  const isPresent = dayRecord.status === 'PRESENT';
                  const isLate = dayRecord.status === 'LATE';
                  const isAbsent = dayRecord.status === 'ABSENT';
                  const isSunday = (firstDayOfMonth + idx) % 7 === 0;
                  const isSelected = selectedDay?.date === dayRecord.date;

                  return (
                    <div
                      key={dayRecord.date}
                      onClick={() => setSelectedDay(dayRecord)}
                      className={`min-h-[52px] sm:min-h-[62px] p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'ring-2 ring-rose-600 shadow-md'
                          : 'hover:shadow-sm'
                      } ${
                        isPresent
                          ? 'bg-emerald-50/80 border-emerald-200 hover:border-emerald-400'
                          : isLate
                          ? 'bg-pink-50/80 border-pink-200 hover:border-pink-400'
                          : isAbsent
                          ? 'bg-rose-50/80 border-rose-200 hover:border-rose-400'
                          : isSunday
                          ? 'bg-rose-50/40 border-rose-100 hover:bg-rose-50/70'
                          : 'bg-slate-50/90 border-slate-200/80 hover:bg-slate-100/80'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-bold ${
                            isPresent
                              ? 'text-emerald-900'
                              : isLate
                              ? 'text-pink-900'
                              : isAbsent
                              ? 'text-rose-900'
                              : isSunday
                              ? 'text-rose-500'
                              : 'text-slate-500'
                          }`}
                        >
                          {dayRecord.day}
                        </span>
                        {isPresent && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 hidden sm:block" />}
                        {isLate && <Clock className="w-3.5 h-3.5 text-pink-600 hidden sm:block" />}
                        {isAbsent && <XCircle className="w-3.5 h-3.5 text-rose-600 hidden sm:block" />}
                      </div>

                      {/* Day Status Label & Time on Desktop */}
                      <div className="mt-1">
                        {isPresent && (
                          <div className="text-[10px] text-emerald-800 font-mono hidden sm:block truncate">
                            {formatKolkataTime(dayRecord.checkIn)}
                          </div>
                        )}
                        {isLate && (
                          <div className="text-[10px] text-pink-800 font-mono hidden sm:block truncate">
                            Late {formatKolkataTime(dayRecord.checkIn)}
                          </div>
                        )}
                        {isAbsent && (
                          <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-1 py-0.5 rounded block text-center">
                            Absent
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Legend */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-center gap-4 flex-wrap text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500"></span>
                <span className="text-slate-600">Present</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-pink-500"></span>
                <span className="text-slate-600">Late Arrival</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-500"></span>
                <span className="text-slate-600">Absent</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-100 border border-rose-200"></span>
                <span className="text-slate-500">Sunday / Holiday</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Selected Day Details or Monthly Overview */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-gradient-to-r from-rose-950 to-pink-900 text-white flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                <Info className="w-4 h-4 text-pink-300" />
                {selectedDay ? `Session: ${selectedDay.date}` : 'Monthly Summary'}
              </h3>
              {selectedDay && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    selectedDay.status === 'PRESENT'
                      ? 'bg-emerald-500/20 text-emerald-100 border border-emerald-400/30'
                      : selectedDay.status === 'LATE'
                      ? 'bg-pink-500/20 text-pink-100 border border-pink-400/30'
                      : selectedDay.status === 'ABSENT'
                      ? 'bg-rose-500/20 text-rose-100 border border-rose-400/30'
                      : 'bg-white/10 text-rose-100'
                  }`}
                >
                  {selectedDay.status.replace(/_/g, ' ')}
                </span>
              )}
            </div>

            {selectedDay ? (
              <div className="p-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 uppercase block font-bold">Check-In</span>
                    <strong className="text-slate-900 font-mono text-sm block mt-0.5">
                      {formatKolkataTime(selectedDay.checkIn)}
                    </strong>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-[10px] text-slate-400 uppercase block font-bold">Check-Out</span>
                    <strong className="text-slate-900 font-mono text-sm block mt-0.5">
                      {formatKolkataTime(selectedDay.checkOut)}
                    </strong>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 uppercase block font-bold">Punctuality</span>
                  <span className={`font-bold block mt-0.5 ${selectedDay.isLate ? 'text-pink-700' : 'text-emerald-700'}`}>
                    {selectedDay.isLate ? 'Marked Late' : 'On Time'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200/70">
                  <span className="text-[10px] text-rose-700 uppercase block font-bold">Teacher Remarks</span>
                  <span className="text-slate-800 block mt-0.5 italic">
                    {selectedDay.remarks || 'No notes entered'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-slate-700">Monthly Punctuality</span>
                    <span className="font-black text-rose-700">{metrics.attendancePercentage}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-rose-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-600 to-pink-500"
                      style={{ width: `${Math.min(100, metrics.attendancePercentage)}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-600 font-semibold">Sessions Attended</span>
                    <strong className="text-slate-900">{metrics.presentDays} / {metrics.totalWorkingDays}</strong>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-600 font-semibold">Late Marks</span>
                    <strong className="text-pink-700">{metrics.lateDays}</strong>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="text-slate-600 font-semibold">Absences</span>
                    <strong className="text-rose-700">{metrics.absentDays}</strong>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 text-center pt-1">
                  Click any date on the calendar to view check-in/out timestamps and teacher remarks.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
