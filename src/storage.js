const key = 'topik-grammar-lab-v2'
let fallback = { language: 'vi', progress: {}, recent: [], exams: {} }

export function readStorage() {
  try {
    const stored = JSON.parse(localStorage.getItem(key))
    if (stored) fallback = stored
  } catch {
    // Keep the current session usable if storage is unavailable.
  }
  return fallback
}

export function saveStorage(state) {
  fallback = state
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    // The current tab can still use its in-memory state.
  }
}

export function recordAnswers(attempts, exam) {
  const state = readStorage()
  const date = new Date().toISOString()
  for (const attempt of attempts) {
    const entry = state.progress[attempt.id] ??= { submitted: 0 }
    entry.submitted++
    if (attempt.correct !== null) {
      const graded = entry[attempt.status] ??= { correct: 0, wrong: 0, reviewed: false }
      graded[attempt.correct ? 'correct' : 'wrong']++
      if (!attempt.correct) graded.reviewed = false
      if (attempt.correct && graded.wrong) graded.reviewed = true
    }
    state.recent.unshift({ ...attempt, date })
  }
  state.recent.length = Math.min(state.recent.length, 30)
  if (exam) {
    const entry = state.exams[exam.setId] ??= { attempts: 0, recent: [] }
    entry.attempts++
    entry.recent = [{ ...exam, date }, ...entry.recent].slice(0, 10)
  }
  saveStorage(state)
}
