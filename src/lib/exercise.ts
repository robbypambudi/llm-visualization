/** Wrong answers allowed before the correct answer and its reasoning are shown. */
export const MAX_WRONG = 3

/**
 * Every text field below is markup for `RichText`: `$tex$`, `$$tex block$$`, `**bold**`, backtick code,
 * and a blank line between paragraphs.
 */
interface QuestionBase {
  /** Unique across all chapters. Also the storage key, so renaming it forgets the reader's progress. */
  id: string
  topic: string
  prompt: string
  /** Shown after the first wrong answer. */
  hint: string
  /** Why the correct answer is correct. Shown once the question is finished. */
  explanation: string
  sources?: { label: string; url: string }[]
}

export interface ChoiceQuestion extends QuestionBase {
  kind: 'choice'
  options: string[]
  answer: number
}

export interface MultiQuestion extends QuestionBase {
  kind: 'multi'
  /** `why` explains the verdict on that one statement. */
  options: { text: string; correct: boolean; why: string }[]
}

export interface NumericQuestion extends QuestionBase {
  kind: 'numeric'
  answer: number
  /** Accepted absolute distance from `answer`. */
  tolerance: number
  unit?: string
}

export type Question = ChoiceQuestion | MultiQuestion | NumericQuestion

/** choice → option index, multi → sorted option indices, numeric → the text as typed. */
export type Answer = number | number[] | string

export type QuestionStatus = 'open' | 'solved' | 'revealed'

/**
 * Possible readings of a typed number. Indonesian and English swap the roles of "." and ",", so "1.024" can mean
 * 1.024 or 1024. Both readings are returned rather than marking a correct answer wrong because of its notation.
 */
export function parseNumber(text: string): number[] {
  const s = text.replace(/[\s_]/g, '').replace(/[−–]/g, '-').replace(/%$/, '')
  const out: number[] = []
  if (/^[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(s)) out.push(Number(s.replace(',', '.')))
  if (/^[+-]?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) out.push(Number(s.replaceAll('.', '').replace(',', '.')))
  if (/^[+-]?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(s)) out.push(Number(s.replaceAll(',', '')))
  return out.filter(Number.isFinite)
}

export function isCorrect(q: Question, a: Answer): boolean {
  switch (q.kind) {
    case 'choice':
      return a === q.answer
    case 'multi':
      return Array.isArray(a) && q.options.every((o, i) => o.correct === a.includes(i))
    case 'numeric':
      return typeof a === 'string' && parseNumber(a).some((v) => Math.abs(v - q.answer) <= q.tolerance + 1e-9)
  }
}

/** How many statements of a multi question were judged correctly, whether ticked or left alone. */
export function countJudged(q: MultiQuestion, a: readonly number[]): number {
  return q.options.filter((o, i) => o.correct === a.includes(i)).length
}

/** Whether `a` is a complete answer. Incomplete ones must not cost the reader an attempt. */
export function isValidAnswer(q: Question, a: unknown): a is Answer {
  const isOption = (i: unknown, n: number) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < n
  switch (q.kind) {
    case 'choice':
      return isOption(a, q.options.length)
    case 'multi':
      return Array.isArray(a) && a.length > 0 && a.every((i) => isOption(i, q.options.length))
    case 'numeric':
      return typeof a === 'string' && parseNumber(a).length > 0
  }
}

const sameAnswer = (a: Answer, b: Answer) => JSON.stringify(a) === JSON.stringify(b)

export function alreadyTried(attempts: readonly Answer[], a: Answer): boolean {
  return attempts.some((t) => sameAnswer(t, a))
}

export function statusOf(q: Question, attempts: readonly Answer[]): QuestionStatus {
  if (attempts.some((a) => isCorrect(q, a))) return 'solved'
  return attempts.length >= MAX_WRONG ? 'revealed' : 'open'
}

/** Adds an answer. Finished questions, incomplete answers and repeats leave the attempts unchanged. */
export function submitAnswer(q: Question, attempts: readonly Answer[], a: Answer): readonly Answer[] {
  if (statusOf(q, attempts) !== 'open' || !isValidAnswer(q, a) || alreadyTried(attempts, a)) return attempts
  return [...attempts, a]
}

const STORAGE_KEY = 'llmviz.exercises'

function readStore(): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>
  } catch {
    /* storage unavailable or corrupt */
  }
  return {}
}

/** Saved attempts, replayed through `submitAnswer` so stale or malformed entries are dropped. */
export function readAttempts(q: Question): readonly Answer[] {
  const saved = readStore()[q.id]
  if (!Array.isArray(saved)) return []
  return saved.reduce<readonly Answer[]>((acc, a) => submitAnswer(q, acc, a as Answer), [])
}

export function writeAttempts(byId: Record<string, readonly Answer[]>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readStore(), ...byId }))
  } catch {
    /* storage unavailable */
  }
}
