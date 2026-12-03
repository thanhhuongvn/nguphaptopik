export function startQuiz(pool, { count = pool.length, shuffle = false, mode = 'study', setId = null } = {}) {
  const items = [...pool]
  if (shuffle) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[items[i], items[j]] = [items[j], items[i]]
    }
  }
  return { items: items.slice(0, count), mode, setId, index: 0, selected: new Map(), answers: new Map(), startedAt: Date.now(), completedAt: null }
}

export function grade(question, choice) {
  if (question.answerStatus === 'needs_review') return null
  return choice === question.correctOption
}

export function submitAnswer(quiz) {
  const question = quiz.items[quiz.index]
  const choice = quiz.selected.get(question.id)
  if (!Number.isInteger(choice) || choice < 1 || choice > 4 || quiz.answers.has(question.id)) return null
  quiz.answers.set(question.id, choice)
  if (quiz.answers.size === quiz.items.length) quiz.completedAt = Date.now()
  return { id: question.id, status: question.answerStatus, correct: grade(question, choice) }
}

export function elapsedSeconds(quiz) {
  return Math.max(0, Math.floor(((quiz.completedAt ?? Date.now()) - quiz.startedAt) / 1000))
}

export function quizResults(quiz) {
  const attempts = quiz.items.filter(q => quiz.answers.has(q.id)).map(q => ({
    id: q.id, status: q.answerStatus, correct: grade(q, quiz.answers.get(q.id)),
  }))
  const confirmed = attempts.filter(a => a.status === 'confirmed')
  const provisional = attempts.filter(a => a.status === 'provisional')
  return {
    attempts,
    confirmed: { correct: confirmed.filter(a => a.correct).length, total: confirmed.length },
    provisional: { correct: provisional.filter(a => a.correct).length, total: provisional.length },
    excluded: attempts.filter(a => a.correct === null).length,
    wrong: quiz.items.filter(q => quiz.answers.has(q.id) && grade(q, quiz.answers.get(q.id)) === false),
  }
}
