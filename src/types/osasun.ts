export type UILang = 'eu' | 'es';
export type ClueLang = 'eu' | 'es' | 'bilingual';
export type DifficultyLevel = 'oinarrizkoa' | 'ertaina' | 'aurreratua';
export type PageFormat = 'A4' | 'A5';
export type ColorMode = 'bw' | 'editorial';

export type EditorialState =
  | 'approved'
  | 'reviewed'
  | 'pending'
  | 'draft'
  | 'blocked';

export type ReviewState = 'approved' | 'suggested' | 'rejected';

export interface OsasunEntry {
  code: string;
  lemma_eu: string;
  meaning_es: string;
  definition_eu: string;
  clinical_context?: string;
  entry_type: 'term' | 'phrase' | 'verb' | 'collocation' | string;
  category_general: string;
  area?: string;
  editorial_state: EditorialState | string;
  editorial_notes?: string;
  status: 'published' | 'draft' | 'archived' | string;
  source_ref?: string;
  source_url?: string;
  source_locus?: string;
  audit_status?: string;
  need_independent_review?: boolean;
  metadata?: Record<string, unknown>;
  isDemo?: boolean;
}

export interface OsasunSense {
  id: string;
  entry_code: string;
  sense_number: number;
  definition_eu: string;
  meaning_es: string;
  domain?: string;
  status?: string;
  context_eu?: string;
  argument_frame?: string;
  validation?: Record<string, unknown>;
}

export interface OsasunItem {
  id: string;
  entry_code: string;
  item_type: 'collocation' | 'example' | 'contrast' | 'matching' | 'dialogue' | 'exercise' | string;
  text_eu: string;
  text_es: string;
  verb_eu?: string;
  complement_eu?: string;
  complement_es?: string;
  related_entry_code?: string;
  validation_state: 'approved' | 'reviewed' | 'pending' | 'rejected' | string;
  clinical_context?: string;
  notes?: string;
  definition_eu?: string;
  meaning_es?: string;
  sense_code?: string;
  status?: string;
  payload?: Record<string, unknown>;
  validation?: Record<string, unknown>;
}

export interface OsasunSpecialty {
  code: string;
  name_eu: string;
  name_es: string;
  parent_code?: string | null;
  active?: boolean;
}

export interface OsasunEntrySpecialty {
  entry_code: string;
  specialty_code: string;
  review_state: ReviewState | string;
}

export interface OsasunSource {
  code: string;
  status?: string;
  title: string;
  organization?: string;
  year?: number;
  url?: string;
}

export interface OsasunEvidence {
  id: string;
  status?: string;
  entry_code: string;
  source_code: string;
  excerpt?: string;
  target_type?: string;
  target_code?: string;
  source_locus?: string;
  source_url?: string;
}

export interface SpecialtyGroup {
  id: string;
  label_eu: string;
  label_es: string;
  description_eu: string;
  description_es: string;
  roots: string[];
}

export interface DailyWordleRecord {
  play_date: string; entry_code: string; word_eu: string; definition_eu: string; meaning_es: string; status: 'published';
}
export interface KontsultaTurn {
  id: string; role: 'professional' | 'patient' | 'family' | 'other'; speaker_eu: string; speaker_es: string; text_eu: string; text_es: string;
}
export interface KontsultaTask {
  id: string; target_turn_id: string; prompt_eu: string; prompt_es: string; options: {id:string;text_eu:string}[];
  correct_option_id: string; explanation_eu: string; explanation_es: string;
}
export interface KontsultaScenario {
  code: string; specialty_code: string; source_code: string; source_item_code?:string; source_title: string; source_locus: string; source_url: string;
  origin: 'literal'|'adapted'|'original_from_source'; title_eu:string; title_es:string; context_eu:string; context_es:string;
  objective_eu:string; objective_es:string; level:string; turns:KontsultaTurn[]; tasks:KontsultaTask[];
  entry_codes:string[]; status:'published'; reuse_checked:true; reviewed_at:string;
}

export interface CorpusSnapshot {
  sourceMode: 'demo' | 'oposik';
  sourceLabel: string;
  loadedAt: string;
  entries: OsasunEntry[];
  senses: OsasunSense[];
  items: OsasunItem[];
  specialties: OsasunSpecialty[];
  assignments: OsasunEntrySpecialty[];
  sources: OsasunSource[];
  evidence: OsasunEvidence[];
  loadWarnings?: string[];
  dailyWordle?: DailyWordleRecord | null;
  consultations?: KontsultaScenario[];
}

