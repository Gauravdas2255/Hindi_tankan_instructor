export type StrictnessMode = 'strict' | 'lenient';

export type ScoringMode = 'flat' | 'half-full';

export type ZwjMode = 'preserve' | 'ignore';

export type ErrorType = 'correct' | 'wrong' | 'omitted' | 'extra';

export type ErrorSubtype =
  | 'Exact Match'
  | 'Punctuation'
  | 'Nukta'
  | 'Anusvara / Chandrabindu'
  | 'Matra / Vowel Sign'
  | 'Half-Letter / Halant'
  | 'ZWJ / ZWNJ'
  | 'Case Difference'
  | 'Spelling'
  | 'Omitted Word'
  | 'Extra Word';

export type MistakeWeight = 'none' | 'half' | 'full';

export interface JudgeSettings {
  strictness: StrictnessMode;
  scoringMode: ScoringMode;
  maxScore: number;
  unicodeNormalization: boolean;
  zwjMode: ZwjMode;
  ignoreCaseLatin: boolean;
  // Flat penalty per error type
  wrongPenalty: number;
  omittedPenalty: number;
  extraPenalty: number;
  // Half / Full mistake weighting rule
  fullMistakePenalty: number;
  halfMistakePenalty: number;
  halfMistakeSubtypes: ErrorSubtype[];
}

export interface CharDiffPart {
  value: string;
  status: 'equal' | 'removed' | 'added';
}

export interface AlignedToken {
  id: string;
  index: number;
  refIndex: number | null; // 1-based position in reference text
  typedIndex: number | null; // 1-based position in participant text
  refWord: string; // original display token
  typedWord: string; // original display token
  refNormalized: string;
  typedNormalized: string;
  type: ErrorType;
  subtype: ErrorSubtype;
  weight: MistakeWeight;
  penalty: number;
  similarity: number; // 0..1
  charDiff?: CharDiffPart[];
  errorNumber: number | null; // 1-based sequential error number for mistakes only
}

export interface JudgeSummary {
  totalRefWords: number;
  totalTypedWords: number;
  correctWords: number;
  wrongWords: number;
  omittedWords: number;
  extraWords: number;
  totalErrors: number;
  fullMistakes: number;
  halfMistakes: number;
  totalPenalty: number;
  rawScore: number;
  finalScore: number;
  maxScore: number;
  accuracyPercent: number;
  netAccuracyPercent: number;
  refCharCount: number;
  typedCharCount: number;
}

export interface EncodingWarning {
  detected: boolean;
  message: string;
  refEncodingGuess: 'unicode' | 'ascii' | 'empty';
  typedEncodingGuess: 'unicode' | 'ascii' | 'empty';
}

export interface EvaluationResult {
  tokens: AlignedToken[];
  mistakes: AlignedToken[];
  summary: JudgeSummary;
  encodingWarning: EncodingWarning;
  evaluatedAt: string;
}

export interface SamplePassage {
  id: string;
  title: string;
  description: string;
  reference: string;
  participant: string;
  recommendedStrictness: StrictnessMode;
}
