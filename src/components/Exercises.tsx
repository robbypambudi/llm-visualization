import { useId, useState } from 'react'
import {
  alreadyTried,
  countJudged,
  isValidAnswer,
  MAX_WRONG,
  readAttempts,
  statusOf,
  submitAnswer,
  writeAttempts,
  type Answer,
  type Question,
} from '../lib/exercise'
import { RichLine, RichText } from './RichText'

interface ExercisesProps {
  num: number
  questions: Question[]
}

/** The practice section at the end of a chapter. */
export function Exercises({ num, questions }: ExercisesProps) {
  const [attempts, setAttempts] = useState<Record<string, readonly Answer[]>>(() =>
    Object.fromEntries(questions.map((q) => [q.id, readAttempts(q)])),
  )
  // Remounts the cards on reset, which also clears half-filled answers.
  const [round, setRound] = useState(0)

  const update = (changed: Record<string, readonly Answer[]>) => {
    setAttempts((prev) => ({ ...prev, ...changed }))
    writeAttempts(changed)
  }

  const solved = questions.filter((q) => statusOf(q, attempts[q.id]) === 'solved').length
  const started = questions.some((q) => attempts[q.id].length > 0)

  return (
    <section className="section" id="latihan">
      <h2>
        <span className="section-num">{num}</span>Soal latihan
      </h2>
      <div className="prose">
        <p>
          Soal-soal ini sengaja sulit. Kebanyakan meniru situasi riset: membaca klaim, mencari pengganggu dalam eksperimen,
          atau menghitung sebelum percaya. Siapkan kertas. Setelah {MAX_WRONG} kali salah, jawaban yang benar dan alasannya
          akan ditampilkan.
        </p>
      </div>
      <div className="ex-progress">
        <span>
          Terjawab benar: <strong>{solved}</strong> dari {questions.length}
        </span>
        {started && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              update(Object.fromEntries(questions.map((q) => [q.id, []])))
              setRound((r) => r + 1)
            }}
          >
            ↺ Ulangi semua soal
          </button>
        )}
      </div>
      {questions.map((q, i) => (
        <QuestionCard
          key={`${q.id}-${round}`}
          q={q}
          index={i + 1}
          attempts={attempts[q.id]}
          onSubmit={(a) => update({ [q.id]: submitAnswer(q, attempts[q.id], a) })}
        />
      ))}
    </section>
  )
}

const KIND_LABEL: Record<Question['kind'], string> = {
  choice: 'pilih satu jawaban',
  multi: 'pilih semua pernyataan yang benar',
  numeric: 'hitungan',
}

const letter = (i: number) => String.fromCharCode(65 + i)

interface QuestionCardProps {
  q: Question
  index: number
  attempts: readonly Answer[]
  onSubmit: (a: Answer) => void
}