export type GameType =
  | 'hitz_korapiloak'
  | 'gurutzegrama'
  | 'hitz_multzoak'
  | 'hexahitz'
  | 'osasunmetro'
  | 'hitzkodea'
  | 'hitzsudokua'
  | 'hitzeraikuntza'
  | 'aditz_zirkuitua'
  | 'hitzizarrak'
  | 'hitzlabirintoa'
  | 'osasun_roskoa'
  | 'osasun_espedientea'
  | 'hitz_ezkutua'
  | 'hitz_loturak'
  | 'kontsulta';

export interface GameConfig {
  gameType: GameType;
  seed: string;
  title: string;
  selectedGroupIds: string[];
  selectedSpecialtyCodes: string[];
  wordCount: number;
  difficulty: DifficultyLevel;
  includePhrases: boolean;
  clueLang: ClueLang;
  excludedCodes: string[];
  includedCodes: string[];
  restrictToIncludedCodes?: boolean;
  includeDrafts?: boolean;
  allowProvisionalSpecialties?: boolean;
}

export interface SourceTermRef {
  code: string;
  lemma_eu: string;
  meaning_es: string;
  editorial_state: string;
  source: string;
  provisional?: boolean;
  item_ids?: string[];
  editorial_notes?: string;
}

/** Optional for saved games created before definitions and translations were separated. */
export interface StructuredClueFields {
  definition_eu?: string;
  translation_es?: string;
}

export interface ClueItem extends StructuredClueFields {
  id: string;
  label: string;
  clue: string;
  answer: string;
  original: string;
  explanation: string;
  sourceCode: string;
  source: string;
  meta?: Record<string, string | number | boolean>;
}

// Specific board payloads for each of the 12 games
export interface CrosswordEntry extends StructuredClueFields {
  id: string;
  word: string;
  original: string;
  clue: string;
  explanation: string;
  source: string;
  editorial_state: string;
  category_general: string;
  r: number;
  c: number;
  dir: 'H' | 'V';
  number: number;
}

export interface CrosswordBoard {
  kind: 'gurutzegrama';
  clueLang?: ClueLang;
  grid_rows: number;
  grid_cols: number;
  entries: CrosswordEntry[];
}

export interface ConnectionsGroup {
  id: string;
  specialtyCode: string;
  title_eu: string;
  title_es: string;
  difficultyTier: 1 | 2 | 3 | 4;
  patternMark: 'I' | 'II' | 'III' | 'IV';
  terms: {
    code: string;
    lemma_eu: string;
    meaning_es: string;
    definition_eu: string;
  }[];
}

export interface ConnectionsBoard {
  kind: 'hitz_multzoak';
  groups: ConnectionsGroup[];
  tiles: {
    id: string;
    code: string;
    label: string;
    meaning_es: string;
    groupId: string;
  }[];
}

export interface HexahitzCell extends StructuredClueFields {
  index: number;
  code: string;
  answer: string;
  original: string;
  clue: string;
  relation_eu: string;
  relation_es: string;
  meaning_es: string;
  source: string;
}

export interface HexahitzBoard {
  kind: 'hexahitz';
  centerLabel_eu: string;
  centerLabel_es: string;
  centerCode: string;
  petals: HexahitzCell[];
}

export interface MetroStation extends StructuredClueFields {
  id: string;
  code: string;
  lemma_eu: string;
  meaning_es: string;
  clue: string;
  isBlank: boolean;
  isInterchange: boolean;
  justification?: string;
  lineIds: string[];
  x: number;
  y: number;
}

export interface MetroLine {
  id: string;
  code: string;
  name_eu: string;
  name_es: string;
  strokeStyle: 'solid' | 'dashed' | 'dotted';
  markerShape: 'circle' | 'square' | 'diamond';
  stationIds: string[];
}

export interface OsasunmetroBoard {
  kind: 'osasunmetro';
  lines: MetroLine[];
  stations: MetroStation[];
}

export interface SecretCodeRow extends StructuredClueFields {
  index: number;
  code: string;
  word: string;
  original: string;
  clue: string;
  extractIndex: number; // 0-based letter index to extract
  extractedLetter: string;
  meaning_es: string;
  source: string;
}

