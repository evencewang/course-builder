export function grade(question, reply) {
  const s = reply.trim()
  if (!s) throw new Error("Make an attempt first.")
  if (question.choices) return s === question.answer
  if (question.answer === undefined) return null
  const parts = s.replaceAll("−", "-").split("/").map(n => n.trim())
  const decimal = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i
  const value = Number(parts[0]) / Number(parts[1] ?? 1)
  if (parts.length > 2 || parts.some(n => !decimal.test(n) || !Number.isFinite(Number(n))) || !Number.isFinite(value)) {
    throw new Error("Enter a number or a fraction such as 3/4. Use a nonzero denominator.")
  }
  const rounding = Number.EPSILON * Math.max(Math.abs(value), Math.abs(question.answer)) * 4
  return Math.abs(value - question.answer) <= (question.tolerance ?? 0) + rounding
}

// A check keeps its layout on reload, including a partially completed matching task.
export function shuffledIndices(q) {
  let seed = parseInt(q.key.slice(-8), 16)
  const indices = (q.order ?? q.pairs).map((_, i) => i)
  for (let i = indices.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const j = Math.floor(seed / 2 ** 32 * (i + 1))
    const tmp = indices[i]
    indices[i] = indices[j]
    indices[j] = tmp
  }
  if (indices.every((v, i) => v === i)) indices.push(indices.shift())
  return indices
}

export function positions(q, reply) {
  const n = (q.order ?? q.pairs).length
  const parts = reply ? reply.split(",").map(s => /^-?\d+$/.test(s) ? Number(s) : NaN) : []
  const valid = parts.every(i => Number.isInteger(i) && i >= (q.pairs ? -1 : 0) && i < n)
  if (q.pairs) return valid && parts.length === n ? parts : Array(n).fill(-1)
  return valid && new Set(parts).size === parts.length ? parts : []
}

export function checkReply(q, reply) {
  if (!q.order && !q.pairs) {
    const correct = grade(q, reply)
    return { correct, cue: q.feedback?.[q.choices.indexOf(reply)] ?? q.hint }
  }
  const parts = positions(q, reply)
  if (q.order && parts.length !== q.order.length) throw new Error("Place every step before checking.")
  if (q.pairs && parts.includes(-1)) throw new Error("Choose a match for each row.")
  if (new Set(parts).size !== parts.length) throw new Error("Use each option only once.")
  const wrong = parts.findIndex((v, i) => v !== i)
  const cue = q.pairs ? `Look again at “${q.pairs[wrong]?.[0]}”.` : `Start with step ${wrong + 1}.`
  return { correct: wrong === -1, cue: wrong === -1 ? q.why : cue + " " + q.hint }
}

export function solved(page, log) {
  return page.checks.filter(q => log.answers?.[q.key]?.some(a => a.correct)).length
}

export function caseStatus(unit, log) {
  if (!unit.cases) return {}
  const [first, later] = unit.cases.map(c => log.cases?.[c.key])
  const due = first?.passedAt ? first.passedAt + 7 * 86400000 : null
  const revisited = Boolean(due && later?.submittedAt >= due && later.passedAt)
  return { first, later, due, revisited }
}

export function dueCases(course, state, now) {
  const due = []
  for (const u of course.units) {
    const { due: date, revisited } = caseStatus(u, state.logs["unit-" + u.id] ?? {})
    if (date && date <= now && !revisited) due.push({ unit:u, due:date })
  }
  return due.sort((a,b) => a.due - b.due)
}

export function submitCase(problem, attempt, now) {
  if (attempt.submittedAt) throw new Error("This attempt has already been submitted.")
  if (!attempt.reply?.trim()) throw new Error("Write down your reasoning first.")
  if (problem.target && !grade(problem, attempt.value ?? "")) attempt.correct = false
  attempt.submittedAt = now
}

export function score(unit, log) {
  const attempts = unit.questions.map(q => log.answers?.[q.key] ?? [])
  const solo = a => a?.correct === true && !a.help
  const first = attempts.filter(a => solo(a[0])).length
  const last = attempts.map(a => a.at(-1))
  const independent = last.filter(solo).length
  const marked = last.filter(a => typeof a?.correct === "boolean").length
  const total = last.length
  const required = Math.ceil(0.8 * total)
  const ready = marked === total && independent >= required
  const applied = !unit.cases || caseStatus(unit, log).first?.passedAt
  const complete = Boolean(ready && applied && log.evidence?.trim() && (!unit.project || log.project?.trim())
    && (!unit.exam || (log.submitted && log.checked)))
  return { first, independent, marked, total, required, ready, complete }
}

