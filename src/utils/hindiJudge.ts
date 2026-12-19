import {
  AlignedToken,
  CharDiffPart,
  EncodingWarning,
  ErrorSubtype,
  EvaluationResult,
  JudgeSettings,
  JudgeSummary,
  MistakeWeight,
} from '../types/judge';

export const DEFAULT_HALF_MISTAKE_SUBTYPES: ErrorSubtype[] = [
  'Punctuation',
  'Nukta',
  'Anusvara / Chandrabindu',
  'Matra / Vowel Sign',
  'Half-Letter / Halant',
  'ZWJ / ZWNJ',
  'Case Difference',
];

export const DEFAULT_SETTINGS: JudgeSettings = {
  strictness: 'strict',
  scoringMode: 'flat',
  maxScore: 100,
  unicodeNormalization: true,
  zwjMode: 'preserve',
  ignoreCaseLatin: false,
  wrongPenalty: 1,
  omittedPenalty: 1,
  extraPenalty: 0.5,
  fullMistakePenalty: 1,
  halfMistakePenalty: 0.5,
  halfMistakeSubtypes: DEFAULT_HALF_MISTAKE_SUBTYPES,
};

// Regex matching Devanagari and common ASCII/typographic punctuation
const PUNCTUATION_REGEX =
  /[\u0964\u0965\u0970.,;:!?"'“”‘’()[\]{}\-–—/\\|<>@#$%^&*_+~=…।॥॰]+/g;

// Devanagari combining vowel signs (matras), nukta, anusvara, chandrabindu, visarga, halant
const NUKTA = '\u093C';
const HALANT = '\u094D';
const ANUSVARA = '\u0902';
const CHANDRABINDU = '\u0901';
const VISARGA = '\u0903';
const ZWJ = '\u200D';
const ZWNJ = '\u200C';

const MATRAS_REGEX = /[\u093E-\u094C\u0962\u0963\u0955-\u0957\u094E\u094F]/g;

// Precomposed Devanagari nukta codepoints that Unicode NFC decomposes via Composition Exclusion
const PRECOMPOSED_NUKTA_MAP: Record<string, string> = {
  '\u0958': '\u0915\u093C', // क़
  '\u0959': '\u0916\u093C', // ख़
  '\u095A': '\u0917\u093C', // ग़
  '\u095B': '\u091C\u093C', // ज़
  '\u095C': '\u0921\u093C', // ड़
  '\u095D': '\u0922\u093C', // ढ़
  '\u095E': '\u092B\u093C', // फ़
  '\u095F': '\u092F\u093C', // य़
  '\u0929': '\u0928\u093C', // ऩ
  '\u0931': '\u0930\u093C', // ऱ
  '\u0934': '\u0933\u093C', // ऴ
};

export function sanitizeBaseText(input: string): string {
  // Remove UTF-8 BOM, zero-width space (ZWSP), and normalize NBSP to regular space
  return input
    .replace(/\uFEFF/g, '')
    .replace(/\u200B/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/\r\n?/g, '\n');
}

export function normalizeDevanagariCanonical(text: string): string {
  let out = text.normalize('NFC');
  out = out.replace(
    /[\u0958-\u095F\u0929\u0931\u0934]/g,
    (ch) => PRECOMPOSED_NUKTA_MAP[ch] ?? ch
  );
  // Also normalize occasional decomposed chandrabindu/matra ordering safely
  return out.normalize('NFC');
}

export function normalizeToken(raw: string, settings: JudgeSettings): string {
  let token = sanitizeBaseText(raw);

  if (settings.unicodeNormalization) {
    token = normalizeDevanagariCanonical(token);
  }

  if (settings.zwjMode === 'ignore') {
    token = token.replace(/[\u200C\u200D]/g, '');
  }

  if (settings.strictness === 'lenient') {
    token = token.replace(PUNCTUATION_REGEX, '');
  }

  if (settings.ignoreCaseLatin) {
    token = token.toLowerCase();
  }

  return token.trim();
}

export interface TokenizedItem {
  raw: string;
  normalized: string;
}

export function tokenizeHindiText(text: string, settings: JudgeSettings): TokenizedItem[] {
  const cleaned = sanitizeBaseText(text);
  if (!cleaned.trim()) return [];

  // Split on any whitespace sequence (spaces, tabs, multiple newlines)
  const rawParts = cleaned
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0);

  const items: TokenizedItem[] = [];
  for (const part of rawParts) {
    const normalized = normalizeToken(part, settings);
    // In lenient mode, skip tokens that were pure punctuation (e.g. standalone "।" or ",")
    if (settings.strictness === 'lenient' && normalized.length === 0) {
      continue;
    }
    items.push({ raw: part, normalized });
  }
  return items;
}

