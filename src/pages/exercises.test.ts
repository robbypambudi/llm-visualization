import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { applyBpe, type BpeMerge } from '../lib/bpe'
import type { Question } from '../lib/exercise'
import { applyRope, wavelength } from '../lib/positional'
import {
  attention,
  cosineVec,
  dotVec,
  gelu,
  layerNorm,
  matmul,
  norm2,
  randomMatrix,
  relu,
  rmsNorm,
  softmax,
  transpose,
  variance,
  type Mat,
} from '../lib/transformer'
import { CAUSAL_MASK_EXERCISES } from './causal-mask/exercises'
import { FEED_FORWARD_EXERCISES } from './feed-forward/exercises'
import { MULTI_HEAD_EXERCISES } from './multi-head/exercises'
import { POSITIONAL_ENCODING_EXERCISES } from './positional-encoding/exercises'
import { RESIDUAL_NORM_EXERCISES } from './residual-norm/exercises'
import { SELF_ATTENTION_EXERCISES } from './self-attention/exercises'
import { TOKEN_EMBEDDING_EXERCISES } from './token-embedding/exercises'
import { TOKENIZATION_EXERCISES } from './tokenization/exercises'

const ALL: Question[] = [
  ...TOKENIZATION_EXERCISES,
  ...TOKEN_EMBEDDING_EXERCISES,
  ...POSITIONAL_ENCODING_EXERCISES,
  ...SELF_ATTENTION_EXERCISES,
  ...CAUSAL_MASK_EXERCISES,
  ...MULTI_HEAD_EXERCISES,
  ...RESIDUAL_NORM_EXERCISES,
  ...FEED_FORWARD_EXERCISES,
]

function textsOf(q: Question): string[] {
  const options = q.kind === 'numeric' ? [] : q.options.flatMap((o) => (typeof o === 'string' ? [o] : [o.text, o.why]))
  return [q.prompt, q.hint, q.explanation, ...options]
}

describe('exercise content', () => {
  it('has unique ids', () => {
    expect(new Set(ALL.map((q) => q.id)).size).toBe(ALL.length)
  })

  it.each(ALL.map((q) => [q.id, q] as const))('%s is well formed', (_, q) => {
    // Three wrong tries must still leave a real choice, so the reveal is never forced by elimination.
    if (q.kind === 'choice') {
      expect(q.options.length).toBeGreaterThanOrEqual(5)
      expect(q.options[q.answer]).toBeDefined()
    }
    if (q.kind === 'multi') {
      expect(q.options.some((o) => o.correct)).toBe(true)
      expect(q.options.some((o) => !o.correct)).toBe(true)
    }
    for (const text of textsOf(q)) {
      const noTex = text.replace(/\$\$([^$]+)\$\$|\$([^$]+)\$/g, (_m, block?: string, inline?: string) => {
        katex.renderToString((block ?? inline)!, { throwOnError: true, displayMode: block !== undefined })
        return ''
      })
      expect(noTex.replace(/`[^`]+`/g, '').replace(/\*\*[^*]+\*\*/g, '')).not.toMatch(/[$`*]/)
    }
    // Block formulas only render as such when they are a paragraph of their own.
    for (const para of textsOf(q).flatMap((t) => t.split('\n\n')))
      if (para.includes('$$')) expect(para).toMatch(/^\$\$[^$]+\$\$$/)
  })
})

/* ---------- answer keys, recomputed independently ---------- */

function key(id: string): number {
  const q = ALL.find((x) => x.id === id)
  if (q?.kind !== 'numeric') throw new Error(`${id} is not numeric`)
  return q.answer
}

function option(id: string): string {
  const q = ALL.find((x) => x.id === id)
  if (q?.kind !== 'choice') throw new Error(`${id} is not a choice`)
  return q.options[q.answer]
}

function truths(id: string): boolean[] {
  const q = ALL.find((x) => x.id === id)
  if (q?.kind !== 'multi') throw new Error(`${id} is not multi`)
  return q.options.map((o) => o.correct)
}

