import { JudgeSettings, JudgeSummary } from '../types/judge';

interface ScorecardProps {
  summary: JudgeSummary;
  settings: JudgeSettings;
}

export function Scorecard({ summary, settings }: ScorecardProps) {
  const {
    totalRefWords,
    correctWords,
    wrongWords,
    omittedWords,
    extraWords,
    totalPenalty,
    finalScore,
    maxScore,
    accuracyPercent,
    fullMistakes,
    halfMistakes,
  } = summary;

  const refBase = Math.max(1, totalRefWords);
  const correctPct = totalRefWords === 0 ? 0 : (correctWords / refBase) * 100;
  const wrongPct = totalRefWords === 0 ? 0 : (wrongWords / refBase) * 100;
  const omittedPct = totalRefWords === 0 ? 0 : (omittedWords / refBase) * 100;

  return (
    <section
      aria-label="Scorecard summary"
      className="border border-[#E2E8F0] bg-white rounded-xl overflow-hidden print-flat print-break-inside-avoid"
    >
      {/* Top Score & Accuracy Headline Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
        {/* Final Score Focal Anchor */}
        <div className="lg:col-span-4 px-6 py-5 flex flex-col justify-between gap-2 bg-[#FAFBFD]">
          <span className="text-xs font-semibold text-[#475569]">Final Score</span>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-4xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
              {finalScore}
            </span>
            <span className="font-mono text-lg text-[#64748B] tabular-nums">
              / {maxScore}
            </span>
          </div>
          <div className="text-xs text-[#64748B] tabular-nums">
            Deduction: <span className="font-mono font-medium text-[#B91C1C]">−{totalPenalty}</span>
            {settings.scoringMode === 'half-full' && (
              <>
                <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">
                  ·
                </span>
                <span>
                  {fullMistakes} full, {halfMistakes} half
                </span>
              </>
            )}
          </div>
        </div>

        {/* Detailed Metric Grid */}
        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 divide-x divide-y sm:divide-y-0 divide-[#E2E8F0]">
          <div className="px-4 py-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-[#475569]">Accuracy</span>
            <span className="font-mono text-2xl font-semibold text-[#1E3A8A] tabular-nums">
              {accuracyPercent}%
            </span>
            <span className="text-[11px] text-[#64748B]">of reference</span>
          </div>

          <div className="px-4 py-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-[#475569]">Reference</span>
            <span className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
              {totalRefWords}
            </span>
            <span className="text-[11px] text-[#64748B]">total words</span>
          </div>

          <div className="px-4 py-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-[#047857]">Correct</span>
            <span className="font-mono text-2xl font-semibold text-[#047857] tabular-nums">
              {correctWords}
            </span>
            <span className="text-[11px] text-[#64748B]">exact match</span>
          </div>

          <div className="px-4 py-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-[#B91C1C]">Wrong</span>
            <span className="font-mono text-2xl font-semibold text-[#B91C1C] tabular-nums">
              {wrongWords}
            </span>
            <span className="text-[11px] text-[#64748B]">misspelled</span>
          </div>

          <div className="px-4 py-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-[#92400E]">Omitted</span>
            <span className="font-mono text-2xl font-semibold text-[#92400E] tabular-nums">
              {omittedWords}
            </span>
            <span className="text-[11px] text-[#64748B]">missing</span>
          </div>

          <div className="px-4 py-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-[#1D4ED8]">Extra</span>
            <span className="font-mono text-2xl font-semibold text-[#1D4ED8] tabular-nums">
              {extraWords}
            </span>
            <span className="text-[11px] text-[#64748B]">added</span>
          </div>
        </div>
      </div>

      {/* Reference Word Composition Bar */}
      {totalRefWords > 0 && (
        <div className="border-t border-[#E2E8F0] px-6 py-3 bg-white flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="text-xs font-medium text-[#475569] whitespace-nowrap shrink-0">
            Reference Coverage
          </span>
          <div
            className="flex-1 h-2.5 rounded-full overflow-hidden bg-[#F1F5F9] flex"
            role="img"
            aria-label={`${correctWords} correct, ${wrongWords} wrong, ${omittedWords} omitted out of ${totalRefWords} reference words`}
          >
            <div
              style={{ width: `${correctPct}%` }}
              className="bg-[#059669] transition-all duration-200"
              title={`Correct: ${correctWords}`}
            />
            <div
              style={{ width: `${wrongPct}%` }}
              className="bg-[#DC2626] transition-all duration-200"
              title={`Wrong: ${wrongWords}`}
            />
            <div
              style={{ width: `${omittedPct}%` }}
              className="bg-[#D97706] transition-all duration-200"
              title={`Omitted: ${omittedWords}`}
            />
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#64748B] tabular-nums whitespace-nowrap shrink-0">
            <span>{Math.round(correctPct)}% match</span>
            <span aria-hidden="true">·</span>
            <span>{wrongWords + omittedWords + extraWords} total errors</span>
          </div>
        </div>
      )}
    </section>
  );
}