export function detectEncodingMismatch(refText: string, typedText: string): EncodingWarning {
  const countScript = (text: string): 'unicode' | 'ascii' | 'empty' => {
    const stripped = text.replace(/[\s\d.,;:!?()[\]{}\-–—"']/g, '');
    if (stripped.length < 4) return 'empty';
    const devanagariMatches = stripped.match(/[\u0900-\u097F]/g) ?? [];
    const latinMatches = stripped.match(/[A-Za-z]/g) ?? [];
    const total = devanagariMatches.length + latinMatches.length;
    if (total === 0) return 'empty';
    const devRatio = devanagariMatches.length / total;
    if (devRatio >= 0.35) return 'unicode';
    if (latinMatches.length / total >= 0.7) return 'ascii';
    return 'unicode';
  };

  const refEnc = countScript(refText);
  const typedEnc = countScript(typedText);

  if (
    (refEnc === 'unicode' && typedEnc === 'ascii') ||
    (refEnc === 'ascii' && typedEnc === 'unicode')
  ) {
    return {
      detected: true,
      refEncodingGuess: refEnc,
      typedEncodingGuess: typedEnc,
      message:
        'Possible encoding mismatch detected: one text uses Unicode Devanagari characters while the other contains mostly Latin/ASCII letters (such as KrutiDev or Roman Hindi). Ensure both inputs use the same encoding.',
    };
  }

  return {
    detected: false,
    refEncodingGuess: refEnc,
    typedEncodingGuess: typedEnc,
    message: '',
  };
}

function charLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const chA = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = chA === b.charCodeAt(j - 1) ? 0 : 1;
      const del = prev[j] + 1;
      const ins = curr[j - 1] + 1;
      const sub = prev[j - 1] + cost;
      curr[j] = Math.min(del, ins, sub);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[n];
}

export function computeWordSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const dist = charLevenshtein(a, b);
  return Math.max(0, 1 - dist / maxLen);
}

/**
 * Classifies the linguistic cause of a mismatch between two Hindi words.
 */
export function classifyWrongWordSubtype(refNorm: string, typedNorm: string): ErrorSubtype {
  // 1. Check pure ZWJ/ZWNJ difference
  const stripZwj = (s: string) => s.replace(/[\u200C\u200D]/g, '');
  if (stripZwj(refNorm) === stripZwj(typedNorm)) {
    return 'ZWJ / ZWNJ';
  }

  // 2. Check pure punctuation difference
  const stripPunct = (s: string) => s.replace(PUNCTUATION_REGEX, '');
  const refNoPunct = stripPunct(refNorm);
  const typedNoPunct = stripPunct(typedNorm);
  if (refNoPunct === typedNoPunct) {
    return 'Punctuation';
  }

  // 3. Check pure case difference (Latin/English words inside Hindi text)
  if (refNoPunct.toLowerCase() === typedNoPunct.toLowerCase()) {
    return 'Case Difference';
  }

  // 4. Check pure nukta difference (including precomposed vs decomposed nukta forms)
  if (
    normalizeDevanagariCanonical(refNoPunct) ===
    normalizeDevanagariCanonical(typedNoPunct)
  ) {
    return 'Nukta';
  }
  const stripNukta = (s: string) =>
    normalizeDevanagariCanonical(s).replaceAll(NUKTA, '');
  if (stripNukta(refNoPunct) === stripNukta(typedNoPunct)) {
    return 'Nukta';
  }

  // 5. Check pure anusvara / chandrabindu / visarga difference
  const stripNasal = (s: string) =>
    s.replaceAll(ANUSVARA, '').replaceAll(CHANDRABINDU, '').replaceAll(VISARGA, '');
  if (stripNasal(refNoPunct) === stripNasal(typedNoPunct)) {
    return 'Anusvara / Chandrabindu';
  }

  // 6. Check pure halant / half-letter difference
  const stripHalant = (s: string) => s.replaceAll(HALANT, '');
  if (stripHalant(refNoPunct) === stripHalant(typedNoPunct)) {
    return 'Half-Letter / Halant';
  }

  // 7. Check pure matra / vowel sign difference (same consonant skeleton)
  const stripMatras = (s: string) =>
    s.replace(MATRAS_REGEX, '').replaceAll(ANUSVARA, '').replaceAll(CHANDRABINDU, '');
  if (stripMatras(refNoPunct) === stripMatras(typedNoPunct)) {
    return 'Matra / Vowel Sign';
  }

  return 'Spelling';
}