export interface HitzkodeaBoard {
  kind: 'hitzkodea';
  targetWord: string;
  targetOriginal: string;
  targetCode: string;
  targetDefinition: string;
  targetMeaningEs: string;
  rows: SecretCodeRow[];
}

export interface SudokuConcept {
  symbol: number; // 1..4
  code: string;
  lemma_eu: string;
  meaning_es: string;
  shortLabel_eu: string;
  shortLabel_es: string;
}

export interface SudokuCell {
  r: number;
  c: number;
  solutionSymbol: number;
  given: boolean;
  displayLang: 'eu' | 'es';
}

export interface HitzsudokuaBoard {
  kind: 'hitzsudokua';
  size: 4;
  concepts: SudokuConcept[];
  cells: SudokuCell[];
  uniqueSolutionVerified: boolean;
}

export interface ExpressionItem extends StructuredClueFields {
  id: string;
  code: string;
  original: string;
  meaning_es: string;
  clue: string;
  fragments: string[];
  separator: ' ' | '-';
  source: string;
}

export interface HitzeraikuntzaBoard {
  kind: 'hitzeraikuntza';
  expressions: ExpressionItem[];
  pool: { id: string; text: string; expressionId: string; position: number }[];
}

export interface VerbCircuitPair {
  id: string;
  itemId: string;
  entryCode: string;
  verb_eu: string;
  complement_eu: string;
  complement_es: string;
  full_eu: string;
  full_es: string;
  example_eu: string;
  example_es: string;
  acceptedVerbs: string[];
}

export interface AditzZirkuituaBoard {
  kind: 'aditz_zirkuitua';
  verbs: string[];
  pairs: VerbCircuitPair[];
}

export interface ConstellationNode {
  id: string;
  code: string;
  label: string;
  meaning_es: string;
  x: number; // 0..100 normalized
  y: number; // 0..100 normalized
  clusterId: string;
}

export interface ConstellationEdge {
  id: string;
  fromId: string;
  toId: string;
  justification_eu: string;
  justification_es: string;
  relationType: 'specialty' | 'collocation' | 'contrast';
}

export interface HitzizarrakBoard {
  kind: 'hitzizarrak';
  nodes: ConstellationNode[];
  edges: ConstellationEdge[];
  clusters: { id: string; title_eu: string; title_es: string }[];
}

export interface MazeCell {
  r: number;
  c: number;
  code: string;
  lemma_eu: string;
  meaning_es: string;
  matchesRule: boolean;
  isStart: boolean;
  isGoal: boolean;
  inSolutionPath: boolean;
}

export interface HitzlabirintoaBoard {
  kind: 'hitzlabirintoa';
  rows: number;
  cols: number;
  rule_eu: string;
  rule_es: string;
  targetSpecialtyCode: string;
  cells: MazeCell[];
  solutionPath: { r: number; c: number }[];
  uniqueShortestPath: boolean;
}

export interface RoscoSlot extends StructuredClueFields {
  letter: string;
  rule: 'starts' | 'contains';
  code: string;
  answer: string;
  original: string;
  clue: string;
  meaning_es: string;
  source: string;
}

export interface OsasunRoskoaBoard {
  kind: 'osasun_roskoa';
  slots: RoscoSlot[];
}

export interface DossierTask {
  id: string;
  taskType: 'fill_blank' | 'fix_translation' | 'restore_expression';
  prompt_eu: string;
  prompt_es: string;
  contextExcerpt_eu: string;
  contextExcerpt_es: string;
  answer: string;
  acceptableAnswers: string[];
  explanation_eu: string;
  explanation_es: string;
  sourceCode: string;
  itemId?: string;
}

export interface OsasunEspedienteaBoard {
  kind: 'osasun_espedientea';
  dossierCode: string;
  setting_eu: string;
  setting_es: string;
  disclaimer_eu: string;
  disclaimer_es: string;
  tasks: DossierTask[];
}

