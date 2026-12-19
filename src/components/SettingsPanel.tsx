import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { ErrorSubtype, JudgeSettings } from '../types/judge';
import { DEFAULT_HALF_MISTAKE_SUBTYPES, DEFAULT_SETTINGS } from '../utils/hindiJudge';

interface SettingsPanelProps {
  settings: JudgeSettings;
  onChange: (next: JudgeSettings) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const HALF_MISTAKE_CANDIDATES: ErrorSubtype[] = DEFAULT_HALF_MISTAKE_SUBTYPES;

export function SettingsPanel({ settings, onChange, isOpen, onToggle }: SettingsPanelProps) {
  const update = <K extends keyof JudgeSettings>(key: K, value: JudgeSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const toggleHalfSubtype = (subtype: ErrorSubtype) => {
    const exists = settings.halfMistakeSubtypes.includes(subtype);
    const next = exists
      ? settings.halfMistakeSubtypes.filter((s) => s !== subtype)
      : [...settings.halfMistakeSubtypes, subtype];
    update('halfMistakeSubtypes', next);
  };

  const parseNumber = (raw: string, fallback: number, min = 0) => {
    const n = Number(raw);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, n);
  };

  const activeSummary = [
    settings.strictness === 'strict' ? 'Strict' : 'Lenient',
    settings.scoringMode === 'half-full' ? 'Half / Full Weighting' : 'Flat Penalty',
    `Max ${settings.maxScore}`,
    settings.unicodeNormalization ? 'NFC On' : 'NFC Off',
    settings.zwjMode === 'preserve' ? 'ZWJ Preserved' : 'ZWJ Ignored',
  ];

  return (
    <section
      aria-label="Evaluation settings"
      className="no-print border border-[#E2E8F0] bg-white rounded-xl overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="flex items-center gap-2.5 text-sm font-semibold text-[#0F172A] hover:text-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#475569]" aria-hidden="true" />
          <span>Evaluation Settings</span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
          )}
        </button>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B]">
          {activeSummary.map((item, idx) => (
            <span key={item} className="inline-flex items-center gap-2.5 whitespace-nowrap">
              {idx > 0 && (
                <span className="text-[#CBD5E1]" aria-hidden="true">
                  ·
                </span>
              )}
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-[#E2E8F0] bg-[#FAFBFD] px-5 py-5 space-y-6">
          {/* Primary Controls Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Strictness Mode */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#334155]">
                Strictness Mode
              </label>
              <div
                role="group"
                aria-label="Strictness Mode"
                className="grid grid-cols-2 gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => update('strictness', 'strict')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    settings.strictness === 'strict'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Strict
                </button>
                <button
                  type="button"
                  onClick={() => update('strictness', 'lenient')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    settings.strictness === 'lenient'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Lenient
                </button>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {settings.strictness === 'strict'
                  ? 'Flags any matra, nukta, halant, or punctuation (।, ॥, , .) mismatch.'
                  : 'Ignores punctuation marks, extra spaces, and line breaks.'}
              </p>
            </div>

            {/* Scoring System */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#334155]">
                Penalty Rule
              </label>
              <div
                role="group"
                aria-label="Penalty Rule"
                className="grid grid-cols-2 gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => update('scoringMode', 'flat')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    settings.scoringMode === 'flat'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Per Word
                </button>
                <button
                  type="button"
                  onClick={() => update('scoringMode', 'half-full')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    settings.scoringMode === 'half-full'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Half / Full
                </button>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {settings.scoringMode === 'flat'
                  ? 'Deduct fixed marks separately for wrong, omitted, and extra words.'
                  : 'Weight minor Hindi errors as half-mistakes and major errors as full.'}
              </p>
            </div>

            {/* Max Score */}
            <div className="space-y-2">
              <label htmlFor="max-score-input" className="block text-xs font-semibold text-[#334155]">
                Total Marks / Max Score
              </label>
              <input
                id="max-score-input"
                type="number"
                min={1}
                step={1}
                value={settings.maxScore}
                onChange={(e) => update('maxScore', parseNumber(e.target.value, 100, 1))}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono tabular-nums text-[#0F172A]"
              />
              <p className="text-xs text-[#64748B] leading-relaxed">
                Final score starts at max marks and floors at 0.
              </p>
            </div>

            {/* ZWJ/ZWNJ Mode */}
            <div className="space-y-2">
              <label htmlFor="zwj-mode-select" className="block text-xs font-semibold text-[#334155]">
                ZWJ / ZWNJ Handling
              </label>
              <select
                id="zwj-mode-select"
                value={settings.zwjMode}
                onChange={(e) => update('zwjMode', e.target.value as JudgeSettings['zwjMode'])}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A]"
              >
                <option value="preserve">Preserve joiners (strict conjuncts)</option>
                <option value="ignore">Ignore ZWJ / ZWNJ differences</option>
              </select>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Safely handles invisible U+200C / U+200D markers in Devanagari words.
              </p>
            </div>
          </div>

          {/* Penalty Inputs Row */}
          <div className="border-t border-[#E2E8F0] pt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {settings.scoringMode === 'flat' ? (
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="pen-wrong" className="block text-xs font-medium text-[#334155]">
                    Wrong Word Penalty
                  </label>
                  <input
                    id="pen-wrong"
                    type="number"
                    min={0}
                    step={0.25}
                    value={settings.wrongPenalty}
                    onChange={(e) => update('wrongPenalty', parseNumber(e.target.value, 1, 0))}
                    className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono tabular-nums text-[#0F172A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pen-omit" className="block text-xs font-medium text-[#334155]">
                    Omitted Word Penalty
                  </label>
                  <input
                    id="pen-omit"
                    type="number"
                    min={0}
                    step={0.25}
                    value={settings.omittedPenalty}
                    onChange={(e) => update('omittedPenalty', parseNumber(e.target.value, 1, 0))}
                    className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono tabular-nums text-[#0F172A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pen-extra" className="block text-xs font-medium text-[#334155]">
                    Extra Word Penalty
                  </label>
                  <input
                    id="pen-extra"
                    type="number"
                    min={0}
                    step={0.25}
                    value={settings.extraPenalty}
                    onChange={(e) => update('extraPenalty', parseNumber(e.target.value, 0.5, 0))}
                    className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono tabular-nums text-[#0F172A]"
                  />
                </div>
              </div>
            ) : (
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="pen-full" className="block text-xs font-medium text-[#334155]">
                      Full Mistake Deduction (marks)
                    </label>
                    <input
                      id="pen-full"
                      type="number"
                      min={0}
                      step={0.25}
                      value={settings.fullMistakePenalty}
                      onChange={(e) =>
                        update('fullMistakePenalty', parseNumber(e.target.value, 1, 0))
                      }
                      className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono tabular-nums text-[#0F172A]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="pen-half" className="block text-xs font-medium text-[#334155]">
                      Half Mistake Deduction (marks)
                    </label>
                    <input
                      id="pen-half"
                      type="number"
                      min={0}
                      step={0.25}
                      value={settings.halfMistakePenalty}
                      onChange={(e) =>
                        update('halfMistakePenalty', parseNumber(e.target.value, 0.5, 0))
                      }
                      className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono tabular-nums text-[#0F172A]"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#334155]">
                    Count these error types as Half Mistakes (unchecked = Full):
                  </span>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {HALF_MISTAKE_CANDIDATES.map((sub) => (
                      <label
                        key={sub}
                        className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={settings.halfMistakeSubtypes.includes(sub)}
                          onChange={() => toggleHalfSubtype(sub)}
                          className="w-4 h-4 rounded border-[#CBD5E1] accent-[#1E3A8A]"
                        />
                        <span>{sub}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Toggle Checkboxes */}
            <div className="lg:col-span-5 space-y-3 lg:border-l lg:border-[#E2E8F0] lg:pl-6">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={settings.unicodeNormalization}
                  onChange={(e) => update('unicodeNormalization', e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[#CBD5E1] accent-[#1E3A8A]"
                />
                <span className="text-xs text-[#0F172A] leading-relaxed">
                  <strong className="font-semibold">Unicode Normalization (NFC + Nukta)</strong>
                  <span className="block text-[#64748B]">
                    Matches visually identical Devanagari letters such as precomposed vs decomposed nukta (ड़, ज़, फ़).
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={settings.ignoreCaseLatin}
                  onChange={(e) => update('ignoreCaseLatin', e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[#CBD5E1] accent-[#1E3A8A]"
                />
                <span className="text-xs text-[#0F172A] leading-relaxed">
                  <strong className="font-semibold">Ignore Latin Letter Case</strong>
                  <span className="block text-[#64748B]">
                    Useful when passages contain English abbreviations or acronyms.
                  </span>
                </span>
              </label>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onChange(DEFAULT_SETTINGS)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#1E3A8A] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset defaults</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
