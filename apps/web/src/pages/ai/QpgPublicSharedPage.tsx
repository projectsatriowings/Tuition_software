import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Download, AlertTriangle } from 'lucide-react';

export const QpgPublicSharedPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/ai/qpg/public/share/${token}`)
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.success) throw new Error(j.message || 'Shared paper not found or expired');
        return j;
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [token]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#F7F2EF] flex items-center justify-center p-6">
        <div className="bg-white border border-[#D7CCC8] rounded-2xl p-8 max-w-md text-center space-y-2">
          <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="text-lg font-extrabold text-[#2D1E18]">Link Unavailable</h1>
          <p className="text-xs text-[#6D4C41]">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F7F2EF] flex items-center justify-center text-sm font-semibold text-[#6D4C41]">
        Loading Question Paper...
      </div>
    );
  }

  const { paper, share } = data;

  return (
    <div className="min-h-screen bg-[#F7F2EF] py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="bg-gradient-to-r from-[#3E2723] to-[#6D4C41] text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#D7CCC8] font-bold">{paper.institutionName}</div>
            <h1 className="text-2xl font-black mt-0.5">{paper.examName}</h1>
            <div className="text-xs text-[#EFEBE9] mt-1">
              {paper.boardName} • {paper.standardOrSemester} • {paper.subjectName} • {paper.durationMinutes} mins • {paper.totalMarks} Marks
            </div>
          </div>
          {share.allowDownload && (
            <a
              href={`/api/ai/qpg/papers/${paper.id}/pdf/questions`}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 rounded-xl bg-white text-[#3E2723] text-xs font-extrabold flex items-center gap-1.5 shrink-0"
            >
              <Download className="w-4 h-4" /> Download Official PDF
            </a>
          )}
        </div>

        {paper.instructionsText && (
          <div className="bg-white border border-[#D7CCC8] rounded-2xl p-4 text-xs text-[#4E342E]">
            <span className="font-bold">General Instructions:</span> {paper.instructionsText}
          </div>
        )}

        <div className="space-y-3">
          {(paper.questions || []).map((q: any) => (
            <div key={q.id} className="bg-white border border-[#D7CCC8] rounded-2xl p-4 space-y-2">
              <div className="flex justify-between font-bold text-xs text-[#3E2723]">
                <span>Q{q.questionNumber} (Section {q.sectionName})</span>
                <span>[{q.marks} Marks]</span>
              </div>
              <div className="text-xs text-[#2D1E18]">{q.questionText}</div>
              {q.options?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {q.options.map((o: string, idx: number) => (
                    <div key={idx} className="text-[11px] bg-[#FAF7F2] px-2.5 py-1 rounded-lg border border-[#EFEBE9]">
                      ({String.fromCharCode(65 + idx)}) {o}
                    </div>
                  ))}
                </div>
              )}
              {q.answer?.solutionText && (
                <div className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 p-2.5 rounded-xl">
                  <span className="font-bold">Answer:</span> {q.answer.solutionText}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