export interface HitzEzkutuaBoard {
  kind: 'hitz_ezkutua'; word: string; length: number; attempts: 6; clue: ClueItem; playDate: string;
  /** Exact published Basque lemmas of the board's length, from the student dictionary. */
  allowedGuesses: string[];
}
export interface HitzLoturakBoard {
  kind: 'hitz_loturak'; startClue: string;
  tiles: { id: string; term: string; nextClue: string; sourceCode: string }[];
  solutionOrder: string[];
}
export interface KontsultaBoard {
  kind: 'kontsulta';
  cards: { id:string; scenarioCode:string; entryCodes?:string[]; specialtyCode:string; title_eu:string; title_es:string; context_eu:string; context_es:string; level:string; objective_eu:string; objective_es:string; turns:KontsultaTurn[]; target_speaker_eu:string; target_speaker_es:string; prompt_eu:string; prompt_es:string; message_es:string; answer_es?:string; answer:string; options:string[]; explanation_eu:string; explanation_es:string; sourceCode:string; sourceUrl:string; source:string; origin:KontsultaScenario['origin'] }[];
}

export interface KorapiloBoard {
  kind: 'hitz_korapiloak';
  rows: number;
  cols: number;
  cells: { id: string; r: number; c: number; letter: string }[];
  slots: { id: string; cells: string[]; word: string; sourceCode?: string; supportClue?: string }[];
  regions: { id: string; cells: string[]; letters: string }[];
  givens: Record<string, string>;
  lexicon: string[];
  uniqueSolutionVerified: boolean;
  fallback: string;
}

export type GameBoard =
  | KorapiloBoard
  | CrosswordBoard
  | ConnectionsBoard
  | HexahitzBoard
  | OsasunmetroBoard
  | HitzkodeaBoard
  | HitzsudokuaBoard
  | HitzeraikuntzaBoard
  | AditzZirkuituaBoard
  | HitzizarrakBoard
  | HitzlabirintoaBoard
  | OsasunRoskoaBoard
  | OsasunEspedienteaBoard
  | HitzEzkutuaBoard
  | HitzLoturakBoard
  | KontsultaBoard;

export interface GameInstance {
  id: string;
  gameType: GameType;
  seed: string;
  engineVersion: string;
  title: string;
  subtitle?: string;
  instructions_eu: string;
  instructions_es: string;
  specialties: string[];
  studyScopeLabels?: { eu: string[]; es: string[] };
  difficulty: DifficultyLevel;
  clueLang: ClueLang;
  sourceMode: 'demo' | 'oposik';
  sourceTerms: SourceTermRef[];
  clues: ClueItem[];
  board: GameBoard;
  solutions: Record<string, string>;
  explanations: { code: string; term: string; text: string; source: string }[];
  editorialState: EditorialState;
  editorialNotes: string;
  createdAt: string;
  updatedAt: string;
  configSnapshot: GameConfig;
}

export interface ValidationReport {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface GradeResult {
  total: number;
  correct: number;
  scorePct: number;
  itemResults: Record<string, 'correct' | 'wrong' | 'empty'>;
}

export interface PrintSettings {
  collectionName: string;
  format: PageFormat;
  colorMode: ColorMode;
  showProvenance: boolean;
  showDifficulty: boolean;
  showSpecialty: boolean;
  showWritingGuides: boolean;
  fontScale: 'standard' | 'large';
  issuePrefix: string;
}

/** Frozen visual magazine content. Images are resolved only against the bundled allowlist. */
export interface VisualMagazineTerm { id:string; code:string; eu:string; es:string; sha:string; }
export interface VisualMagazinePage {
  id:string; version:1; kind:'sheet'|'crossword'; terms:VisualMagazineTerm[];
  grid?:{rows:number;cols:number;placements:{id:string;row:number;col:number;dir:'H'|'V';number:number}[]};
}

export interface MagazineIssue {
  id: string;
  title: string;
  issueNumber: string;
  theme: string;
  subtitle: string;
  specialties: string[];
  difficulty: DifficultyLevel | 'mixta';
  format: PageFormat;
  colorMode: ColorMode;
  includeAnswerKey: boolean;
  allowPedagogicalRepetition: boolean;
  gameIds: string[];
  visualPages?: VisualMagazinePage[];
  editorialState: EditorialState;
  createdAt: string;
  updatedAt: string;
}

export interface OposikConnectionConfig {
  url: string;
  publishableKey: string;
}

export type AppSection =
  | 'kontsulta'
  | 'word' | 'soup' | 'rebus' | 'signs' | 'league'
  | 'home'
  | 'daily'
  | 'catalog'
  | 'progress'
  | 'generator'
  | 'play'
  | 'magazine'
  | 'library'
  | 'vocabulary'
  | 'dictionary'
  | 'visual'
  | 'review'
  | 'print';
