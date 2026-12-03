export const sections = ['fill', 'similar', 'mock', 'official', 'huongiu']
const isText = value => typeof value === 'string' && Boolean(value.trim())
const validId = id => isText(id) && /^[a-z\d]+(?:[-_][a-z\d]+)*$/i.test(id) && !Object.hasOwn(Object.prototype, id) && id !== 'prototype'
const validOption = value => Number.isInteger(value) && value >= 1 && value <= 4
const optionalText = value => value == null || isText(value)

export function registerBanks(banks) {
  const questions = new Map()
  const sets = new Map()
  const examNumbers = new Set()
  const mock2027Numbers = new Set()
  for (const [file, bank] of Object.entries(banks)) {
    const check = (condition, message) => {
      if (!condition) throw new Error(`${file}: ${message}`)
    }
    check(bank?.schemaVersion === 1 && Array.isArray(bank.questions) && Array.isArray(bank.sets), 'expected schemaVersion 1 with questions and sets')
    const localQuestions = new Map()
    for (const q of bank.questions) {
      const id = q?.id
      check(validId(id) && !questions.has(id), `invalid or duplicate question ID ${id}`)
      check(isText(q.exam) && validId(q.setId) && sections.includes(q.section) && ['fill', 'similar'].includes(q.type)
        && Number.isInteger(q.sourceNumber) && q.sourceNumber > 0 && isText(q.question), `invalid required fields for ${id}`)
      check(Array.isArray(q.options) && q.options.length === 4 && q.options.every(isText)
        && new Set(q.options.map(value => value.trim().normalize())).size === 4, `expected four distinct options for ${id}`)
      check(['confirmed', 'provisional', 'needs_review'].includes(q.answerStatus)
        && (q.answerStatus === 'needs_review' ? q.correctOption === null || validOption(q.correctOption) : validOption(q.correctOption)), `invalid answer for ${id}`)
      if (q.type === 'similar') {
        check(isText(q.underlinedText) && q.question.indexOf(q.underlinedText) >= 0
          && q.question.indexOf(q.underlinedText) === q.question.lastIndexOf(q.underlinedText), `expected one exact underline match for ${id}`)
      }
      check(['translationVi', 'explanationVi', 'correctReasonVi', 'grammarPoint', 'reviewNote'].every(key => optionalText(q[key]))
        && (q.optionReasonsVi == null || Array.isArray(q.optionReasonsVi) && q.optionReasonsVi.length === 4 && q.optionReasonsVi.every(optionalText))
        && (q.explanationStatus == null || ['draft', 'confirmed'].includes(q.explanationStatus))
        && (q.optionExplanationsVi == null || Array.isArray(q.optionExplanationsVi) && q.optionExplanationsVi.length === 4 && q.optionExplanationsVi.every(isText))
        && (q.vocabularyVi == null || Array.isArray(q.vocabularyVi) && q.vocabularyVi.every(item => isText(item?.ko) && isText(item.vi)))
        && (q.relatedGrammar == null || Array.isArray(q.relatedGrammar) && q.relatedGrammar.every(item => isText(item?.grammar)
          && optionalText(item.exampleKo) && optionalText(item.exampleVi))), `invalid explanation for ${id}`)
      localQuestions.set(id, q)
      questions.set(id, q)
    }
    const assigned = new Set()
    for (const set of bank.sets) {
      const id = set?.id
      check(validId(id) && !sets.has(id), `invalid or duplicate set ID ${id}`)
      check(sections.includes(set.section) && isText(set.titleKo) && isText(set.titleVi) && Array.isArray(set.questionIds)
        && set.questionIds.length > 0, `invalid required fields for set ${id}`)
      if (set.section === 'official') {
        check(Number.isInteger(set.examNumber) && set.examNumber > 0 && !examNumbers.has(set.examNumber)
          && set.questionIds.length === 4, `invalid or duplicate TOPIK sitting for ${id}`)
        examNumbers.add(set.examNumber)
      }
      if (set.section === 'huongiu') {
        check(Number.isInteger(set.mockNumber) && set.mockNumber > 0 && !mock2027Numbers.has(set.mockNumber)
          && set.questionIds.length === 4, `invalid or duplicate 2027 mock sitting for ${id}`)
        mock2027Numbers.add(set.mockNumber)
      }
      const items = set.questionIds.map((questionId, index) => {
        const q = localQuestions.get(questionId)
        check(q && !assigned.has(questionId) && q.setId === id && q.section === set.section
          && (['mock', 'official', 'huongiu'].includes(set.section) || q.type === set.section), `invalid question assignment ${questionId} in ${id}`)
        if (set.section === 'official') {
          check(q.examNumber === set.examNumber && q.sourceNumber === index + 1
            && q.type === (index < 2 ? 'fill' : 'similar'), `invalid TOPIK sitting or question order for ${questionId}`)
        }
        if (set.section === 'huongiu') {
          check(q.mockNumber === set.mockNumber && q.sourceNumber === index + 1
            && q.type === (index < 2 ? 'fill' : 'similar'), `invalid 2027 mock sitting or question order for ${questionId}`)
        }
        assigned.add(questionId)
        return q
      })
      sets.set(id, { ...set, items })
    }
    check(assigned.size === localQuestions.size, 'some questions have no set')
  }
  return { questions, sets }
}
