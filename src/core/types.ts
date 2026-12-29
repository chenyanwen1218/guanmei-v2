export type Element = '木' | '火' | '土' | '金' | '水'
export type TrigramId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
export type Line = 0 | 1
export type CastMethod = 'time' | 'numbers' | 'characters' | 'random'

export interface Trigram {
  id: TrigramId
  name: string
  nature: string
  element: Element
  lines: [Line, Line, Line]
  theme: string
  imagery: string[]
}

export interface HexagramText {
  number: number
  name: string
  fullName: string
  binary: string
  upperTrigram: string
  lowerTrigram: string
  upperNature: string
  lowerNature: string
  judgment: string
  lines: { label: string; text: string }[]
  yong?: { label: string; text: string }
}

export interface Hexagram {
  key: string
  number: number
  name: string
  fullName: string
  symbol: string
  lines: [Line, Line, Line, Line, Line, Line]
  upper: Trigram
  lower: Trigram
  text: HexagramText
}

export interface CalendarContext {
  inputAt: string
  solarDate: string
  lunarDate: string
  ganZhiDay: string
  yearBranch: string
  monthBranch: string
  hourBranch: string
  yearNumber: number
  monthNumber: number
  dayNumber: number
  hourNumber: number
  dayBoundary: 'zi-change' | 'natural-day'
}

export interface CalculationStep {
  label: string
  formula: string
  result: string
  note: string
}

export interface CastCalculation {
  upperNumber: number
  lowerNumber: number
  movingNumber: number
  upperRemainder: number
  lowerRemainder: number
  movingRemainder: number
  steps: CalculationStep[]
}

export type RelationKind = '比和' | '用生体' | '体生用' | '用克体' | '体克用'

export interface ElementRelation {
  kind: RelationKind
  label: string
  summary: string
  favorable: boolean | null
}

export interface CastInput {
  method: CastMethod
  question: string
  at: string
  numbers?: [number, number]
  characters?: string
  seed?: number
  dayBoundary?: 'zi-change' | 'natural-day'
}

export interface Cast {
  id: string
  createdAt: string
  question: string
  input: CastInput
  calendar?: CalendarContext
  calculation: CastCalculation
  original: Hexagram
  nuclear: Hexagram
  changed: Hexagram
  movingLine: number
  bodySide: 'upper' | 'lower'
  useSide: 'upper' | 'lower'
  body: Trigram
  use: Trigram
  relation: ElementRelation
  monthElement: Element
  seasonalState: '旺' | '相' | '休' | '囚' | '死'
}

export type Intent =
  | 'sleep'
  | 'wake'
  | 'academic'
  | 'health'
  | 'work'
  | 'relationship'
  | 'choice'
  | 'time'
  | 'outcome'
  | 'general'

export type TargetTime = 'today' | 'tomorrow' | 'dayAfter' | 'week' | 'future' | 'none'

export interface SafetyAssessment {
  level: 'none' | 'caution' | 'health' | 'urgent' | 'crisis'
  title: string
  message: string
  resources: string[]
}

export interface QuestionContext {
  intent: Intent
  intentLabel: string
  topic: string
  subject: 'self' | 'other' | 'unknown'
  target: TargetTime
  targetLabel: string
  action: string
  keywords: string[]
  academicStage?: string
  safety: SafetyAssessment
}

export type Verdict = 'favorable' | 'mixed' | 'cautious' | 'uncertain' | 'paused'

export interface EvidenceItem {
  label: string
  text: string
  source: 'classical' | 'convention' | 'modern'
}

export interface Interpretation {
  verdict: Verdict
  verdictLabel: string
  headline: string
  directAnswer: string
  tendency: string
  situation: string
  development: string
  action: string[]
  caution: string
  evidence: EvidenceItem[]
  questionContext: QuestionContext
  followUps: string[]
  boundary: string
}

export interface FollowUp {
  id: string
  question: string
  answer: string
  createdAt: string
}

export interface ReadingRecord {
  id: string
  version: 2
  createdAt: string
  cast: Cast
  interpretation: Interpretation
  note: string
  bookmarked: boolean
  followUps: FollowUp[]
}

export interface InterpretationOptions {
  academicStage?: string
}