/**
 * Character-level diff using codepoints so combining marks (matras, nukta, halant)
 * highlight cleanly without breaking surrogate pairs.
 */
export function computeCharDiff(expected: string, typed: string): CharDiffPart[] {
  const a = Array.from(expected);
  const b = Array.from(typed);
  const m = a.length;
  const n = b.length;

  // DP LCS table
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const rawParts: CharDiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      rawParts.push({ value: a[i], status: 'equal' });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rawParts.push({ value: a[i], status: 'removed' });
      i++;
    } else {
      rawParts.push({ value: b[j], status: 'added' });
      j++;
    }
  }
  while (i < m) {
    rawParts.push({ value: a[i], status: 'removed' });
    i++;
  }
  while (j < n) {
    rawParts.push({ value: b[j], status: 'added' });
    j++;
  }

  // Merge adjacent parts with the same status
  const merged: CharDiffPart[] = [];
  for (const part of rawParts) {
    const prev = merged[merged.length - 1];
    if (prev && prev.status === part.status) {
      prev.value += part.value;
    } else {
      merged.push({ ...part });
    }
  }
  return merged;
}

export function formatCodepoints(text: string): { char: string; hex: string; label: string }[] {
  const result: { char: string; hex: string; label: string }[] = [];
  for (const ch of Array.from(text)) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    const hex = `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
    let label = ch;
    if (ch === ZWJ) label = 'ZWJ';
    else if (ch === ZWNJ) label = 'ZWNJ';
    else if (ch === '\u093C') label = 'Nukta';
    else if (ch === '\u094D') label = 'Halant';
    else if (ch === '\u0902') label = 'Anusvara';
    else if (ch === '\u0901') label = 'Chandrabindu';
    else if (ch === '\u0903') label = 'Visarga';
    else if (ch === '\u0964') label = 'Poorna Viram';
    else if (ch === '\u0965') label = 'Deergha Viram';
    result.push({ char: ch, hex, label });
  }
  return result;
}

interface RawAlignOp {
  type: 'correct' | 'wrong' | 'omitted' | 'extra';
  refIdx: number | null;
  typedIdx: number | null;
  similarity: number;
}

/**
 * Word-level Levenshtein alignment with exact prefix/suffix trimming
 * and similarity-aware substitution cost so skipped/extra words keep the rest aligned.
 */
function alignWordArrays(ref: TokenizedItem[], typed: TokenizedItem[]): RawAlignOp[] {
  const n = ref.length;
  const m = typed.length;

  // Trim exact common prefix
  let prefixLen = 0;
  while (prefixLen < n && prefixLen < m && ref[prefixLen].normalized === typed[prefixLen].normalized) {
    prefixLen++;
  }

  // Trim exact common suffix
  let suffixLen = 0;
  while (
    suffixLen < n - prefixLen &&
    suffixLen < m - prefixLen &&
    ref[n - 1 - suffixLen].normalized === typed[m - 1 - suffixLen].normalized
  ) {
    suffixLen++;
  }

  const prefixOps: RawAlignOp[] = [];
  for (let i = 0; i < prefixLen; i++) {
    prefixOps.push({ type: 'correct', refIdx: i, typedIdx: i, similarity: 1 });
  }

  const midRef = ref.slice(prefixLen, n - suffixLen);
  const midTyped = typed.slice(prefixLen, m - suffixLen);
  const rLen = midRef.length;
  const tLen = midTyped.length;

  const midOps: RawAlignOp[] = [];

  if (rLen === 0 && tLen > 0) {
    for (let j = 0; j < tLen; j++) {
      midOps.push({ type: 'extra', refIdx: null, typedIdx: prefixLen + j, similarity: 0 });
    }
  } else if (tLen === 0 && rLen > 0) {
    for (let i = 0; i < rLen; i++) {
      midOps.push({ type: 'omitted', refIdx: prefixLen + i, typedIdx: null, similarity: 0 });
    }
  } else if (rLen > 0 && tLen > 0) {
    // Use flat Float64Array / Uint8Array for fast, memory-safe DP
    const cols = tLen + 1;
    const dp = new Float64Array((rLen + 1) * cols);
    // 1 = diag (match/sub), 2 = up (omit ref), 3 = left (extra typed)
    const dir = new Uint8Array((rLen + 1) * cols);

    for (let i = 1; i <= rLen; i++) {
      dp[i * cols] = i;
      dir[i * cols] = 2;
    }
    for (let j = 1; j <= tLen; j++) {
      dp[j] = j;
      dir[j] = 3;
    }

    for (let i = 1; i <= rLen; i++) {
      const refWord = midRef[i - 1].normalized;
      const rowOffset = i * cols;
      const prevRowOffset = (i - 1) * cols;
      for (let j = 1; j <= tLen; j++) {
        const typedWord = midTyped[j - 1].normalized;
        let subCost: number;
        if (refWord === typedWord) {
          subCost = 0;
        } else {
          // Similarity-weighted substitution cost keeps similar typos paired as "wrong",
          // while allowing truly unrelated inserted/omitted words to align cleanly as extra/omitted.
          const sim = computeWordSimilarity(refWord, typedWord);
          subCost = sim >= 0.35 ? 1.0 - sim * 0.15 : 1.15;
        }

        const diagVal = dp[prevRowOffset + (j - 1)] + subCost;
        const upVal = dp[prevRowOffset + j] + 1.0;
        const leftVal = dp[rowOffset + (j - 1)] + 1.0;

        if (diagVal <= upVal && diagVal <= leftVal) {
          dp[rowOffset + j] = diagVal;
          dir[rowOffset + j] = 1;
        } else if (upVal <= leftVal) {
          dp[rowOffset + j] = upVal;
          dir[rowOffset + j] = 2;
        } else {
          dp[rowOffset + j] = leftVal;
          dir[rowOffset + j] = 3;
        }
      }
    }

    // Backtrack
    let i = rLen;
    let j = tLen;
    const reversed: RawAlignOp[] = [];
    while (i > 0 || j > 0) {
      const move = dir[i * cols + j];
      if (move === 1) {
        const rItem = midRef[i - 1];
        const tItem = midTyped[j - 1];
        const exact = rItem.normalized === tItem.normalized;
        reversed.push({
          type: exact ? 'correct' : 'wrong',
          refIdx: prefixLen + i - 1,
          typedIdx: prefixLen + j - 1,
          similarity: exact ? 1 : computeWordSimilarity(rItem.normalized, tItem.normalized),
        });
        i--;
        j--;
      } else if (move === 2) {
        reversed.push({ type: 'omitted', refIdx: prefixLen + i - 1, typedIdx: null, similarity: 0 });
        i--;
      } else {
        reversed.push({ type: 'extra', refIdx: null, typedIdx: prefixLen + j - 1, similarity: 0 });
        j--;
      }
    }
    reversed.reverse();
    midOps.push(...reversed);
  }

  const suffixOps: RawAlignOp[] = [];
  for (let s = 0; s < suffixLen; s++) {
    suffixOps.push({
      type: 'correct',
      refIdx: n - suffixLen + s,
      typedIdx: m - suffixLen + s,
      similarity: 1,
    });
  }

  return [...prefixOps, ...midOps, ...suffixOps];
}

function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

export function evaluateHindiTyping(
  refText: string,
  typedText: string,
  settings: JudgeSettings
): EvaluationResult {
  const refTokens = tokenizeHindiText(refText, settings);
  const typedTokens = tokenizeHindiText(typedText, settings);
  const encodingWarning = detectEncodingMismatch(refText, typedText);

  const ops = alignWordArrays(refTokens, typedTokens);

  let errorCounter = 0;
  let correctWords = 0;
  let wrongWords = 0;
  let omittedWords = 0;
  let extraWords = 0;
  let fullMistakes = 0;
  let halfMistakes = 0;
  let totalPenalty = 0;

  const halfSet = new Set<ErrorSubtype>(settings.halfMistakeSubtypes);

  const tokens: AlignedToken[] = ops.map((op, idx) => {
    const rTok = op.refIdx !== null ? refTokens[op.refIdx] : null;
    const tTok = op.typedIdx !== null ? typedTokens[op.typedIdx] : null;

    let subtype: ErrorSubtype = 'Exact Match';
    let weight: MistakeWeight = 'none';
    let penalty = 0;
    let errorNumber: number | null = null;
    let charDiff: CharDiffPart[] | undefined;

    if (op.type === 'correct') {
      correctWords++;
      subtype = 'Exact Match';
    } else if (op.type === 'wrong') {
      wrongWords++;
      errorCounter++;
      errorNumber = errorCounter;
      const rNorm = rTok?.normalized ?? '';
      const tNorm = tTok?.normalized ?? '';
      subtype = classifyWrongWordSubtype(rNorm, tNorm);
      charDiff = computeCharDiff(rNorm, tNorm);

      if (settings.scoringMode === 'half-full') {
        if (halfSet.has(subtype)) {
          weight = 'half';
          halfMistakes++;
          penalty = settings.halfMistakePenalty;
        } else {
          weight = 'full';
          fullMistakes++;
          penalty = settings.fullMistakePenalty;
        }
      } else {
        weight = 'full';
        fullMistakes++;
        penalty = settings.wrongPenalty;
      }
      totalPenalty += penalty;
    } else if (op.type === 'omitted') {
      omittedWords++;
      errorCounter++;
      errorNumber = errorCounter;
      subtype = 'Omitted Word';
      weight = 'full';
      fullMistakes++;
      penalty =
        settings.scoringMode === 'half-full'
          ? settings.fullMistakePenalty
          : settings.omittedPenalty;
      totalPenalty += penalty;
    } else {
      extraWords++;
      errorCounter++;
      errorNumber = errorCounter;
      subtype = 'Extra Word';
      weight = 'full';
      fullMistakes++;
      penalty =
        settings.scoringMode === 'half-full'
          ? settings.fullMistakePenalty
          : settings.extraPenalty;
      totalPenalty += penalty;
    }

    return {
      id: `tok-${idx}`,
      index: idx + 1,
      refIndex: op.refIdx !== null ? op.refIdx + 1 : null,
      typedIndex: op.typedIdx !== null ? op.typedIdx + 1 : null,
      refWord: rTok?.raw ?? '',
      typedWord: tTok?.raw ?? '',
      refNormalized: rTok?.normalized ?? '',
      typedNormalized: tTok?.normalized ?? '',
      type: op.type,
      subtype,
      weight,
      penalty: roundScore(penalty),
      similarity: roundScore(op.similarity),
      charDiff,
      errorNumber,
    };
  });

  const mistakes = tokens.filter((t) => t.type !== 'correct');
  const maxScore = Math.max(1, Number.isFinite(settings.maxScore) ? settings.maxScore : 100);
  const roundedPenalty = roundScore(totalPenalty);
  const rawScore = roundScore(maxScore - roundedPenalty);
  const finalScore = roundScore(Math.max(0, rawScore));

  const totalRefWords = refTokens.length;
  const totalTypedWords = typedTokens.length;
  const accuracyPercent =
    totalRefWords === 0 ? 0 : roundScore((correctWords / totalRefWords) * 100);
  const netAccuracyPercent =
    totalRefWords === 0
      ? 0
      : roundScore(Math.max(0, ((correctWords - extraWords) / totalRefWords) * 100));

  const summary: JudgeSummary = {
    totalRefWords,
    totalTypedWords,
    correctWords,
    wrongWords,
    omittedWords,
    extraWords,
    totalErrors: mistakes.length,
    fullMistakes,
    halfMistakes,
    totalPenalty: roundedPenalty,
    rawScore,
    finalScore,
    maxScore,
    accuracyPercent,
    netAccuracyPercent,
    refCharCount: sanitizeBaseText(refText).length,
    typedCharCount: sanitizeBaseText(typedText).length,
  };

  return {
    tokens,
    mistakes,
    summary,
    encodingWarning,
    evaluatedAt: new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
  };
}

function escapeCsvCell(value: string | number | null): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvReport(result: EvaluationResult, settings: JudgeSettings): string {
  const { summary, mistakes } = result;
  const lines: string[] = [];

  lines.push(['LipiJudge — Hindi Typing Evaluation Report'].map(escapeCsvCell).join(','));
  lines.push(['Evaluated At', result.evaluatedAt].map(escapeCsvCell).join(','));
  lines.push(['Strictness Mode', settings.strictness === 'strict' ? 'Strict' : 'Lenient'].map(escapeCsvCell).join(','));
  lines.push(['Scoring Rule', settings.scoringMode === 'half-full' ? 'Half / Full Mistake' : 'Flat Penalty'].map(escapeCsvCell).join(','));
  lines.push(['Unicode NFC Normalization', settings.unicodeNormalization ? 'Enabled' : 'Disabled'].map(escapeCsvCell).join(','));
  lines.push(['ZWJ / ZWNJ Handling', settings.zwjMode === 'preserve' ? 'Preserve' : 'Ignore'].map(escapeCsvCell).join(','));
  lines.push('');

  lines.push(['Summary Metric', 'Value'].map(escapeCsvCell).join(','));
  lines.push(['Final Score', `${summary.finalScore} / ${summary.maxScore}`].map(escapeCsvCell).join(','));
  lines.push(['Accuracy %', `${summary.accuracyPercent}%`].map(escapeCsvCell).join(','));
  lines.push(['Total Reference Words', summary.totalRefWords].map(escapeCsvCell).join(','));
  lines.push(['Total Participant Words', summary.totalTypedWords].map(escapeCsvCell).join(','));
  lines.push(['Correct Words', summary.correctWords].map(escapeCsvCell).join(','));
  lines.push(['Wrong Words', summary.wrongWords].map(escapeCsvCell).join(','));
  lines.push(['Omitted Words', summary.omittedWords].map(escapeCsvCell).join(','));
  lines.push(['Extra Words', summary.extraWords].map(escapeCsvCell).join(','));
  lines.push(['Total Deduction', `-${summary.totalPenalty}`].map(escapeCsvCell).join(','));
  lines.push('');

  lines.push(
    [
      'Error #',
      'Ref Position',
      'Typed Position',
      'Reference Word',
      'Participant Word',
      'Error Type',
      'Error Subtype',
      'Weight',
      'Penalty',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  for (const m of mistakes) {
    const typeLabel =
      m.type === 'wrong'
        ? 'Wrong / Misspelled'
        : m.type === 'omitted'
          ? 'Omitted'
          : 'Extra / Added';
    lines.push(
      [
        m.errorNumber,
        m.refIndex ?? '—',
        m.typedIndex ?? '—',
        m.refWord || '—',
        m.typedWord || '—',
        typeLabel,
        m.subtype,
        m.weight === 'half' ? 'Half (0.5)' : 'Full (1.0)',
        `-${m.penalty}`,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  // Prefix UTF-8 BOM so Microsoft Excel renders Hindi Devanagari text accurately
  return '\uFEFF' + lines.join('\r\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
