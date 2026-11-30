import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Download, Share2, Copy, CheckCircle2, AlertTriangle } from 'lucide-react';

export const EvaluateReportPublic: React.FC = () => {
  const { shareToken } = useParams<{ shareToken: string }>();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!shareToken) return;
    fetch(`/api/ai/evaluate/reports/view/${shareToken}`)
      .then(async (r) => {
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          throw new Error(j.detail || 'Report not found or expired');
        }
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [shareToken]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#F7F2EF] flex items-center justify-center p-6">
        <div className="bg-white border border-[#D7CCC8] rounded-2xl p-8 max-w-md text-center space-y-2">
          <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="text-lg font-extrabold text-[#2D1E18]">Report Unavailable</h1>
          <p className="text-xs text-[#6D4C41]">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F7F2EF] flex items-center justify-center text-sm font-semibold text-[#6D4C41]">
        Loading Evaluation Report...
      </div>
    );
  }

  const { evaluation: ev, exam, student } = data;
  const passed = ev && exam ? ev.total_awarded >= exam.pass_mark : true;

  return (
    <div className="min-h-screen bg-[#F7F2EF] py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Top Action Bar */}
        <div className="bg-white border border-[#D7CCC8] rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="font-extrabold text-sm text-[#3E2723] px-2">TuitionOS • MarkWise Student Report</div>
          <div className="flex flex-wrap gap-2">
            <a
              href={data.pdf_download_url}
              className="px-3 py-1.5 rounded-xl bg-[#4E342E] text-white text-xs font-bold flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> Download PDF
            </a>
            <a
              href={data.whatsapp_share_url}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
            >
              <Share2 className="w-3.5 h-3.5" /> WhatsApp
            </a>
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="px-3 py-1.5 rounded-xl border border-[#D7CCC8] text-xs font-bold text-[#4E342E] flex items-center gap-1"
            >
              <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        </div>

        {/* Hero Scorecard */}
        <div className="bg-gradient-to-r from-[#3E2723] to-[#6D4C41] text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs uppercase tracking-wider text-[#D7CCC8] font-bold">
              {exam?.board} • {exam?.class_name} • {exam?.subject}
            </div>
            <h1 className="text-2xl font-black">{exam?.title}</h1>
            <div className="text-sm text-[#EFEBE9]">
              Student: <span className="font-bold">{student?.student_name}</span> (Roll: {student?.roll_no})
            </div>
          </div>
          <div className="flex items-center gap-4 bg-white/10 rounded-2xl p-4">
            <div>
              <div className="text-3xl font-black">{ev?.total_awarded} / {ev?.total_max}</div>
              <div className="text-xs text-[#EFEBE9]">{ev?.percentage}% • Grade {ev?.grade}</div>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${passed ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
              {passed ? 'PASSED' : 'NEEDS REVISION'}
            </span>
          </div>
        </div>

        {/* Remarks & Motivational Note */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4 space-y-1">
            <div className="text-xs font-extrabold text-[#4E342E]">Teacher Remarks</div>
            <p className="text-xs text-[#2D1E18]">{ev?.teacher_general_remarks || 'Verified and approved by faculty.'}</p>
          </div>
          <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4 space-y-1">
            <div className="text-xs font-extrabold text-[#4E342E]">AI Feedback</div>
            <p className="text-xs text-[#2D1E18]">{ev?.motivational_message}</p>
          </div>
        </div>

        {/* Question-by-Question */}
        <div className="space-y-3">
          <h2 className="text-sm font-extrabold text-[#2D1E18]">Question-by-Question Review</h2>
          {(ev?.question_evaluations || []).map((q: any) => {
            const score = q.teacher_override_marks ?? q.marks_awarded;
            return (
              <div key={q.id} className="bg-white border border-[#D7CCC8] rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#3E2723]">Q{q.q_number}: {q.question_text}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EFEBE9] text-[#3E2723]">
                    {score} / {q.max_marks}
                  </span>
                </div>
                <div className="text-xs text-[#6D4C41]">
                  <span className="font-bold">Answer:</span> {q.student_extracted_text || '—'}
                </div>
                <div className="text-xs text-[#2D1E18]">{q.evaluation_summary}</div>
                {q.teacher_remarks && (
                  <div className="text-xs font-semibold text-[#4E342E] bg-[#FAF7F2] px-2.5 py-1.5 rounded-lg">
                    Teacher Note: {q.teacher_remarks}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Audit Seal & QR */}
        <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4 flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" /> Verified Institutional Evaluation Seal
            </div>
            <div className="text-[11px] font-mono text-[#6D4C41]">Token: {data.share_token?.slice(0, 12)}...</div>
          </div>
          <QRCodeSVG value={window.location.href} size={64} />
        </div>
      </div>
    </div>
  );
};
