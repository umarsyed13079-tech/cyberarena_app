import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Play, RotateCcw, XCircle } from 'lucide-react';
import { ACADEMY_EXAMS, type AcademyExam } from '../../data/academyContentData';
import type { ExamAttemptRecord } from '../../hooks/useAcademyState';

interface AcademyExamsViewProps {
  history: ExamAttemptRecord[];
  onRecordAttempt: (attempt: Omit<ExamAttemptRecord, 'id' | 'timestamp'>, xpReward: number) => number;
}

export function AcademyExamsView({ history, onRecordAttempt }: AcademyExamsViewProps) {
  const [activeExam, setActiveExam] = useState<AcademyExam | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submittedResult, setSubmittedResult] = useState<{
    scorePercent: number;
    passed: boolean;
    correctCount: number;
    earnedXp: number;
  } | null>(null);

  useEffect(() => {
    if (!activeExam || submittedResult) return;
    if (secondsLeft <= 0) {
      handleFinish();
      return;
    }
    const id = window.setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearInterval(id);
  }, [activeExam, secondsLeft, submittedResult]);

  const startExam = (exam: AcademyExam) => {
    setActiveExam(exam);
    setAnswers({});
    setSecondsLeft(exam.durationMinutes * 60);
    setSubmittedResult(null);
  };

  const handleFinish = () => {
    if (!activeExam || submittedResult) return;
    let correctCount = 0;
    for (const q of activeExam.questions) {
      if (answers[q.id] === q.correctIndex) correctCount++;
    }
    const scorePercent = Math.round((correctCount / activeExam.questions.length) * 100);
    const passed = scorePercent >= activeExam.passingPercent;
    const earnedXp = onRecordAttempt(
      {
        examId: activeExam.id,
        examTitle: activeExam.title,
        scorePercent,
        passed,
        correctCount,
        totalQuestions: activeExam.questions.length,
      },
      activeExam.xpReward,
    );
    setSubmittedResult({ scorePercent, passed, correctCount, earnedXp });
  };

  const fmtTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  if (activeExam) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#34D399]/25 bg-[#1A1A1A] px-5 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#34D399]">Timed Practice Exam</p>
            <h2 className="text-xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              {activeExam.title}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {!submittedResult && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border -[#FBBF24]/40 -[#FBBF24]/10 px-3.5 py-2 text-sm font-bold -[#FBBF24] tabular-nums">
                <Clock className="h-4 w-4" />
                {fmtTime(secondsLeft)}
              </span>
            )}
            <button
              type="button"
              onClick={() => setActiveExam(null)}
              className="rounded-xl border border-[#2E2E2E] bg-[#111111] px-4 py-2 text-xs font-semibold text-[#A8A29E] hover:text-white cursor-pointer"
            >
              Exit Exam
            </button>
          </div>
        </div>

        {submittedResult && (
          <div
            className={`rounded-xl border p-6 text-center ${
              submittedResult.passed
                ? '-[#34D399]/45 -[#34D399]/10'
                : '-[#F87171]/45 -[#F87171]/10'
            }`}
          >
            <p className="text-xs font-bold uppercase tracking-widest text-white">
              {submittedResult.passed ? 'Assessment Passed' : 'Review Recommended'}
            </p>
            <p className="mt-2 text-5xl font-bold text-white tabular-nums" style={{ fontFamily: 'var(--font-display)' }}>
              {submittedResult.scorePercent}%
            </p>
            <p className="mt-1 text-sm text-[#F5F5F4]">
              {submittedResult.correctCount} / {activeExam.questions.length} correct · Pass mark: {activeExam.passingPercent}%
              {submittedResult.earnedXp > 0 && ` · +${submittedResult.earnedXp} XP earned!`}
            </p>
            <button
              type="button"
              onClick={() => startExam(activeExam)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#34D399] px-5 py-2 text-xs font-bold text-[#111111] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retake Exam
            </button>
          </div>
        )}

        <div className="space-y-5">
          {activeExam.questions.map((q, idx) => {
            const chosen = answers[q.id];
            const isCorrect = chosen === q.correctIndex;
            return (
              <div key={q.id} className="rounded-xl border border-[#34D399]/20 bg-[#1A1A1A] p-5 space-y-3">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase text-[#34D399]">
                  <span>Q{idx + 1}</span>
                  <span className="text-[#A8A29E]">·</span>
                  <span className="text-[#34D399]">{q.type}</span>
                  <span className="text-[#A8A29E]">·</span>
                  <span className="text-[#A8A29E]">{q.category}</span>
                </div>
                <p className="text-sm font-semibold text-white">{q.prompt}</p>
                {q.snippet && (
                  <pre className="overflow-x-auto rounded-xl bg-[#111111] border border-[#2E2E2E] p-3 text-xs text-[#F5F5F4]" style={{ fontFamily: 'var(--font-mono)' }}>
                    {q.snippet}
                  </pre>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, oi) => {
                    const selected = chosen === oi;
                    let cls = 'border-[#2E2E2E] bg-[#111111] text-[#F5F5F4] hover:border-[#34D399]/50';
                    if (submittedResult) {
                      if (oi === q.correctIndex) cls = '-[#34D399] -[#34D399]/15 text-[#F5F5F4]';
                      else if (selected) cls = '-[#F87171] -[#F87171]/15 text-[#F5F5F4]';
                    } else if (selected) {
                      cls = 'border-[#34D399] bg-[#34D399]/15 text-white';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(submittedResult)}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                        className={`rounded-xl border p-3 text-left text-xs transition-all cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {submittedResult && (
                  <div className="flex items-start gap-2 rounded-xl border border-white/[0.08] bg-[#111111] p-3 text-xs text-[#A8A29E]">
                    {isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-[#34D399] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 text-[#F87171] shrink-0 mt-0.5" />
                    )}
                    <span>{q.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!submittedResult && (
          <button
            type="button"
            onClick={handleFinish}
            className="cyber-glow-btn-primary rounded-xl bg-[#34D399] hover:bg-[#6EE7B7] px-8 py-3 text-sm font-bold text-[#111111] cursor-pointer"
          >
            Submit Exam & Grade
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {ACADEMY_EXAMS.map((exam) => {
          const passedBefore = history.some((h) => h.examId === exam.id && h.passed);
          return (
            <div
              key={exam.id}
              className="flex flex-col justify-between rounded-xl border border-[#34D399]/20 bg-[#1A1A1A] p-6"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-[#FBBF24] font-semibold">
                    <Clock className="h-3.5 w-3.5" /> {exam.durationMinutes} min
                  </span>
                  {passedBefore && (
                    <span className="inline-flex items-center gap-1 text-[#34D399] font-bold">
                      <Award className="h-3.5 w-3.5" /> Passed
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  {exam.title}
                </h3>
                <p className="mt-2 text-xs text-[#A8A29E] leading-relaxed">{exam.description}</p>
                <p className="mt-3 text-[11px] text-[#A8A29E]">
                  {exam.questions.length} mixed questions · {exam.passingPercent}% pass · +{exam.xpReward} XP
                </p>
              </div>
              <button
                type="button"
                onClick={() => startExam(exam)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#34D399] hover:bg-[#6EE7B7] py-2.5 text-xs font-bold text-[#111111] cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" /> Start Timed Exam
              </button>
            </div>
          );
        })}
      </div>

      {/* Exam History */}
      <div className="rounded-xl border border-[#34D399]/20 bg-[#1A1A1A] p-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">Exam History</h3>
        {history.length === 0 ? (
          <p className="text-xs text-[#A8A29E]">No practice exams attempted yet. Start any timed assessment above.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="text-[#A8A29E] uppercase text-[10px] border-b border-white/[0.08]">
                <tr>
                  <th className="py-2 pr-4">Exam</th>
                  <th className="py-2 pr-4">Score</th>
                  <th className="py-2 pr-4">Result</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 pr-4 text-white font-semibold">{h.examTitle}</td>
                    <td className="py-2.5 pr-4 text-[#34D399]">
                      {h.scorePercent}% ({h.correctCount}/{h.totalQuestions})
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className={h.passed ? 'text-[#34D399] font-bold' : 'text-[#F87171] font-bold'}>
                        {h.passed ? 'PASSED' : 'RETRY'}
                      </span>
                    </td>
                    <td className="py-2.5 text-[#A8A29E]">{new Date(h.timestamp).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