export function schedule(previous, recalled, now) {
  const days = [1, 3, 7, 14, 30]
  const level = recalled ? Math.min((previous?.level ?? -1) + 1, days.length - 1) : -1
  return { level, due: now + (recalled ? days[level] * 86400000 : 600000) }
}

export function reviewQueue(course, state, now) {
  const cards = []
  for (const unit of course.units) {
    const log = state.logs["unit-" + unit.id]
    if (!unit.questions.some(q => log?.answers?.[q.key]?.length)) continue
    for (const card of unit.cards) {
      const key = unit.id + "-" + card.key
      const due = state.reviews[key]?.due ?? 0
      if (due <= now) cards.push({ ...card, key, unit, due })
    }
  }
  return cards.sort((a, b) => a.due - b.due)
}

export function restore(course, raw) {
  const data = JSON.parse(raw)
  if (data?.version !== 1 || data.course !== course.id) throw new Error("Choose a backup for this course.")
  const object = v => v !== null && typeof v === "object" && !Array.isArray(v)
  function check(valid) {
    if (!valid) throw new Error("This backup is damaged or has an unexpected format.")
  }
  check(object(data.logs) && object(data.reviews))
  check(data.current === undefined || typeof data.current === "string")
  check(data.view === undefined || typeof data.view === "string")
  check(data.questionIndex === undefined || (Number.isSafeInteger(data.questionIndex) && data.questionIndex >= 0))
  for (const log of Object.values(data.logs)) {
    check(object(log) && object(log.answers) && object(log.drafts) && object(log.hints))
    check([undefined, "", "steps", "choice", "recall", "translation"].includes(log.barrier))
    for (const field of ["notes", "evidence", "project", "exam", "lessonId"]) {
      check(log[field] === undefined || typeof log[field] === "string")
    }
    for (const field of ["submitted", "checked"]) {
      check(log[field] === undefined || typeof log[field] === "boolean")
    }
    for (const history of Object.values(log.answers)) {
      check(Array.isArray(history))
      for (const a of history) {
        check(object(a) && typeof a.reply === "string" && typeof a.help === "boolean"
          && (a.correct === null || typeof a.correct === "boolean"))
      }
    }
    check(Object.values(log.drafts).every(s => typeof s === "string"))
    check(Object.values(log.hints).every(v => typeof v === "boolean"))
    if (log.cases !== undefined) {
      check(object(log.cases))
      for (const a of Object.values(log.cases)) {
        check(object(a))
        for (const field of ["reply","value","revision","followup"]) {
          check(a[field] === undefined || typeof a[field] === "string")
        }
        for (const field of ["submittedAt","passedAt"]) {
          check(a[field] === undefined || (Number.isSafeInteger(a[field]) && a[field] > 0 && a[field] < 8640000000000000))
        }
        check(a.submittedAt === undefined || a.reply?.trim())
        check(a.correct === undefined || (a.submittedAt && typeof a.correct === "boolean"))
        check(a.revealed === undefined || (a.correct === false && a.revealed === true && a.revision?.trim()))
        check(a.passedAt === undefined || (a.passedAt >= a.submittedAt && (a.correct === true || a.revealed)))
      }
    }
  }
  for (const unit of course.units ?? []) {
    const log = data.logs["unit-" + unit.id] ?? {}
    for (const page of unit.pages ?? []) {
      for (const q of page.checks) {
        for (const a of log.answers?.[q.key] ?? []) {
          check(checkReply(q, a.reply).correct === a.correct)
        }
      }
    }
    const { later, due } = caseStatus(unit, log)
    if (later?.submittedAt) check(due && later.submittedAt >= due)
    for (const c of unit.cases ?? []) {
      const a = log.cases?.[c.key]
      if (a?.submittedAt && c.target) {
        check(typeof a.value === "string" && (grade(c, a.value) || a.correct === false))
      }
    }
  }
  for (const review of Object.values(data.reviews)) {
    check(object(review) && Number.isInteger(review.level) && review.level >= -1 && review.level <= 4
      && Number.isSafeInteger(review.due) && review.due >= 0 && review.due < 8640000000000000)
  }
  return data
}