function QuestionCard({ q, index, attempts, onSubmit }: QuestionCardProps) {
  const uid = useId()
  const [draft, setDraft] = useState<Answer | null>(null)
  const status = statusOf(q, attempts)
  const done = status !== 'open'
  const last = attempts[attempts.length - 1]
  const repeated = draft !== null && alreadyTried(attempts, draft)
  const ready = draft !== null && isValidAnswer(q, draft) && !repeated

  return (
    <form
      className="card ex-card"
      aria-labelledby={`${uid}-title`}
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) onSubmit(draft)
      }}
    >
      <div className="ex-head">
        <h3 id={`${uid}-title`}>
          {index}. {q.topic}
        </h3>
        <span className="ex-kind">{KIND_LABEL[q.kind]}</span>
      </div>
      <div className="ex-prompt">
        <RichText>{q.prompt}</RichText>
      </div>

      {q.kind === 'numeric' ? (
        <label className="ex-number">
          <span>Jawaban</span>
          <input
            className="text-input"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            disabled={done}
            value={typeof draft === 'string' ? draft : done && typeof last === 'string' ? last : ''}
            onChange={(e) => setDraft(e.target.value)}
          />
          {q.unit && <span>{q.unit}</span>}
        </label>
      ) : (
        <Options q={q} uid={uid} draft={draft} attempts={attempts} done={done} onDraft={setDraft} />
      )}

      {!done && (
        <div className="ex-actions">
          <button type="submit" className="btn ex-submit" disabled={!ready}>
            Periksa jawaban
          </button>
          <span className="muted-text">
            {repeated ? 'Jawaban ini sudah dicoba. ' : ''}Sisa kesempatan: {MAX_WRONG - attempts.length}
          </span>
        </div>
      )}

      <div aria-live="polite">
        {!done && last !== undefined && (
          <div className="ex-feedback">
            <p>
              <span className="verdict-no" aria-hidden>
                ✗
              </span>
              <strong>Belum tepat.</strong>
              {q.kind === 'multi' &&
                Array.isArray(last) &&
                ` ${countJudged(q, last)} dari ${q.options.length} pernyataan sudah kamu nilai dengan benar.`}
              {q.kind === 'numeric' && ` Jawaban terakhirmu: ${String(last)}.`}
            </p>
            <p>
              <strong>Petunjuk:</strong> <RichLine>{q.hint}</RichLine>
            </p>
          </div>
        )}
        {done && (
          <div className={`ex-feedback ${status === 'solved' ? 'ex-solved' : 'ex-revealed'}`}>
            <p>
              {status === 'solved' ? (
                <>
                  <span className="verdict-yes" aria-hidden>
                    ✓
                  </span>
                  <strong>Benar{attempts.length === 1 ? ' di percobaan pertama' : ` di percobaan ke-${attempts.length}`}.</strong>
                </>
              ) : (
                <>
                  <span className="verdict-no" aria-hidden>
                    ✗
                  </span>
                  <strong>Sudah {MAX_WRONG} kali salah.</strong> Jawaban yang benar: <strong>{correctLabel(q)}</strong>.
                </>
              )}
            </p>
            <div className="row-label">Kenapa begitu</div>
            <RichText>{q.explanation}</RichText>
            {q.sources && (
              <p className="ex-sources">
                Bacaan:{' '}
                {q.sources.map((s, i) => (
                  <span key={s.url}>
                    {i > 0 && '; '}
                    <a href={s.url}>{s.label}</a>
                  </span>
                ))}
              </p>
            )}
          </div>
        )}
      </div>
    </form>
  )
}

function correctLabel(q: Question): string {
  switch (q.kind) {
    case 'choice':
      return letter(q.answer)
    case 'multi':
      return q.options.flatMap((o, i) => (o.correct ? [letter(i)] : [])).join(', ')
    case 'numeric':
      return `${q.answer}${q.unit ? ` ${q.unit}` : ''}`
  }
}

interface OptionsProps {
  q: Extract<Question, { kind: 'choice' | 'multi' }>
  uid: string
  draft: Answer | null
  attempts: readonly Answer[]
  done: boolean
  onDraft: (a: Answer) => void
}

function Options({ q, uid, draft, attempts, done, onDraft }: OptionsProps) {
  const last = attempts[attempts.length - 1]
  const shown = draft ?? (done ? last : null)
  const picked = Array.isArray(shown) ? shown : typeof shown === 'number' ? [shown] : []

  return (
    <fieldset className="ex-options">
      <legend className="sr-only">{KIND_LABEL[q.kind]}</legend>
      {q.options.map((o, i) => {
        const text = typeof o === 'string' ? o : o.text
        const correct = typeof o === 'string' ? q.kind === 'choice' && q.answer === i : o.correct
        const triedWrong = q.kind === 'choice' && !correct && attempts.includes(i)
        const mark = done && correct ? 'yes' : triedWrong || (done && q.kind === 'multi' && picked.includes(i)) ? 'no' : null
        return (
          <label key={i} className={`ex-option${mark ? ` ex-option-${mark}` : ''}`}>
            <input
              type={q.kind === 'choice' ? 'radio' : 'checkbox'}
              name={`${uid}-option`}
              checked={picked.includes(i)}
              disabled={done || triedWrong}
              onChange={() => {
                if (q.kind === 'choice') onDraft(i)
                else onDraft(picked.includes(i) ? picked.filter((k) => k !== i) : [...picked, i].sort((a, b) => a - b))
              }}
            />
            <span className="ex-letter">{letter(i)}</span>
            <span>
              <RichLine>{text}</RichLine>
              {done && typeof o !== 'string' && (
                <span className="ex-why">
                  <strong>{o.correct ? 'Benar.' : 'Salah.'}</strong> <RichLine>{o.why}</RichLine>
                </span>
              )}
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}