const maxDiff = (a: Mat, b: Mat) => Math.max(...a.flatMap((row, i) => row.map((v, j) => Math.abs(v - b[i][j]))))
const same = (a: Mat, b: Mat) => maxDiff(a, b) < 1e-9
const scaleMat = (a: Mat, s: number): Mat => a.map((r) => r.map((v) => v * s))
const addRow = (a: Mat, c: number[]): Mat => a.map((r) => r.map((v, j) => v + c[j]))
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** Random orthogonal matrix by Gram–Schmidt. */
function rotation(d: number, seed: number): Mat {
  const rows: Mat = []
  for (const r of randomMatrix(d, d, seed)) {
    let v = r
    for (const u of rows) {
      const p = dotVec(v, u)
      v = v.map((x, i) => x - p * u[i])
    }
    const n = norm2(v)
    rows.push(v.map((x) => x / n))
  }
  return rows
}

function inverse(m: Mat): Mat {
  const n = m.length
  const a = m.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    ;[a[c], a[p]] = [a[p], a[c]]
    a[c] = a[c].map((v) => v / a[c][c])
    for (let r = 0; r < n; r++) if (r !== c) a[r] = a[r].map((v, j) => v - a[r][c] * a[c][j])
  }
  return a.map((r) => r.slice(n))
}

