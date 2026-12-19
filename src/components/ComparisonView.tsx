import { Check, MinusCircle, PlusCircle, XCircle, ArrowRight } from 'lucide-react';
import { AlignedToken } from '../types/judge';
import { formatCodepoints } from '../utils/hindiJudge';

export type ComparisonLayoutMode = 'side-by-side' | 'unified';

interface ComparisonViewProps {
  tokens: AlignedToken[];
  layoutMode: ComparisonLayoutMode;
  onLayoutChange: (mode: ComparisonLayoutMode) => void;
  selectedTokenId: string | null;
  onSelectToken: (token: AlignedToken) => void;
}

export function ComparisonView({
  tokens,
  layoutMode,
  onLayoutChange,
  selectedTokenId,
  onSelectToken,
}: ComparisonViewProps) {
  const selectedToken = tokens.find((t) => t.id === selectedTokenId) ?? null;

  return (
    <section
      id="comparison-view"
      aria-label="Color-coded comparison report"
      className="border border-[#E2E8F0] bg-white rounded-xl overflow-hidden print-flat"
    >
      {/* Section Header + Legend + View Mode */}
      <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#FAFBFD] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            Color-Coded Comparison
          </h2>
          {/* Accessible Legend: icon + label + swatch */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-block w-3 h-3 rounded-xs bg-[#ECFDF5] border border-[#059669]/40" aria-hidden="true" />
              <Check className="w-3 h-3 text-[#047857]" aria-hidden="true" />
              <span>Correct</span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-block w-3 h-3 rounded-xs bg-[#FEF2F2] border border-[#DC2626]/50" aria-hidden="true" />
              <XCircle className="w-3 h-3 text-[#B91C1C]" aria-hidden="true" />
              <span>Wrong (expected → typed)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-block w-3 h-3 rounded-xs bg-[#FEF3C7] border border-[#D97706]/50" aria-hidden="true" />
              <MinusCircle className="w-3 h-3 text-[#92400E]" aria-hidden="true" />
              <span className="line-through">Omitted</span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-block w-3 h-3 rounded-xs bg-[#EFF6FF] border border-[#2563EB]/50" aria-hidden="true" />
              <PlusCircle className="w-3 h-3 text-[#1D4ED8]" aria-hidden="true" />
              <span>+ Extra</span>
            </span>
          </div>
        </div>

        <div
          role="group"
          aria-label="Comparison view layout"
          className="no-print inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg self-start lg:self-auto"
        >
          <button
            type="button"
            onClick={() => onLayoutChange('side-by-side')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layoutMode === 'side-by-side'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Side-by-Side
          </button>
          <button
            type="button"
            onClick={() => onLayoutChange('unified')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layoutMode === 'unified'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Unified Diff
          </button>
        </div>
      </div>

      {/* Empty State */}
      {tokens.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-[#334155]">
            No text to compare yet
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Paste both a Reference Answer Key and Participant Input above, or load a sample passage.
          </p>
        </div>
      ) : layoutMode === 'side-by-side' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
          {/* Reference Pane */}
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E2E8F0]">
              <h3 className="text-xs font-semibold text-[#334155]">
                Reference Answer Key (Expected)
              </h3>
              <span className="text-xs text-[#64748B] tabular-nums">
                {tokens.filter((t) => t.refWord).length} words
              </span>
            </div>
            <div className="font-hindi text-[17px] leading-[2.25] flex flex-wrap items-baseline gap-x-1.5 gap-y-2">
              {tokens.map((tok) => {
                const isSelected = tok.id === selectedTokenId;
                if (tok.type === 'extra') {
                  return null;
                }
                if (tok.type === 'correct') {
                  return (
                    <span
                      key={tok.id}
                      className="px-1.5 py-0.5 rounded-sm bg-[#ECFDF5] text-[#065F46]"
                    >
                      {tok.refWord}
                    </span>
                  );
                }
                if (tok.type === 'wrong') {
                  return (
                    <button
                      key={tok.id}
                      type="button"
                      onClick={() => onSelectToken(tok)}
                      title={`Error #${tok.errorNumber}: ${tok.subtype}`}
                      className={`px-1.5 py-0.5 rounded-sm bg-[#FEF2F2] text-[#991B1B] underline decoration-[#DC2626] decoration-2 underline-offset-4 cursor-pointer transition-all ${
                        isSelected ? 'ring-2 ring-[#1E3A8A] ring-offset-1' : 'hover:bg-[#FEE2E2]'
                      }`}
                    >
                      {tok.refWord}
                    </button>
                  );
                }
                // Omitted
                return (
                  <button
                    key={tok.id}
                    type="button"
                    onClick={() => onSelectToken(tok)}
                    title={`Error #${tok.errorNumber}: Omitted word`}
                    className={`px-1.5 py-0.5 rounded-sm bg-[#FEF3C7] text-[#92400E] line-through decoration-[#B45309] decoration-2 cursor-pointer transition-all ${
                      isSelected ? 'ring-2 ring-[#1E3A8A] ring-offset-1' : 'hover:bg-[#FDE68A]'
                    }`}
                  >
                    {tok.refWord}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Participant Pane */}
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E2E8F0]">
              <h3 className="text-xs font-semibold text-[#334155]">
                Participant&apos;s Typed Input (Evaluated)
              </h3>
              <span className="text-xs text-[#64748B] tabular-nums">
                {tokens.filter((t) => t.typedWord).length} words
              </span>
            </div>
            <div className="font-hindi text-[17px] leading-[2.25] flex flex-wrap items-baseline gap-x-1.5 gap-y-2">
              {tokens.map((tok) => {
                const isSelected = tok.id === selectedTokenId;
                if (tok.type === 'correct') {
                  return (
                    <span
                      key={tok.id}
                      className="px-1.5 py-0.5 rounded-sm bg-[#ECFDF5] text-[#065F46]"
                    >
                      {tok.typedWord}
                    </span>
                  );
                }
                if (tok.type === 'wrong') {
                  return (
                    <button
                      key={tok.id}
                      type="button"
                      onClick={() => onSelectToken(tok)}
                      title={`Error #${tok.errorNumber}: ${tok.subtype}`}
                      className={`inline-flex items-baseline gap-1 px-1.5 py-0.5 rounded-sm bg-[#FEF2F2] text-[#991B1B] border border-[#DC2626]/30 cursor-pointer transition-all ${
                        isSelected ? 'ring-2 ring-[#1E3A8A] ring-offset-1' : 'hover:bg-[#FEE2E2]'
                      }`}
                    >
                      <span className="text-[14px] text-[#64748B] line-through decoration-[#94A3B8]">
                        {tok.refWord}
                      </span>
                      <span className="text-[13px] text-[#B91C1C]" aria-hidden="true">
                        →
                      </span>
                      <span className="font-medium underline decoration-[#DC2626] decoration-2 underline-offset-4">
                        {tok.typedWord}
                      </span>
                    </button>
                  );
                }
                if (tok.type === 'omitted') {
                  return (
                    <button
                      key={tok.id}
                      type="button"
                      onClick={() => onSelectToken(tok)}
                      title={`Error #${tok.errorNumber}: Missing "${tok.refWord}"`}
                      className={`px-1.5 py-0.5 rounded-sm bg-[#FEF3C7] text-[#92400E] border border-dashed border-[#D97706]/60 text-[13px] font-sans cursor-pointer transition-all ${
                        isSelected ? 'ring-2 ring-[#1E3A8A] ring-offset-1' : 'hover:bg-[#FDE68A]'
                      }`}
                    >
                      [missing: <span className="font-hindi line-through">{tok.refWord}</span>]
                    </button>
                  );
                }
                // Extra word
                return (
                  <button
                    key={tok.id}
                    type="button"
                    onClick={() => onSelectToken(tok)}
                    title={`Error #${tok.errorNumber}: Extra added word`}
                    className={`inline-flex items-baseline gap-0.5 px-1.5 py-0.5 rounded-sm bg-[#EFF6FF] text-[#1D4ED8] border border-dashed border-[#2563EB]/50 cursor-pointer transition-all ${
                      isSelected ? 'ring-2 ring-[#1E3A8A] ring-offset-1' : 'hover:bg-[#DBEAFE]'
                    }`}
                  >
                    <span className="font-mono text-xs" aria-hidden="true">
                      +
                    </span>
                    <span className="underline decoration-[#2563EB] decoration-dotted underline-offset-4">
                      {tok.typedWord}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Unified Inline Diff View */
        <div className="p-5 sm:p-6">
          <div className="font-hindi text-[18px] leading-[2.4] flex flex-wrap items-baseline gap-x-1.5 gap-y-2">
            {tokens.map((tok) => {
              const isSelected = tok.id === selectedTokenId;
              if (tok.type === 'correct') {
                return (
                  <span
                    key={tok.id}
                    className="px-1.5 py-0.5 rounded-sm bg-[#ECFDF5] text-[#065F46]"
                  >
                    {tok.refWord}
                  </span>
                );
              }
              if (tok.type === 'wrong') {
                return (
                  <button
                    key={tok.id}
                    type="button"
                    onClick={() => onSelectToken(tok)}
                    className={`inline-flex items-baseline gap-1 px-1.5 py-0.5 rounded-sm bg-[#FEF2F2] border border-[#DC2626]/30 text-[#991B1B] cursor-pointer transition-all ${
                      isSelected ? 'ring-2 ring-[#1E3A8A] ring-offset-1' : 'hover:bg-[#FEE2E2]'
                    }`}
                  >
                    <span className="text-[15px] text-[#64748B] line-through">{tok.refWord}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#DC2626] self-center shrink-0" aria-hidden="true" />
                    <span className="font-medium underline decoration-[#DC2626] decoration-2 underline-offset-4">
                      {tok.typedWord}
                    </span>
                  </button>
                );
              }
              if (tok.type === 'omitted') {
                return (
                  <button
                    key={tok.id}
                    type="button"
                    onClick={() => onSelectToken(tok)}
                    className={`px-1.5 py-0.5 rounded-sm bg-[#FEF3C7] text-[#92400E] line-through decoration-[#B45309] decoration-2 cursor-pointer transition-all ${
                      isSelected ? 'ring-2 ring-[#1E3A8A] ring-offset-1' : 'hover:bg-[#FDE68A]'
                    }`}
                    title={`Omitted word (#${tok.errorNumber})`}
                  >
                    {tok.refWord}
                  </button>
                );
              }
              return (
                <button
                  key={tok.id}
                  type="button"
                  onClick={() => onSelectToken(tok)}
                  className={`inline-flex items-baseline gap-0.5 px-1.5 py-0.5 rounded-sm bg-[#EFF6FF] text-[#1D4ED8] border border-dashed border-[#2563EB]/50 cursor-pointer transition-all ${
                    isSelected ? 'ring-2 ring-[#1E3A8A] ring-offset-1' : 'hover:bg-[#DBEAFE]'
                  }`}
                  title={`Extra word (#${tok.errorNumber})`}
                >
                  <span className="font-mono text-xs" aria-hidden="true">
                    +
                  </span>
                  <span>{tok.typedWord}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Mistake Quick Inspector Bar */}
      {selectedToken && selectedToken.type !== 'correct' && (
        <div className="no-print border-t border-[#E2E8F0] bg-[#FAFBFD] px-5 py-4 flex flex-col lg:flex-row lg:items-start gap-4 justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                Error #{selectedToken.errorNumber}
              </span>
              <span className="text-[#CBD5E1]" aria-hidden="true">
                ·
              </span>
              <span className="font-semibold text-[#334155]">
                {selectedToken.type === 'wrong'
                  ? 'Wrong / Misspelled'
                  : selectedToken.type === 'omitted'
                    ? 'Omitted Word'
                    : 'Extra / Added Word'}
              </span>
              <span className="text-[#CBD5E1]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#475569]">{selectedToken.subtype}</span>
              <span className="text-[#CBD5E1]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[#B91C1C] tabular-nums">
                −{selectedToken.penalty} mark{selectedToken.penalty === 1 ? '' : 's'}
              </span>
            </div>

            {selectedToken.charDiff && selectedToken.charDiff.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                <span className="font-medium">Character diff:</span>
                <span className="font-hindi text-base bg-white border border-[#E2E8F0] rounded-md px-2.5 py-0.5 tracking-wide">
                  {selectedToken.charDiff.map((part, idx) =>
                    part.status === 'equal' ? (
                      <span key={idx} className="text-[#0F172A]">
                        {part.value}
                      </span>
                    ) : part.status === 'removed' ? (
                      <span
                        key={idx}
                        className="bg-[#FEF3C7] text-[#92400E] line-through px-0.5 rounded-xs"
                        title="Expected character"
                      >
                        {part.value}
                      </span>
                    ) : (
                      <span
                        key={idx}
                        className="bg-[#FEE2E2] text-[#991B1B] underline decoration-[#DC2626] px-0.5 rounded-xs"
                        title="Typed character"
                      >
                        {part.value}
                      </span>
                    )
                  )}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-mono text-[#64748B]">
            {selectedToken.refWord && (
              <div>
                <span className="block font-sans text-[11px] font-medium text-[#475569] mb-0.5">
                  Expected Unicode
                </span>
                <span>
                  {formatCodepoints(selectedToken.refNormalized)
                    .map((cp) => `${cp.label} (${cp.hex})`)
                    .join(' · ')}
                </span>
              </div>
            )}
            {selectedToken.typedWord && (
              <div>
                <span className="block font-sans text-[11px] font-medium text-[#475569] mb-0.5">
                  Typed Unicode
                </span>
                <span>
                  {formatCodepoints(selectedToken.typedNormalized)
                    .map((cp) => `${cp.label} (${cp.hex})`)
                    .join(' · ')}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
