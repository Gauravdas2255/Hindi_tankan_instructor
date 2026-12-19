import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ClipboardPaste,
  Download,
  Info,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ComparisonLayoutMode, ComparisonView } from './components/ComparisonView';
import { MistakeTable } from './components/MistakeTable';
import { Scorecard } from './components/Scorecard';
import { ScoringGuide } from './components/ScoringGuide';
import { SettingsPanel } from './components/SettingsPanel';
import { SAMPLE_PASSAGES } from './data/samples';
import { AlignedToken, JudgeSettings } from './types/judge';
import {
  DEFAULT_SETTINGS,
  buildCsvReport,
  downloadCsvFile,
  evaluateHindiTyping,
} from './utils/hindiJudge';

const STORAGE_KEY_SETTINGS = 'lipijudge_settings_v1';

function loadSavedSettings(): JudgeSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<JudgeSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      halfMistakeSubtypes: Array.isArray(parsed.halfMistakeSubtypes)
        ? parsed.halfMistakeSubtypes
        : DEFAULT_SETTINGS.halfMistakeSubtypes,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function countQuickWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export default function App() {
  const initialSample = SAMPLE_PASSAGES[0];
  const [referenceText, setReferenceText] = useState<string>(initialSample.reference);
  const [participantText, setParticipantText] = useState<string>(initialSample.participant);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(initialSample.id);
  const [settings, setSettings] = useState<JudgeSettings>(loadSavedSettings);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [layoutMode, setLayoutMode] = useState<ComparisonLayoutMode>('side-by-side');
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [pasteFeedback, setPasteFeedback] = useState<'ref' | 'typed' | null>(null);

  const reportSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts
    }
  }, [settings]);

  const result = useMemo(
    () => evaluateHindiTyping(referenceText, participantText, settings),
    [referenceText, participantText, settings]
  );

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_PASSAGES.find((s) => s.id === sampleId);
    if (!sample) return;
    setReferenceText(sample.reference);
    setParticipantText(sample.participant);
    setActiveSampleId(sample.id);
    setSelectedTokenId(null);
    setSettings((prev) => ({ ...prev, strictness: sample.recommendedStrictness }));
  };

  const handleSwapTexts = () => {
    const prevRef = referenceText;
    setReferenceText(participantText);
    setParticipantText(prevRef);
    setActiveSampleId(null);
    setSelectedTokenId(null);
  };

  const handleClearAll = () => {
    setReferenceText('');
    setParticipantText('');
    setActiveSampleId(null);
    setSelectedTokenId(null);
  };

  const handlePaste = async (target: 'ref' | 'typed') => {
    try {
      const text = await navigator.clipboard.readText();
      if (target === 'ref') setReferenceText(text);
      else setParticipantText(text);
      setActiveSampleId(null);
      setSelectedTokenId(null);
      setPasteFeedback(target);
      window.setTimeout(() => setPasteFeedback(null), 1600);
    } catch {
      // Clipboard API may be blocked in some browsers without permission
    }
  };

  const handleEvaluateClick = () => {
    setSelectedTokenId(null);
    reportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectToken = (token: AlignedToken) => {
    setSelectedTokenId((prev) => (prev === token.id ? null : token.id));
  };

  const handleDownloadCsv = () => {
    const csv = buildCsvReport(result, settings);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`hindi-typing-report-${stamp}.csv`, csv);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const refWordCount = countQuickWords(referenceText);
  const typedWordCount = countQuickWords(participantText);

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0F172A] flex flex-col">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            LipiJudge
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]"
          >
            <a
              href="#inputs"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Inputs
            </a>
            <a
              href="#comparison-view"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Comparison
            </a>
            <a
              href="#mistake-log"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Mistake Log
            </a>
            <a
              href="#scoring-guide"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Scoring Guide
            </a>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleEvaluateClick}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Evaluate Now
            </button>
          </div>
        </div>
      </header>

      {/* Print-Only Official Exam Report Header */}
      <div className="print-only max-w-[1280px] w-full mx-auto px-2 pb-4 mb-5 border-b border-[#0F172A]">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-bold text-[#0F172A]">
              Hindi Typing Evaluation Report
            </h1>
            <p className="text-xs text-[#475569] mt-0.5">
              Generated with LipiJudge · {result.evaluatedAt}
            </p>
          </div>
          <div className="text-right text-xs text-[#475569] tabular-nums">
            <div>
              Mode: {settings.strictness === 'strict' ? 'Strict' : 'Lenient'} ·{' '}
              {settings.scoringMode === 'half-full' ? 'Half / Full Mistake' : 'Per-Word Penalty'}
            </div>
            <div>
              NFC Normalization: {settings.unicodeNormalization ? 'On' : 'Off'} · ZWJ/ZWNJ:{' '}
              {settings.zwjMode === 'preserve' ? 'Preserved' : 'Ignored'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main id="top" className="flex-1 max-w-[1280px] w-full mx-auto px-5 sm:px-8 py-8 space-y-7">
        {/* Page Heading & Quick Sample Controls */}
        <section className="no-print flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 pb-1">
          <div className="max-w-2xl space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Hindi Typing Judge &amp; Answer Key Comparator
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              Compare a reference Hindi answer key against a participant&apos;s typed passage with word-level Levenshtein alignment, Devanagari matra and nukta detection, and printable exam scoring.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#64748B] mr-1">Samples:</span>
            {SAMPLE_PASSAGES.map((sample) => {
              const isActive = activeSampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleLoadSample(sample.id)}
                  title={sample.description}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#94A3B8] hover:text-[#0F172A]'
                  }`}
                >
                  {sample.title}
                </button>
              );
            })}
          </div>
        </section>

        {/* Input Bench */}
        <section id="inputs" aria-label="Text inputs" className="no-print space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Reference Answer Key */}
            <div className="flex flex-col border border-[#E2E8F0] bg-white rounded-xl overflow-hidden focus-within:border-[#1E3A8A] transition-colors">
              <div className="px-5 py-3 border-b border-[#E2E8F0] bg-[#FAFBFD] flex items-center justify-between gap-3">
                <div>
                  <label
                    htmlFor="reference-input"
                    className="block text-sm font-semibold text-[#0F172A]"
                  >
                    1. Reference Answer Key
                  </label>
                  <span className="text-[11px] text-[#64748B]">
                    Actual correct Hindi text
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-[#64748B] tabular-nums whitespace-nowrap">
                    {refWordCount} words · {referenceText.length} chars
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePaste('ref')}
                    title="Paste from clipboard"
                    className="p-1.5 rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer"
                    aria-label="Paste reference text"
                  >
                    <ClipboardPaste className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReferenceText('');
                      setActiveSampleId(null);
                      setSelectedTokenId(null);
                    }}
                    title="Clear reference text"
                    className="p-1.5 rounded-md text-[#475569] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                    aria-label="Clear reference text"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <textarea
                id="reference-input"
                value={referenceText}
                onChange={(e) => {
                  setReferenceText(e.target.value);
                  setActiveSampleId(null);
                }}
                placeholder="यहाँ सही हिंदी उत्तर कुंजी (Reference Answer Key) पेस्ट करें…"
                spellCheck={false}
                rows={7}
                className="flex-1 w-full p-5 font-hindi text-[16px] leading-[1.9] text-[#0F172A] placeholder:text-[#94A3B8] resize-y bg-white focus:outline-none"
              />
              {pasteFeedback === 'ref' && (
                <div className="px-5 py-1.5 text-xs text-[#047857] bg-[#ECFDF5] border-t border-[#E2E8F0]">
                  Pasted from clipboard.
                </div>
              )}
            </div>

            {/* Participant Typed Input */}
            <div className="flex flex-col border border-[#E2E8F0] bg-white rounded-xl overflow-hidden focus-within:border-[#1E3A8A] transition-colors">
              <div className="px-5 py-3 border-b border-[#E2E8F0] bg-[#FAFBFD] flex items-center justify-between gap-3">
                <div>
                  <label
                    htmlFor="participant-input"
                    className="block text-sm font-semibold text-[#0F172A]"
                  >
                    2. Participant&apos;s Input
                  </label>
                  <span className="text-[11px] text-[#64748B]">
                    Candidate&apos;s typed Hindi text
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-[#64748B] tabular-nums whitespace-nowrap">
                    {typedWordCount} words · {participantText.length} chars
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePaste('typed')}
                    title="Paste from clipboard"
                    className="p-1.5 rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer"
                    aria-label="Paste participant text"
                  >
                    <ClipboardPaste className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setParticipantText('');
                      setActiveSampleId(null);
                      setSelectedTokenId(null);
                    }}
                    title="Clear participant text"
                    className="p-1.5 rounded-md text-[#475569] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                    aria-label="Clear participant text"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <textarea
                id="participant-input"
                value={participantText}
                onChange={(e) => {
                  setParticipantText(e.target.value);
                  setActiveSampleId(null);
                }}
                placeholder="यहाँ प्रतिभागी द्वारा टाइप किया गया हिंदी पाठ पेस्ट करें…"
                spellCheck={false}
                rows={7}
                className="flex-1 w-full p-5 font-hindi text-[16px] leading-[1.9] text-[#0F172A] placeholder:text-[#94A3B8] resize-y bg-white focus:outline-none"
              />
              {pasteFeedback === 'typed' && (
                <div className="px-5 py-1.5 text-xs text-[#047857] bg-[#ECFDF5] border-t border-[#E2E8F0]">
                  Pasted from clipboard.
                </div>
              )}
            </div>
          </div>

          {/* Quiet Encoding Note + Utility Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
            <p className="inline-flex items-start gap-2 text-xs text-[#64748B] leading-relaxed">
              <Info className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="font-medium text-[#475569]">Encoding note:</strong> Both inputs must use the same font encoding (both Unicode/Mangal or both KrutiDev). Do not mix Unicode text with legacy ASCII fonts.
              </span>
            </p>
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={handleSwapTexts}
                className="text-xs font-medium text-[#475569] hover:text-[#1E3A8A] transition-colors whitespace-nowrap cursor-pointer"
              >
                Swap texts
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#B91C1C] transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear both</span>
              </button>
            </div>
          </div>

          {/* Dynamic Encoding Mismatch Alert */}
          {result.encodingWarning.detected && (
            <div
              role="alert"
              className="flex items-start gap-3 px-4 py-3 rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] text-xs text-[#92400E]"
            >
              <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="leading-relaxed">
                <strong className="font-semibold">Encoding mismatch warning: </strong>
                {result.encodingWarning.message}
              </div>
            </div>
          )}

          {/* Collapsible Settings Panel */}
          <SettingsPanel
            settings={settings}
            onChange={setSettings}
            isOpen={settingsOpen}
            onToggle={() => setSettingsOpen((prev) => !prev)}
          />
        </section>

        {/* Evaluation Report Header + Export Controls */}
        <div ref={reportSectionRef} className="space-y-6 scroll-mt-20">
          <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
            <div className="space-y-0.5">
              <h2 className="font-display text-xl font-semibold text-[#0F172A]">
                Evaluation Report
              </h2>
              <p className="text-xs text-[#64748B] tabular-nums">
                Evaluated {result.evaluatedAt} · Updates live as you edit text or settings
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={result.summary.totalRefWords === 0 && result.summary.totalTypedWords === 0}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] hover:border-[#94A3B8] hover:bg-[#F8FAFC] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download CSV</span>
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                disabled={result.summary.totalRefWords === 0 && result.summary.totalTypedWords === 0}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>

          {/* Scorecard Summary */}
          <Scorecard summary={result.summary} settings={settings} />

          {/* Color-Coded Side-by-Side / Unified Comparison */}
          <ComparisonView
            tokens={result.tokens}
            layoutMode={layoutMode}
            onLayoutChange={setLayoutMode}
            selectedTokenId={selectedTokenId}
            onSelectToken={handleSelectToken}
          />

          {/* Detailed Mistake Table */}
          <MistakeTable
            mistakes={result.mistakes}
            selectedTokenId={selectedTokenId}
            onSelectToken={handleSelectToken}
          />
        </div>

        {/* Scoring Rules & Edge Case Reference */}
        <ScoringGuide />
      </main>

      {/* Clean Minimal Footer */}
      <footer className="no-print border-t border-[#E2E8F0] bg-white mt-8">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>LipiJudge · Offline-capable Hindi Typing Exam Evaluator</span>
          <span>Runs entirely in your browser — no text leaves your device.</span>
        </div>
      </footer>
    </div>
  );
}