function rank(m: Mat, tol = 1e-9): number {
  const a = m.map((r) => [...r])
  let k = 0
  for (let c = 0; c < a[0].length && k < a.length; c++) {
    let p = k
    for (let r = k + 1; r < a.length; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    if (Math.abs(a[p][c]) < tol) continue
    ;[a[k], a[p]] = [a[p], a[k]]
    for (let r = k + 1; r < a.length; r++) {
      const f = a[r][c] / a[k][c]
      a[r] = a[r].map((v, j) => v - f * a[k][j])
    }
    k++
  }
  return k
}

describe('answer keys: input chapters', () => {
  it('BPE segmentation follows merge priority', () => {
    const m = (left: string, right: string): BpeMerge => ({ left, right, merged: left + right, count: 1 })
    const pieces = applyBpe('makanan', [m('a', 'n'), m('k', 'an'), m('m', 'a'), m('ma', 'k')])
    expect(option('tok-merge-order')).toBe(pieces.map((p) => `\`${p}\``).join(' '))
  })

  it('byte-level BPE properties, on the real tokenizers', async () => {
    const { encode, decode } = await import('gpt-tokenizer/encoding/r50k_base')
    const samples = ['the cat', 'halo 👩‍🚀 dunia', 'ꦲꦤꦕꦫꦏ', '  a\n\tb', 'é e\u0301']
    const letters = [...'the'].flatMap((c) => encode(c))
    expect(truths('tok-byte-invariants')).toEqual([
      samples.every((s) => encode(s).length > 0),
      encode('th').length + encode('e').length === encode('the').length,
      samples.every((s) => decode(encode(s)) === s),
      JSON.stringify(encode(decode(letters))) === JSON.stringify(letters),
      samples.every((s) => encode(s).every((id) => !decode([id]).includes('\uFFFD'))),
    ])
  })

  it('digit grouping compares conditions with equal token counts', async () => {
    const { encode, decode } = await import('gpt-tokenizer/encoding/o200k_base')
    const cut = (s: string) => encode(s).map((id) => decode([id]))
    expect(cut('1234567')).toEqual(['123', '456', '7'])
    expect(cut('1,234,567')).toEqual(['1', ',', '234', ',', '567'])
    expect(cut('123,456,7')).toEqual(['123', ',', '456', ',', '7'])
  })

  it('embedding table share', () => {
    const table = 50257 * 768
    const block = 4 * 768 ** 2 + 4 * 768 + 2 * 768 * 3072 + 3072 + 768 + 4 * 768
    const total = table + 1024 * 768 + 12 * block + 2 * 768
    expect(total).toBe(124439808)
    expect(key('emb-untied-share')).toBeCloseTo((200 * table) / (total + table), 1)
  })

  it('random cosine spread is 1/√d', () => {
    const d = 768
    const a = randomMatrix(400, d, 1)
    const b = randomMatrix(400, d, 2)
    const std = Math.sqrt(variance(a.map((v, i) => cosineVec(v, b[i]))))
    expect(std).toBeCloseTo(1 / Math.sqrt(d), 2)
    expect(key('emb-random-cosine')).toBeCloseTo(3 / Math.sqrt(d), 3)
  })

  it('rotation keeps dot products and RMSNorm but not LayerNorm', () => {
    const d = 8
    const R = rotation(d, 3)
    const E = randomMatrix(6, d, 4)
    const h = randomMatrix(2, d, 5)
    const gamma = randomMatrix(1, d, 6)[0]
    const ER = matmul(E, R)
    const hR = matmul(h, R)
    const commutes = (f: (x: number[]) => number[]) => same(hR.map(f), matmul(h.map(f), R))
    expect(truths('emb-rotation')).toEqual([
      same(E.map((a) => E.map((b) => cosineVec(a, b))), ER.map((a) => ER.map((b) => cosineVec(a, b)))),
      same(matmul(h, transpose(E)), matmul(hR, transpose(ER))),
      same(E, ER),
      commutes((x) => layerNorm(x, gamma)),
      commutes((x) => rmsNorm(x, x.map(() => 1.7))),
    ])
  })

  it('positional numbers', () => {
    expect(key('pe-wavelength')).toBeCloseTo(wavelength(128, 512), 1)
    expect(wavelength(255, 512)).toBeCloseTo(60612, -1)
    const slowest = (b: number) => b ** (-126 / 128)
    const base = key('pe-ntk-base')
    expect(slowest(10000) / slowest(base)).toBeCloseTo(4, 3)
    const r = key('pe-alibi-window')
    expect(Math.exp(-r / 256)).toBeLessThan(0.01)
    expect(Math.exp(-(r - 1) / 256)).toBeGreaterThan(0.01)
  })

  it('attention without positional encoding', () => {
    const d = 6
    const X = randomMatrix(5, d, 11)
    const perm = [2, 0, 3, 1, 4] // the last token stays last
    const W = [0, 1].map((l) => [0, 1, 2].map((k) => randomMatrix(d, d, 20 + 3 * l + k, 0.5)))
    const run = (x: Mat, layers: number, causal: boolean) => {
      let h = x
      for (const [q, k, v] of W.slice(0, layers)) {
        const { out } = attention(matmul(h, q), matmul(h, k), matmul(h, v), { causal })
        h = h.map((row, i) => row.map((a, j) => a + Math.tanh(out[i][j])))
      }
      return h
    }
    const P = (m: Mat) => perm.map((i) => m[i])
    const colMean = (m: Mat) => [transpose(m).map((c) => sum(c) / c.length)]
    expect(truths('pe-no-position')).toEqual([
      same(run(P(X), 2, false), P(run(X, 2, false))),
      same(run(P(X), 2, true), P(run(X, 2, true))),
      same([run(P(X), 1, true)[4]], [run(X, 1, true)[4]]),
      same([run(P(X), 2, true)[4]], [run(X, 2, true)[4]]),
      same(colMean(run(P(X), 2, false)), colMean(run(X, 2, false))),
    ])
  })

  it('RoPE keeps vector lengths', () => {
    const v = randomMatrix(1, 16, 9)[0]
    expect(norm2(applyRope(Float64Array.from(v), 9999, 10000, 'interleaved'))).toBeCloseTo(norm2(v), 9)
  })
})

describe('answer keys: Transformer block chapters', () => {
  it('attention scale and saturation', () => {
    const q = randomMatrix(4000, 64, 1, 2)
    const k = randomMatrix(4000, 64, 2, 2)
    const std = Math.sqrt(variance(q.map((v, i) => dotVec(v, k[i]))))
    expect(std / key('attn-scale-variance')).toBeCloseTo(1, 1)

    const slope = (p: number[]) => {
      const s = p.map(Math.log)
      const e = 1e-6
      return (softmax([s[0] + e, s[1], s[2]])[0] - softmax([s[0] - e, s[1], s[2]])[0]) / (2 * e)
    }
    expect(slope([1 / 3, 1 / 3, 1 / 3]) / slope([0.98, 0.01, 0.01])).toBeCloseTo(key('attn-softmax-saturation'), 2)
  })

  it('softmax lifts the rank of low-rank scores', () => {
    const { scores, weights } = attention(randomMatrix(6, 1, 7), randomMatrix(6, 1, 8), randomMatrix(6, 1, 9))
    expect(rank(scores)).toBe(1)
    expect(rank(weights)).toBe(6)
  })

  it('weight changes that leave attention unchanged', () => {
    const d = 5
    const [Q, K, V] = [1, 2, 3].map((s) => randomMatrix(4, d, s))
    const O = randomMatrix(d, d, 4)
    const M = randomMatrix(d, d, 5)
    const c = randomMatrix(1, d, 6)[0]
    const out = (q: Mat, k: Mat, v: Mat, o: Mat) => matmul(attention(q, k, v).out, o)
    const ref = out(Q, K, V, O)
    expect(truths('attn-gauge')).toEqual([
      same(ref, out(matmul(Q, M), matmul(K, transpose(inverse(M))), V, O)),
      same(ref, out(scaleMat(Q, 2), scaleMat(K, 2), V, O)),
      same(ref, out(Q, K, matmul(V, M), matmul(inverse(M), O))),
      same(ref, out(Q, addRow(K, c), V, O)),
      same(ref, out(addRow(Q, c), K, V, O)),
    ])
  })

  it('causal mask numbers', () => {
    const w = softmax([2, 1, 0, 0])
    expect(100 * (w[2] + w[3])).toBeCloseTo(key('mask-multiply-leak'), 1)

    // Count reachable inputs by walking the window back through the layers.
    let reach = new Set([100])
    for (let l = 0; l < 6; l++) reach = new Set([...reach].flatMap((t) => [t, t - 1, t - 2, t - 3]))
    expect(reach.size).toBe(key('mask-sliding-window'))
  })

  it('multi-head numbers', () => {
    const attn = (kv: number) => 2 * 4096 ** 2 + 2 * 4096 * kv * 128
    expect(100 * (1 - attn(8) / attn(32))).toBeCloseTo(key('mha-gqa-params'), 9)
    expect(12 * 12 * 0.05).toBeCloseTo(key('mha-multiple-testing'), 9)
  })

  it('residual numbers', () => {
    const n = 20000
    const x = randomMatrix(n, 25, 5)
    const end = x.map((r) => r[0] + sum(r.slice(1)) / Math.sqrt(24))
    expect(Math.sqrt(variance(end))).toBeCloseTo(key('res-init-scale'), 1)
    expect(Math.sqrt(2)).toBeCloseTo(key('res-init-scale'), 3)
    expect(1.05 ** 64).toBeCloseTo(key('res-gradient-growth'), 1)
    expect((1 + 0.05 / 8) ** 64).toBeCloseTo(1.49, 2)
  })

  it('normalisation invariances', () => {
    const x = randomMatrix(1, 16, 12)[0]
    const LN = (v: number[]) => layerNorm(v, undefined, undefined, 0)
    const RMS = (v: number[]) => rmsNorm(v, undefined, 0)
    const sub = (v: number[]) => v.map((a, i) => Math.tanh(a + 0.3 * v[(i + 1) % v.length]))
    expect(truths('res-norm-invariance')).toEqual([
      same([LN(x.map((v) => 3 * v + 5))], [LN(x)]),
      same([LN(x.map((v) => -v))], [LN(x)]),
      same([RMS(x.map((v) => v + 5))], [RMS(x)]),
      Math.abs(norm2(LN(x)) - 4) < 1e-9,
      same([sub(LN(x.map((v) => 2 * v)))], [sub(LN(x)).map((v) => 2 * v)]),
    ])
  })

  it('MLP properties', () => {
    const d = 3
    const X = randomMatrix(4, d, 1)
    const W1 = randomMatrix(d, 4 * d, 2)
    const W2 = randomMatrix(4 * d, d, 3)
    const b = randomMatrix(1, 4 * d, 4)[0]
    const f = (x: Mat, phi: (v: number) => number, w1 = W1, w2 = W2, bias = b) =>
      matmul(addRow(matmul(x, w1), bias).map((r) => r.map(phi)), w2)
    const zero = b.map(() => 0)
    const doubles = (phi: (v: number) => number) =>
      same(f(scaleMat(X, 2), phi, W1, W2, zero), scaleMat(f(X, phi, W1, W2, zero), 2))
    const perm = [3, 1, 0, 2]
    const first = (i: number, s: number) => (i === 0 ? s : 1)
    expect(truths('ffn-symmetries')).toEqual([
      same(f(perm.map((i) => X[i]), relu), perm.map((i) => f(X, relu)[i])),
      doubles(relu),
      doubles(gelu),
      !same(f(X, (v) => v, W1, W2, zero), matmul(X, matmul(W1, W2))),
      same(
        f(X, relu),
        f(
          X,
          relu,
          W1.map((r) => r.map((v, j) => v * first(j, 10))),
          W2.map((r, i) => r.map((v) => v / first(i, 10))),
          b.map((v, j) => v * first(j, 10)),
        ),
      ),
    ])
  })

  it('MLP numbers', () => {
    const d = 768
    const n = key('ffn-attention-crossover')
    expect(4 * d * d + 2 * n * d).toBe(2 * d * 4 * d)
    let regions = 1
    for (let j = 1; j <= 16; j++) regions += j
    expect(regions).toBe(key('ffn-linear-regions'))
  })
})
