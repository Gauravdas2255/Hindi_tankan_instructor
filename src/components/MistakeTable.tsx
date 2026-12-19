import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { AlignedToken, ErrorType } from '../types/judge';
import { formatCodepoints } from '../utils/hindiJudge';

interface MistakeTableProps {
  mistakes: AlignedToken[];
  selectedTokenId: string | null;
  onSelectToken: (token: AlignedToken) => void;
}

type FilterOption = 'all' | Exclude<ErrorType, 'correct'>;

export function MistakeTable({ mistakes, selectedTokenId, onSelectToken }: MistakeTableProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    let wrong = 0;
    let omitted = 0;
    let extra = 0;
    for (const m of mistakes) {
      if (m.type === 'wrong') wrong++;
      else if (m.type === 'omitted') omitted++;
      else if (m.type === 'extra') extra++;
    }
    return { all: mistakes.length, wrong, omitted, extra };
  }, [mistakes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mistakes.filter((m) => {
      if (filter !== 'all' && m.type !== filter) return false;
      if (!q) return true;
      return (
        m.refWord.toLowerCase().includes(q) ||
        m.typedWord.toLowerCase().includes(q) ||
        m.subtype.toLowerCase().includes(q) ||
        String(m.errorNumber ?? '').includes(q)
      );
    });
  }, [mistakes, filter, query]);

  const toggleRow = (token: AlignedToken) => {
    onSelectToken(token);
    setExpandedId((prev) => (prev === token.id ? null : token.id));
  };

  const formatTypeText = (type: ErrorType) => {
    if (type === 'wrong') return { label: 'Wrong', className: 'text-[#B91C1C]' };
    if (type === 'omitted') return { label: 'Omitted', className: 'text-[#92400E]' };
    return { label: 'Extra', className: 'text-[#1D4ED8]' };
  };

  return (
    <section
      id="mistake-log"
      aria-label="Mistake table"
      className="border border-[#E2E8F0] bg-white rounded-xl overflow-hidden print-flat print-break-before"
    >
      {/* Header + Filter Controls */}
      <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#FAFBFD] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            Mistake Log
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            {mistakes.length === 0
              ? 'Zero discrepancies detected between the texts.'
              : `${mistakes.length} total discrepanc${mistakes.length === 1 ? 'y' : 'ies'} recorded. Click any row to inspect Unicode codepoints.`}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-3">
          {/* Segmented Filter Tabs */}
          <div
            role="group"
            aria-label="Filter mistakes by type"
            className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg"
          >
            {(
              [
                { id: 'all', label: `All (${counts.all})` },
                { id: 'wrong', label: `Wrong (${counts.wrong})` },
                { id: 'omitted', label: `Omitted (${counts.omitted})` },
                { id: 'extra', label: `Extra (${counts.extra})` },
              ] as { id: FilterOption; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search word or cause…"
              aria-label="Search mistakes"
              className="h-8 pl-8 pr-3 w-48 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      {mistakes.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#047857]">
            Perfect Match — No Mistakes Found
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Every word in the participant&apos;s input matches the reference answer key under current settings.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="px-6 py-8 text-center">
          <p className="text-sm text-[#475569]">No mistakes match your current filter or search.</p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-2 text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse print-table">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <th className="py-3 pl-5 pr-2 w-14">#</th>
                <th className="py-3 px-3 w-24">Word Pos</th>
                <th className="py-3 px-3">Reference Word</th>
                <th className="py-3 px-3">Participant Word</th>
                <th className="py-3 px-3 w-28">Error Type</th>
                <th className="py-3 px-3">Cause / Subtype</th>
                <th className="py-3 px-3 w-24 text-right">Weight</th>
                <th className="py-3 pl-3 pr-5 w-24 text-right">Penalty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {filtered.map((m) => {
                const isExpanded = expandedId === m.id;
                const isSelected = selectedTokenId === m.id;
                const typeInfo = formatTypeText(m.type);
                const posLabel =
                  m.refIndex !== null && m.typedIndex !== null
                    ? `${m.refIndex} / ${m.typedIndex}`
                    : m.refIndex !== null
                      ? `${m.refIndex} / —`
                      : `— / ${m.typedIndex}`;

                return (
                  <Fragment key={m.id}>
                    <tr
                      onClick={() => toggleRow(m)}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EFF6FF]/60'
                          : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <td className="py-3 pl-5 pr-2 font-mono text-xs font-semibold text-[#334155] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <span className="no-print text-[#94A3B8]">
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </span>
                          <span>{m.errorNumber}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                        {posLabel}
                      </td>
                      <td className="py-3 px-3 font-hindi text-[15px] text-[#0F172A]">
                        {m.refWord ? (
                          <span className={m.type === 'omitted' ? 'line-through text-[#92400E]' : ''}>
                            {m.refWord}
                          </span>
                        ) : (
                          <span className="text-[#94A3B8] font-sans text-xs">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-hindi text-[15px] text-[#0F172A]">
                        {m.typedWord ? (
                          <span
                            className={
                              m.type === 'wrong'
                                ? 'text-[#B91C1C] font-medium'
                                : m.type === 'extra'
                                  ? 'text-[#1D4ED8] font-medium'
                                  : ''
                            }
                          >
                            {m.typedWord}
                          </span>
                        ) : (
                          <span className="text-[#94A3B8] font-sans text-xs">—</span>
                        )}
                      </td>
                      <td className={`py-3 px-3 text-xs font-semibold whitespace-nowrap ${typeInfo.className}`}>
                        {typeInfo.label}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#475569] whitespace-nowrap">
                        {m.subtype}
                      </td>
                      <td className="py-3 px-3 text-right text-xs text-[#475569] whitespace-nowrap tabular-nums">
                        {m.weight === 'half' ? 'Half (0.5)' : 'Full (1.0)'}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right font-mono text-xs font-semibold text-[#B91C1C] tabular-nums whitespace-nowrap">
                        −{m.penalty}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="no-print bg-[#FAFBFD]">
                        <td colSpan={8} className="px-6 py-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                            {m.charDiff && m.charDiff.length > 0 && (
                              <div className="md:col-span-2 flex flex-wrap items-center gap-2.5">
                                <span className="font-semibold text-[#334155]">
                                  Character-level comparison:
                                </span>
                                <span className="font-hindi text-base bg-white border border-[#E2E8F0] rounded-md px-3 py-1">
                                  {m.charDiff.map((part, idx) =>
                                    part.status === 'equal' ? (
                                      <span key={idx} className="text-[#0F172A]">
                                        {part.value}
                                      </span>
                                    ) : part.status === 'removed' ? (
                                      <span
                                        key={idx}
                                        className="bg-[#FEF3C7] text-[#92400E] line-through px-0.5 rounded-xs"
                                      >
                                        {part.value}
                                      </span>
                                    ) : (
                                      <span
                                        key={idx}
                                        className="bg-[#FEE2E2] text-[#991B1B] underline decoration-[#DC2626] px-0.5 rounded-xs"
                                      >
                                        {part.value}
                                      </span>
                                    )
                                  )}
                                </span>
                                <span className="text-[#64748B] tabular-nums">
                                  Similarity: {Math.round(m.similarity * 100)}%
                                </span>
                              </div>
                            )}

                            <div>
                              <span className="block font-semibold text-[#334155] mb-1">
                                Reference Unicode Codepoints
                              </span>
                              {m.refWord ? (
                                <p className="font-mono text-[11px] text-[#475569] leading-relaxed break-words">
                                  {formatCodepoints(m.refWord)
                                    .map((cp) => `${cp.label} (${cp.hex})`)
                                    .join(' · ')}
                                </p>
                              ) : (
                                <span className="text-[#94A3B8]">None (extra word inserted)</span>
                              )}
                            </div>

                            <div>
                              <span className="block font-semibold text-[#334155] mb-1">
                                Participant Unicode Codepoints
                              </span>
                              {m.typedWord ? (
                                <p className="font-mono text-[11px] text-[#475569] leading-relaxed break-words">
                                  {formatCodepoints(m.typedWord)
                                    .map((cp) => `${cp.label} (${cp.hex})`)
                                    .join(' · ')}
                                </p>
                              ) : (
                                <span className="text-[#94A3B8]">None (word omitted)</span>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
