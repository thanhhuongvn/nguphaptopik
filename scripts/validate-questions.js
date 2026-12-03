import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { registerBanks } from '../src/question-schema.js'

const read = url => JSON.parse(readFileSync(url, 'utf8'))
const original = read(new URL('../topik-grammar-140-v4.json', import.meta.url))
const official = read(new URL('../topik-grammar-official-48.json', import.meta.url))
const directory = new URL('../src/data/', import.meta.url)
const extra = readdirSync(directory, { withFileTypes: true }).filter(file => file.isFile() && file.name.endsWith('.json'))
const banks = { 'topik-grammar-140-v4.json': original, 'topik-grammar-official-48.json': official }
for (const {name} of extra) banks[name] = read(new URL(name, directory))
const { questions, sets } = registerBanks(banks)

assert.equal(original.questions.length, 140)
assert.equal(original.sets.length, 20)
const analysisCount = [...original.questions, ...official.questions].reduce((count, q) => {
  assert.equal(q.answerStatus, 'provisional', q.id)
  assert.equal(q.explanationStatus, 'draft', q.id)
  for (const field of ['translationVi', 'grammarPoint', 'correctReasonVi', 'explanationVi']) {
    assert.ok(q[field]?.trim(), `${q.id}: missing ${field}`)
  }
  assert.equal(q.correctReasonVi.match(/[①②③④]/)?.[0], '①②③④'[q.correctOption - 1], `${q.id}: reason refers to a different answer`)
  assert.equal(q.optionExplanationsVi?.length, q.options.length, q.id)
  assert.ok(q.vocabularyVi?.length, `${q.id}: missing vocabulary`)
  return count + q.optionExplanationsVi.length
}, 0)
assert.equal(analysisCount, 752)
assert.equal(official.questions.length, 48)
assert.deepEqual(official.sets.map(set => set.examNumber), [35, 36, 37, 41, 47, 52, 60, 64, 83, 91, 96, 102])
assert.equal(questions.get('F007').options[1], '많을까 봐')
assert.equal(questions.get('F007').correctOption, 3)
assert.equal(questions.get('M09-01').question, '오늘은 바람이 ( ) 춥지는 않다.')
assert.equal(questions.get('M09-01').correctOption, 4)
assert.equal(questions.get('M10-04').options[1], '실패하는 법이다')
assert.equal(questions.get('M10-04').correctOption, 2)

for (const section of ['fill', 'similar', 'mock']) {
  const isMock = section === 'mock'
  const sourceSets = original.sets.filter(set => set.section === section)
  assert.equal(sourceSets.length, isMock ? 10 : 5)
  sourceSets.forEach((set, index) => {
    const items = sets.get(set.id).items
    assert.equal(items.length, isMock ? 4 : 10)
    items.forEach((q, i) => {
      assert.equal(q.sourceNumber, isMock ? i + 1 : index * 10 + i + 1)
      if (isMock) {
        assert.equal(q.mockNumber, index + 1)
        assert.equal(q.type, i < 2 ? 'fill' : 'similar')
      }
    })
  })
}
console.log(`Validated 188 base questions in 32 sets, including 12 official sittings, with 752 option analyses; catalog total: ${questions.size} questions in ${sets.size} sets.`)
