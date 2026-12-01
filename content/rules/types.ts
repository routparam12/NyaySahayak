export type Language = 'en' | 'hi';

export type Severity = 'GREEN' | 'AMBER' | 'RED';

export type DocumentTier =
  | 'SELF-SERVE'
  | 'ADVOCATE REVIEW RECOMMENDED'
  | 'ADVOCATE REQUIRED';

export interface LocalizedText {
  en: string;
  hi: string;
}

export interface LegalRule {
  id: string;
  moduleId: string;
  act: string;
  section: string;
  legacySection?: string; // e.g. IPC -> BNS mapping
  title: LocalizedText;
  summary: LocalizedText;
  fineRangeInr?: string;
  deadlineDays?: number;
  stateSpecific?: Record<string, { deadlineDays?: number; fineNote?: string; portalUrl?: string }>;
  verified: boolean;
  sourceUrl: string;
  lastChecked: string;
}

export interface QuestionOption {
  value: string;
  label: LocalizedText;
  hint?: LocalizedText;
  isRedFlag?: boolean;
}

export type AnswerValue = string | string[];
export type AnswersMap = Record<string, AnswerValue>;

export interface ShowIfCondition {
  questionId: string;
  equals?: string | string[];
  notEquals?: string;
}

export interface ModuleQuestion {
  id: string;
  text: LocalizedText;
  helpText?: LocalizedText;
  type: 'single' | 'multi' | 'text' | 'state' | 'date';
  required?: boolean;
  options?: QuestionOption[];
  placeholder?: LocalizedText;
  showIf?: ShowIfCondition[];
}

export interface SeverityCondition {
  severity: Severity;
  reason: LocalizedText;
  whenAll?: Array<{ questionId: string; equals?: string | string[]; includes?: string }>;
  whenAny?: Array<{ questionId: string; equals?: string | string[]; includes?: string }>;
}

export interface ResultGuidanceBlock {
  headline: LocalizedText;
  summary: LocalizedText;
  rights: LocalizedText[];
  doInNext30Mins: LocalizedText[];
  doNotDo: LocalizedText[];
  askInWriting: LocalizedText[];
}

export interface OfficialLink {
  label: LocalizedText;
  url: string;
  description: LocalizedText;
}

export interface DeadlineDefinition {
  id: string;
  label: LocalizedText;
  dateAnswerKey?: string; // optional answer key holding incident/challan date
  baseDays: number;
  stateOverrides?: Record<string, number>;
  verified: boolean;
  reminderText: LocalizedText;
}

export interface ModuleDocumentRef {
  templateId: string;
  name: LocalizedText;
  tier: DocumentTier;
  minSeverityAllowed?: Severity[]; // e.g. ['GREEN', 'AMBER'] - omitted from RED self-serve
  requiredFields: string[];
  stampPaperNote?: LocalizedText;
}

export interface LegalModule {
  id: string;
  title: LocalizedText;
  shortDescription: LocalizedText;
  icon: 'traffic' | 'police' | 'notice' | 'other';
  defaultSeverity: Severity;
  supportsUrgentSkip?: boolean;
  urgentSkipAnswerPreset?: AnswersMap;
  questions: ModuleQuestion[];
  severityRules: SeverityCondition[];
  resultTemplates: Record<Severity, ResultGuidanceBlock>;
  officialLinks: OfficialLink[];
  deadlines: DeadlineDefinition[];
  documents: ModuleDocumentRef[];
  papersChecklist: LocalizedText[];
  ruleIds: string[];
  reviewedBy: string;
  lastReviewedDate: string;
  version: string;
}

export interface DocumentFieldDef {
  key: string;
  label: LocalizedText;
  type: 'text' | 'textarea' | 'date';
  placeholder?: LocalizedText;
  required?: boolean;
  mapFromAnswer?: string;
  defaultValue?: string;
}

export interface DocumentTemplate {
  id: string;
  name: LocalizedText;
  tier: DocumentTier;
  whatThisDoes: LocalizedText;
  whatYouMustStillDo: LocalizedText;
  stampPaperNote?: LocalizedText;
  fields: DocumentFieldDef[];
  reviewedBy: string;
  lastReviewedDate: string;
  renderBody: (fields: Record<string, string>, lang: Language) => string[];
}

export interface ComputedDeadline {
  id: string;
  label: LocalizedText;
  dueDateIso: string;
  daysRemaining: number;
  verified: boolean;
  reminderText: LocalizedText;
}

export interface ProctorFlag {
  code: string;
  severity: 'info' | 'fix' | 'block';
  message: LocalizedText;
  ruleId?: string;
}

export interface ResultEvaluation {
  moduleId: string;
  severity: Severity;
  severityReason: LocalizedText;
  redFlagTriggered: boolean;
  guidance: ResultGuidanceBlock;
  citedRules: LegalRule[];
  officialLinks: OfficialLink[];
  deadlines: ComputedDeadline[];
  documents: ModuleDocumentRef[];
  papersChecklist: LocalizedText[];
  reviewedBy: string;
  lastReviewedDate: string;
  version: string;
}
