import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  countJudged,
  isCorrect,
  isValidAnswer,
  MAX_WRONG,
  parseNumber,
  readAttempts,
  statusOf,
  submitAnswer,
  writeAttempts,
  type Answer,
  type ChoiceQuestion,
  type MultiQuestion,
  type NumericQuestion,
} from './exercise'

const base = { topic: 't', prompt: 'p', hint: 'h', explanation: 'e' }
const choice: ChoiceQuestion = { ...base, id: 'c', kind: 'choice', options: ['a', 'b', 'c', 'd', 'e'], answer: 2 }
const multi: MultiQuestion = {
  ...base,
  id: 'm',
  kind: 'multi',
  options: [true, false, true].map((correct, i) => ({ text: String(i), correct, why: 'w' })),
}
const numeric: NumericQuestion = { ...base, id: 'n', kind: 'numeric', answer: 1179, tolerance: 2 }

describe('parseNumber', () => {
  it.each([
    ['0.108', [0.108]],
    ['0,108', [0.108]],
    [' 37,5 % ', [37.5]],
    ['−2.5', [-2.5]],
    ['1.179', [1.179, 1179]],
    ['1,179', [1.179, 1179]],
    ['1.234,5', [1234.5]],
    ['1,234.5', [1234.5]],
    ['', []],
    ['abc', []],
    ['1.2.3', []],
  ])('%s', (text, expected) => {
    expect(parseNumber(text)).toEqual(expected)
  })
})

describe('grading', () => {
  it('grades each kind', () => {
    expect(isCorrect(choice, 2)).toBe(true)
    expect(isCorrect(choice, 1)).toBe(false)
    expect(isCorrect(multi, [0, 2])).toBe(true)
    expect(isCorrect(multi, [0])).toBe(false)
    expect(isCorrect(multi, [0, 1, 2])).toBe(false)
    expect(isCorrect(numeric, '1.179')).toBe(true)
    expect(isCorrect(numeric, '1181')).toBe(true)
    expect(isCorrect(numeric, '1182')).toBe(false)
  })

  it('counts correctly judged statements, ticked or not', () => {
    expect(countJudged(multi, [0])).toBe(2)
    expect(countJudged(multi, [1])).toBe(0)
  })

  it('rejects incomplete answers', () => {
    expect(isValidAnswer(multi, [])).toBe(false)
    expect(isValidAnswer(numeric, 'banyak')).toBe(false)
    expect(isValidAnswer(choice, 5)).toBe(false)
  })
})

describe('attempts', () => {
  const run = (answers: Answer[]) => answers.reduce<readonly Answer[]>((acc, a) => submitAnswer(choice, acc, a), [])

  it('reveals the answer after exactly three wrong ones', () => {
    expect(MAX_WRONG).toBe(3)
    expect(statusOf(choice, run([0, 1]))).toBe('open')
    expect(statusOf(choice, run([0, 1, 3]))).toBe('revealed')
  })

  it('accepts a correct third attempt', () => {
    expect(statusOf(choice, run([0, 1, 2]))).toBe('solved')
  })

  it('ignores repeats and anything after the end', () => {
    expect(run([0, 0, 0])).toEqual([0])
    expect(run([0, 1, 3, 2])).toEqual([0, 1, 3])
    expect(run([2, 0])).toEqual([2])
  })
})

describe('storage', () => {
  let data: Record<string, string>
  beforeEach(() => {
    data = {}
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data[k] ?? null,
      setItem: (k: string, v: string) => void (data[k] = v),
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('round-trips and keeps other questions', () => {
    writeAttempts({ c: [0, 1] })
    writeAttempts({ m: [[0, 2]] })
    expect(readAttempts(choice)).toEqual([0, 1])
    expect(readAttempts(multi)).toEqual([[0, 2]])
  })

  it('drops malformed data', () => {
    data['llmviz.exercises'] = '{"c":[99,"x",null,1],"m":"no"}'
    expect(readAttempts(choice)).toEqual([1])
    expect(readAttempts(multi)).toEqual([])
    data['llmviz.exercises'] = 'not json'
    expect(readAttempts(choice)).toEqual([])
  })
})
