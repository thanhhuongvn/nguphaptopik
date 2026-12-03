import './style.css'
import diary from './assets/study-diary.png'
import { icon } from './icons.js'
import { questions, sets } from './questions.js'
import { startQuiz, submitAnswer, quizResults, grade, elapsedSeconds } from './quiz.js'
import { readStorage, saveStorage, recordAnswers } from './storage.js'

const app = document.querySelector('#app')
let language = readStorage().language === 'ko' ? 'ko' : 'vi'
const tr = (ko, vi) => language === 'ko' ? ko : vi
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const numbers = ['①', '②', '③', '④']
const pages = {
  home: ['홈', 'Trang chủ'],
  fill: ['1~2번 빈칸 채우기', 'Câu 1–2 · Điền chỗ trống'],
  similar: ['3~4번 유사 문법', 'Câu 3–4 · Ngữ pháp tương đương'],
  mock: ['실전 모의고사', 'Đề thi thử'],
  random: ['랜덤 퀴즈', 'Quiz ngẫu nhiên'],
  wrong: ['오답 노트', 'Sổ câu sai'],
  progress: ['나의 학습 현황', 'Tiến độ của tôi'],
}
const cards = [
  ['fill', 'pen', '문맥에 맞는 표현을 고르는 연습.', 'Chọn cấu trúc phù hợp với ngữ cảnh.'],
  ['similar', 'similar', '밑줄 친 표현과 의미가 비슷한 문법 연습.', 'Tìm cấu trúc gần nghĩa với phần gạch chân.'],
  ['mock', 'layers', '1~4번을 원래 순서대로 푸는 모의고사.', 'Luyện câu 1–4 theo đúng thứ tự của tài liệu.'],
  ['random', 'shuffle', '문제를 섞어 10개, 20개, 50개씩 풀어 보세요.', 'Trộn câu hỏi và luyện theo lượt 10, 20 hoặc 50 câu.'],
  ['wrong', 'note', '틀린 문제를 골라 다시 풀어 보세요.', 'Làm lại những câu đã trả lời sai.'],
  ['progress', 'chart', '세트별 진도와 모의고사 결과를 확인하세요.', 'Xem tiến độ từng bài và kết quả thi thử.'],
]
const instruction = {
  fill: ['다음 (　　)에 들어갈 가장 알맞은 것을 고르십시오.', 'Chọn phương án thích hợp nhất để điền vào chỗ trống.'],
  similar: ['다음 밑줄 친 부분과 의미가 가장 비슷한 것을 고르십시오.', 'Chọn phương án có nghĩa gần nhất với phần gạch chân.'],
}
let mode
let count = 10
let quiz
let results
let menuOpen = false
let wrongFilter = 'all'
let progressSection = 'fill'
let examSet = ''
const title = page => tr(...pages[page])
const getRoute = () => location.hash.slice(1) || 'home'
const activeSet = () => getRoute().startsWith('set/') ? sets.get(getRoute().slice(4)) : undefined
const activePage = () => activeSet()?.section ?? (Object.hasOwn(pages, getRoute()) ? getRoute() : 'home')
const heading = (text, desc = '') => `<header class="page-title"><h1 tabindex="-1">${text}</h1>${desc ? `<p>${desc}</p>` : ''}</header>`
const button = (action, text, kind = 'button', disabled = false) =>
  `<button type="button" data-action="${action}" class="${kind}" ${disabled ? 'disabled' : ''}>${text}</button>`
const option = (value, text, selected) => `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${text}</option>`
const meter = (value, total, label) => `<progress value="${value}" max="${total || 1}" aria-label="${label}"></progress>`
const percentage = (part, total) => total ? Math.round(part / total * 100) + '%' : '—'
const time = seconds => [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
const formatDate = date => new Intl.DateTimeFormat(language === 'ko' ? 'ko-KR' : 'vi-VN', {dateStyle: 'medium', timeStyle: 'short'}).format(new Date(date))
const pending = () => tr('해설 준비 중', 'Đang chuẩn bị lời giải')
const trial = () => tr('임시 정답 기준 · 테스트용', 'Đáp án tạm · chỉ dùng để luyện thử')
const excluded = () => tr('검토 필요 · 채점 제외', 'Cần rà soát · không tính điểm')
const questionCount = value => tr(`${value}문제`, `${value} câu`)
const setName = set => {
  const number = set.id.match(/^(?:fill|similar|mock)-(\d+)$/)?.[1]
  if (!number) return esc(language === 'ko' ? set.titleKo : set.titleVi)
  return set.section === 'mock' ? tr(`실전 모의고사 ${number}`, `Đề thi thử ${number}`) : `TEST ${number}`
}

function questionText(q) {
  if (q.type !== 'similar') return esc(q.question).replace(/\([ \u3000]+\)/g, match => `<span class="blank"><span>(</span>${match.slice(1, -1)}<span>)</span></span>`)
  const start = q.question.indexOf(q.underlinedText)
  const end = start + q.underlinedText.length
  return `${esc(q.question.slice(0, start))}<u>${esc(q.underlinedText)}</u>${esc(q.question.slice(end))}`
}

function home() {
  return `<section class="hero">
    <div class="hero-copy">
      <span class="hero-label">TOPIK II · ${tr('읽기 1~4번', 'Phần đọc · Câu 1–4')}</span>
      <h1 tabindex="-1">${tr('문법을 이해하고,<br><em>TOPIK에 자신감을 더하다.</em>', 'Hiểu ngữ pháp,<br><em>tự tin chinh phục TOPIK.</em>')}</h1>
      <p>${tr('TOPIK II 읽기 1~4번 문법 문제를 체계적으로 학습하고 실전 시험에 대비하세요.', 'Luyện ngữ pháp phần đọc TOPIK II từ câu 1 đến câu 4 để tự tin bước vào kỳ thi.')}</p>
      <div class="actions"><a class="button primary" href="#fill">${tr('학습 시작하기', 'Bắt đầu học')} ${icon('arrow')}</a><a class="button hero-secondary" href="#mock">${icon('layers')} ${title('mock')}</a></div>
    </div>
    <div class="hero-visual"><img class="hero-art" src="${diary}" alt="" width="1672" height="941"></div>
  </section>
  <section class="learning" aria-labelledby="learning-title">
    <div class="section-heading"><h2 id="learning-title">${tr('학습 메뉴', 'Chọn nội dung luyện tập')}</h2><p>${questionCount(questions.size)} · ${tr(`${sets.size}개 학습 세트`, `${sets.size} bài luyện`)}</p></div>
    <div class="learning-directory">
      <div class="learning-list">${cards.slice(0, 3).map(([path, symbol, ko, vi]) => `<a href="#${path}" class="learning-row">
        <span class="card-icon">${icon(symbol)}</span><span><strong>${title(path)}</strong><small>${tr(ko, vi)}</small></span>${icon('arrow')}</a>`).join('')}</div>
      <div class="learning-tools">${cards.slice(3).map(([path, symbol, ko, vi]) => `<a href="#${path}" class="learning-row">
        <span class="card-icon">${icon(symbol)}</span><span><strong>${title(path)}</strong><small>${tr(ko, vi)}</small></span>${icon('arrow')}</a>`).join('')}</div>
    </div>
  </section>`
}

function catalog(section) {
  const { progress } = readStorage()
  return `${heading(title(section), section === 'mock' ? tr('각 회차는 빈칸 2문제와 유사 문법 2문제로 구성됩니다.', 'Mỗi đề gồm 2 câu điền chỗ trống và 2 câu tìm ngữ pháp tương đương.') : tr(...instruction[section]))}
    <div class="set-list">${[...sets.values()].filter(set => set.section === section).map(set => {
      const done = set.items.filter(q => progress[q.id]?.submitted).length
      const range = `${set.items[0].sourceNumber}–${set.items.at(-1).sourceNumber}`
      return `<a class="set-card" href="#set/${esc(set.id)}"><span class="card-icon">${icon(section === 'mock' ? 'layers' : 'book')}</span><span class="set-text"><strong>${setName(set)}</strong><small>${tr(`${range}번`, `Câu ${range}`)} · ${questionCount(set.items.length)}</small></span>
        <div class="set-meter">${meter(done, set.items.length, tr('세트 학습 진행률', 'Tiến độ bài luyện'))}<small>${done} / ${set.items.length}</small></div>${icon('arrow')}</a>`
    }).join('')}</div>`
}

function setup(set) {
  mode ??= set?.section === 'mock' ? 'exam' : 'study'
  return `${set ? `<a class="text-link back-link" href="#${set.section}">${icon('back')} ${title(set.section)}</a>` : ''}
    ${heading(set ? setName(set) : title('random'), set ? questionCount(set.items.length) : tr('전체 문제에서 중복 없이 뽑아 순서를 섞습니다.', 'Lấy câu hỏi ngẫu nhiên từ toàn bộ tài liệu, mỗi câu chỉ xuất hiện một lần.'))}
    <section class="panel setup">
      <div class="form-grid">
        ${set ? '' : `<label>${tr('문제 수', 'Số câu hỏi')}<select id="quiz-count">${[10,20,50].map(n => option(n, questionCount(n), count)).join('')}</select></label>`}
        <label>${tr('풀이 모드', 'Chế độ')}<select id="quiz-mode">${option('study', tr('학습 모드', 'Chế độ học'), mode)}${option('exam', tr('실전 시험 모드', 'Chế độ thi thử'), mode)}</select></label>
      </div>
      <p class="mode-note">${mode === 'study' ? tr('답안을 제출하면 바로 정답을 확인할 수 있습니다.', 'Xem đáp án ngay sau khi nộp từng câu.') : tr('마지막 답안을 제출한 뒤 점수와 해설을 확인할 수 있습니다.', 'Xem điểm và lời giải sau khi nộp đủ câu trả lời.')}</p>
      <p class="notice">${trial()}. ${excluded()}.</p>
      <div class="setup-bottom"><span>${questionCount(set ? set.items.length : count)}</span>${button('start', tr('퀴즈 시작', 'Bắt đầu') + icon('arrow'), 'button primary')}</div>
    </section>`
}

function statusText(q) {
  if (q.answerStatus === 'needs_review') return excluded()
  if (q.answerStatus === 'provisional') return trial()
  return tr('검토 완료', 'Đã xác nhận')
}

const emphasizeKorean = value => esc(value).replace(/[가-힣ㄱ-ㅎㅏ-ㅣ]+(?:[ /·-]+[가-힣ㄱ-ㅎㅏ-ㅣ]+)*/g,
  expression => `<strong lang="ko">${expression}</strong>`)

function explanation(q) {
  const gradable = q.answerStatus !== 'needs_review'
  const structured = q.grammarPoint || q.optionExplanationsVi?.length || q.vocabularyVi?.length
  const answer = gradable ? `<strong class="right"><span aria-hidden="true">✓</span> ${numbers[q.correctOption - 1]} <span lang="ko">${esc(q.options[q.correctOption - 1])}</span></strong>` : excluded()
  const paragraph = value => value ? `<p lang="vi" class="explanation-copy">${emphasizeKorean(value)}</p>` : `<p>${pending()}</p>`
  const block = (heading, content) => `<div class="explanation-block"><h3>${heading}</h3>${content}</div>`
  const reasons = q.optionExplanationsVi ?? q.optionReasonsVi
  const options = reasons?.some(Boolean) ? `<ul class="reasons option-analysis">${q.options.map((option, i) => {
    const correct = i + 1 === q.correctOption
    const style = gradable ? (correct ? 'right' : 'incorrect') : 'neutral'
    const status = correct ? tr('정답', 'Đúng') : tr('오답', 'Sai')
    return `<li><span class="${style}">${gradable ? `<span aria-hidden="true">${correct ? '✓' : '✕'}</span> <span class="sr-only">${status}</span> ` : ''}${numbers[i]} <strong lang="ko">${esc(option)}</strong></span>
      ${reasons[i] ? `<div lang="vi">${emphasizeKorean(reasons[i])}</div>` : `<div>${pending()}</div>`}</li>`
  }).join('')}</ul>` : `<p>${pending()}</p>`
  const vocabulary = q.vocabularyVi?.length ? `<table class="vocabulary-table">
    <thead><tr><th scope="col">${tr('한국어', 'Tiếng Hàn')}</th><th scope="col">${tr('베트남어 뜻', 'Nghĩa tiếng Việt')}</th></tr></thead>
    <tbody>${q.vocabularyVi.map(({ko, vi}) => `<tr><th scope="row" lang="ko">${esc(ko)}</th><td lang="vi">${esc(vi)}</td></tr>`).join('')}</tbody>
  </table>` : `<p>${pending()}</p>`
  const related = q.relatedGrammar?.length ? `<ul>${q.relatedGrammar.map(item => `<li><strong lang="ko">${esc(item.grammar)}</strong>${item.exampleKo ? ` · <span lang="ko">${esc(item.exampleKo)}</span>` : ''}${item.exampleVi ? ` · ${esc(item.exampleVi)}` : ''}</li>`).join('')}</ul>` : ''
  return `<section class="explanation" aria-label="${tr('정답 및 해설', 'Đáp án và lời giải')}">
    <div class="explanation-status"><span>${statusText(q)}</span>${q.explanationStatus === 'draft' ? `<span>${tr('해설 초안 · 검토 전', 'Lời giải bản nháp · chưa duyệt')}</span>` : ''}</div>
    ${block(tr('정답', 'Đáp án đúng'), `<p>${answer}</p>`)}
    ${block(tr('문장 번역', 'Dịch nghĩa'), paragraph(q.translationVi))}
    ${block(tr('핵심 문법', 'Ngữ pháp trọng tâm'), q.grammarPoint ? `<p lang="vi"><strong>${esc(q.grammarPoint)}</strong></p>` : paragraph(structured ? null : q.explanationVi))}
    ${block(tr('정답 선택 이유', 'Lý do chọn đáp án đúng'), paragraph(q.correctReasonVi))}
    ${block(tr('선택지 분석', 'Phân tích từng phương án'), options)}
    ${block(tr('핵심 어휘', 'Từ vựng trọng tâm'), vocabulary)}
    ${related ? block(tr('관련 문법 및 예문', 'Ngữ pháp liên quan và ví dụ'), `<div lang="vi">${related}</div>`) : ''}
  </section>`
}

function quizView() {
  const q = quiz.items[quiz.index]
  const submitted = quiz.answers.has(q.id)
  const reveal = submitted && quiz.mode === 'study'
  const finished = quiz.answers.size === quiz.items.length
  const hasGrade = reveal && q.answerStatus !== 'needs_review'
  const progressText = tr(`제출 ${quiz.answers.size} / ${quiz.items.length}`, `Đã nộp ${quiz.answers.size} / ${quiz.items.length}`)
  return `<section class="panel quiz-panel">
    <div class="quiz-top"><div><span class="quiz-position">${tr(`문제 ${quiz.index + 1} / ${quiz.items.length}`, `Câu ${quiz.index + 1} / ${quiz.items.length}`)}</span><span class="pill">${quiz.mode === 'study' ? tr('학습 모드', 'Chế độ học') : tr('실전 시험 모드', 'Chế độ thi thử')}</span></div><span class="quiz-progress-label">${progressText} · <time id="quiz-clock" aria-label="${tr('경과 시간', 'Thời gian đã qua')}">${time(elapsedSeconds(quiz))}</time></span></div>
    ${meter(quiz.answers.size, quiz.items.length, progressText)}
    <div class="number-grid" role="group" aria-label="${tr('문제 이동', 'Chuyển câu hỏi')}">${quiz.items.map((item, i) => {
      const isAnswered = quiz.answers.has(item.id)
      const number = getRoute() === 'random' || getRoute() === 'wrong' ? i + 1 : item.sourceNumber
      return `<button type="button" data-index="${i}" class="${isAnswered ? 'answered' : ''}" aria-current="${i === quiz.index ? 'step' : 'false'}" aria-label="${tr(`문제 ${number}`, `Câu ${number}`)}${isAnswered ? tr(', 답안 제출됨', ', đã nộp') : ''}">${number}</button>`
    }).join('')}</div>
    <p class="quiz-meta">${esc(q.exam)} · ${tr(`문항 ${q.sourceNumber}번`, `Câu gốc ${q.sourceNumber}`)} · ${statusText(q)}</p>
    <h1 tabindex="-1" class="instruction" lang="ko">${instruction[q.type][0]}</h1>
    ${language === 'vi' ? `<p class="instruction-translation">${instruction[q.type][1]}</p>` : ''}
    <p class="question" lang="ko">${questionText(q)}</p>
    <fieldset class="choices"><legend class="sr-only">${tr('선택지', 'Các lựa chọn')}</legend>
      ${q.options.map((text, i) => {
        const value = i + 1
        const status = hasGrade && value === q.correctOption ? 'right' : hasGrade && quiz.answers.get(q.id) === value ? 'incorrect' : ''
        return `<label class="choice ${status}"><input type="radio" name="answer" value="${value}" ${quiz.selected.get(q.id) === value ? 'checked' : ''} ${submitted ? 'disabled' : ''}><span class="choice-number" aria-hidden="true">${numbers[i]}</span><span class="choice-text" lang="ko">${esc(text)}</span>${status ? `<strong aria-label="${status === 'right' ? tr('정답', 'Đúng') : tr('오답', 'Sai')}">${status === 'right' ? '✓' : '✕'}</strong>` : ''}</label>`
      }).join('')}
    </fieldset>
    <div class="quiz-actions">
      ${button('previous', icon('back') + tr('이전 문제', 'Câu trước'), 'button', quiz.index === 0)}
      ${finished ? button('finish', tr('결과 보기', 'Xem kết quả'), 'button primary') : submitted ? '' : button('submit', tr('답안 제출', 'Nộp đáp án'), 'button primary', !quiz.selected.has(q.id))}
      ${button('next', tr('다음 문제', 'Câu tiếp') + icon('arrow'), 'button', quiz.index === quiz.items.length - 1)}
    </div>
    ${reveal ? explanation(q) : submitted ? `<p class="mode-note">${tr('답안을 제출했습니다.', 'Đã nộp câu trả lời.')}</p>` : ''}
  </section>`
}

const score = result => `${result.correct} / ${result.total} · ${percentage(result.correct, result.total)}`
const gradeClass = outcome => outcome === null ? 'neutral' : outcome ? 'right' : 'incorrect'
const outcomeText = outcome => outcome === null ? excluded() : outcome ? tr('✓ 정답', '✓ Đúng') : tr('✕ 오답', '✕ Sai')
const stat = (label, value) => `<div class="stat"><span>${label}</span><strong>${value}</strong></div>`

function resultView() {
  const { confirmed, provisional, excluded: ungraded, wrong } = results
  return `${heading(tr('퀴즈 결과', 'Kết quả luyện tập'), tr(`풀이 시간 ${time(elapsedSeconds(quiz))}`, `Thời gian làm bài ${time(elapsedSeconds(quiz))}`))}
    <section class="panel result-summary">
      <div class="result-scores">
        ${confirmed.total ? `<div><span class="pill">${tr('검토된 정답 기준', 'Đáp án đã xác nhận')}</span><p class="score">${score(confirmed)}</p></div>` : ''}
        ${provisional.total ? `<div><span class="pill">${trial()}</span><p class="score">${score(provisional)}</p></div>` : ''}
        <p>${excluded()} · ${questionCount(ungraded)}</p>
      </div>
      <div class="actions">
        ${button('retry', tr('틀린 문제만 다시 풀기', 'Làm lại câu sai'), 'button primary', !wrong.length)}
        ${button('repeat', tr('전체 문제 다시 풀기', 'Làm lại toàn bộ'))}
        ${button('reset', tr('목록으로 돌아가기', 'Quay lại'))}
      </div>
    </section>
    <section class="stack"><h2>${tr('문제별 해설', 'Xem lại từng câu')}</h2>${quiz.items.map(q => {
      const choice = quiz.answers.get(q.id)
      const outcome = grade(q, choice)
      return `<details class="panel review"><summary><strong class="${gradeClass(outcome)}">${outcomeText(outcome)}</strong> · ${q.sourceNumber}. <span class="preserve" lang="ko">${questionText(q)}</span></summary>
        <p>${tr('내 답안', 'Câu trả lời của bạn')} · <span lang="ko">${numbers[choice - 1]} ${esc(q.options[choice - 1])}</span></p>${explanation(q)}</details>`
    }).join('')}</section>`
}

function wrongItems() {
  const { progress } = readStorage()
  return [...questions.values()].filter(q => progress[q.id]?.[q.answerStatus]?.wrong && (wrongFilter === 'all' || q.type === wrongFilter))
}

function wrongView() {
  const { progress } = readStorage()
  const items = wrongItems()
  return `${heading(title('wrong'), tr('틀린 문제를 다시 맞히면 복습 완료로 표시됩니다.', 'Trả lời đúng khi làm lại để đánh dấu đã ôn.'))}
    <div class="section-heading filters"><label>${tr('문제 유형', 'Dạng câu hỏi')} <select id="wrong-filter">${option('all', tr('모든 유형', 'Tất cả'), wrongFilter)}${option('fill', title('fill'), wrongFilter)}${option('similar', title('similar'), wrongFilter)}</select></label>
    ${button('review-all', tr('오답 다시 풀기', 'Làm lại các câu sai'), 'button primary', !items.length)}</div>
    <div class="stack">${items.length ? items.map(q => {
      const entry = progress[q.id][q.answerStatus]
      return `<details class="panel review"><summary><strong>${q.sourceNumber}.</strong> <span class="preserve" lang="ko">${questionText(q)}</span>
        <span class="review-status ${entry.reviewed ? 'right' : 'incorrect'}">${tr(`오답 ${entry.wrong}회`, `Sai ${entry.wrong} lần`)} · ${entry.reviewed ? tr('복습 완료', 'Đã ôn') : tr('복습 필요', 'Cần ôn')}</span>
        ${q.answerStatus === 'provisional' ? `<span class="pill">${trial()}</span>` : ''}</summary>
        ${explanation(q)}<div class="actions"><button type="button" class="button" data-review="${esc(q.id)}">${tr('이 문제 다시 풀기', 'Làm lại câu này')}</button></div></details>`
    }).join('') : `<div class="panel empty">${tr('저장된 오답이 없습니다.', 'Chưa có câu sai đã lưu.')}</div>`}</div>`
}

function progressView() {
  const { progress, recent, exams } = readStorage()
  const totals = { confirmed: { correct: 0, wrong: 0 }, provisional: { correct: 0, wrong: 0 } }
  let studied = 0
  for (const q of questions.values()) {
    const entry = progress[q.id]
    if (!entry?.submitted) continue
    studied++
    const section = totals[q.answerStatus]
    const graded = entry[q.answerStatus]
    if (section && graded) {
      section.correct += graded.correct
      section.wrong += graded.wrong
    }
  }
  const mockSets = [...sets.values()].filter(set => set.section === 'mock')
  const selected = mockSets.find(set => set.id === examSet) ?? mockSets[0]
  const exam = selected && exams[selected.id]
  const examRows = exam?.recent.map(record => `<li><span>${formatDate(record.date)} · ${time(record.seconds)}</span><span>${record.confirmed.total ? `${tr('검토된 정답', 'Đã xác nhận')} ${score(record.confirmed)} · ` : ''}${record.provisional.total ? `${trial()} ${score(record.provisional)} · ` : ''}${excluded()} ${record.excluded}</span></li>`).join('')
  return `${heading(title('progress'))}
    <section class="stats-grid">${stat(tr('전체 문제 수', 'Tổng số câu'), questions.size)}${stat(tr('학습한 문제 수', 'Số câu đã học'), studied)}
      ${stat(tr('정답 수', 'Lượt đúng'), totals.confirmed.correct)}${stat(tr('오답 수', 'Lượt sai'), totals.confirmed.wrong)}${stat(tr('정답률', 'Tỷ lệ đúng'), percentage(totals.confirmed.correct, totals.confirmed.correct + totals.confirmed.wrong))}</section>
    <p class="notice progress-notice">${tr('위 채점 통계는 검토된 정답 기준입니다.', 'Thống kê điểm ở trên dùng đáp án đã xác nhận.')} <strong>${trial()}</strong> · ${tr('정답', 'Đúng')} ${totals.provisional.correct} · ${tr('오답', 'Sai')} ${totals.provisional.wrong} · ${tr('정답률', 'Tỷ lệ đúng')} ${percentage(totals.provisional.correct, totals.provisional.correct + totals.provisional.wrong)}. ${excluded()}.</p>
    <div class="progress-grid"><section class="panel"><h2>${tr('학습 세트별 진행률', 'Tiến độ từng bài')}</h2>
      <label class="select-row">${tr('학습 영역', 'Mục luyện tập')} <select id="progress-section">${['fill','similar','mock'].map(section => option(section, title(section), progressSection)).join('')}</select></label>
      ${[...sets.values()].filter(set => set.section === progressSection).map(set => {
        const done = set.items.filter(q => progress[q.id]?.submitted).length
        return `<div class="level-row"><a class="text-link" href="#set/${esc(set.id)}">${setName(set)}</a><strong>${done} / ${set.items.length}</strong></div>${meter(done, set.items.length, setName(set))}`
      }).join('')}</section>
    <section class="panel"><h2>${tr('모의고사별 시험 결과', 'Kết quả từng đề thi thử')}</h2>
      <label class="select-row">${title('mock')} <select id="exam-set">${mockSets.map(set => option(set.id, setName(set), selected?.id)).join('')}</select></label>
      ${examRows ? `<p>${tr(`응시 ${exam.attempts}회 · 최근 10회까지 표시`, `${exam.attempts} lượt thi · tối đa 10 lượt gần nhất`)}</p><ul class="records">${examRows}</ul>` : `<p>${tr('완료한 시험 기록이 없습니다.', 'Chưa có lượt thi hoàn thành.')}</p>`}</section></div>
    <section class="panel"><h2>${tr('최근 학습 기록', 'Lịch sử gần đây')}</h2>${recent.length ? `<ul class="records">${recent.filter(item => questions.has(item.id)).map(item => {
      const q = questions.get(item.id)
      return `<li><span class="${gradeClass(item.correct)}">${outcomeText(item.correct)}</span>${item.status === 'provisional' ? `<span class="pill">${trial()}</span>` : ''}<a class="text-link" href="#set/${esc(q.setId)}">${setName(sets.get(q.setId))} · ${tr(`${q.sourceNumber}번`, `Câu ${q.sourceNumber}`)}</a><time datetime="${esc(item.date)}">${formatDate(item.date)}</time></li>`
    }).join('')}</ul>` : `<p>${tr('아직 학습 기록이 없습니다.', 'Chưa có lịch sử luyện tập.')}</p>`}</section>`
}

function render(focus = false) {
  const page = activePage()
  const set = activeSet()
  document.documentElement.lang = language
  let content
  if (quiz) content = results ? resultView() : quizView()
  else if (set || page === 'random') content = setup(set)
  else if (page === 'wrong') content = wrongView()
  else if (page === 'progress') content = progressView()
  else if (page === 'home') content = home()
  else content = catalog(page)
  app.innerHTML = `<header class="site-header"><div class="header-inner">
    <a class="brand" href="#home" aria-label="TOPIK Grammar Lab"><span class="brand-icon">${icon('book')}</span><span><strong>TOPIK Grammar Lab</strong><small>${tr('TOPIK 문법 연습실', 'Phòng luyện ngữ pháp TOPIK')}</small></span></a>
    <nav id="site-nav" class="${menuOpen ? 'open' : ''}" aria-label="${tr('상단 메뉴', 'Điều hướng chính')}">${Object.keys(pages).map(name => `<a href="#${name}" ${page === name ? 'aria-current="page"' : ''}>${title(name)}</a>`).join('')}</nav>
    <div class="header-tools"><label class="language">${icon('globe')}<select id="language" aria-label="${tr('언어', 'Ngôn ngữ')}"><option value="ko" lang="ko" ${language === 'ko' ? 'selected' : ''}>한국어</option><option value="vi" lang="vi" ${language === 'vi' ? 'selected' : ''}>Tiếng Việt</option></select></label>
    <button type="button" class="menu-toggle" data-action="menu" aria-controls="site-nav" aria-expanded="${menuOpen}" aria-label="${tr('상단 메뉴', 'Menu')}">${icon('menu')}</button></div>
  </div></header>
  <main class="${page === 'home' && !quiz ? 'container' : 'container interior'}">${content}</main>
  <footer class="site-footer"><div><span>${icon('book')} <strong>TOPIK Grammar Lab</strong></span><span>${tr('TOPIK II 읽기 1~4번 문법 연습', 'Luyện ngữ pháp phần đọc TOPIK II · Câu 1–4')}</span></div></footer>`
  if (focus) document.querySelector('h1')?.focus()
}

function launch(items, config) {
  if (!items.length) return
  quiz = startQuiz(items, config)
  results = null
  render(true)
}

function resetRoute() {
  quiz = null
  results = null
  mode = null
  count = 10
  menuOpen = false
  render(true)
  window.scrollTo(0, 0)
}

function move(index) {
  if (Number.isInteger(index) && index >= 0 && index < quiz.items.length) {
    quiz.index = index
    render(true)
  }
}

function saveSubmission(attempt) {
  if (!attempt) return
  if (quiz.mode === 'study') recordAnswers([attempt])
  if (quiz.mode === 'exam' && quiz.completedAt !== null) {
    const { attempts, confirmed, provisional, excluded } = quizResults(quiz)
    const exam = sets.get(quiz.setId)?.section === 'mock'
      ? { setId: quiz.setId, seconds: elapsedSeconds(quiz), confirmed, provisional, excluded }
      : null
    recordAnswers(attempts, exam)
  }
}

app.addEventListener('click', event => {
  const target = event.target
  const link = target.closest('a[href^="#"]')
  if (link?.hash === location.hash) {
    event.preventDefault()
    return resetRoute()
  }
  const control = target.closest('button')
  if (!control || control.disabled) return
  const { action, index, review } = control.dataset
  if (action === 'menu') {
    menuOpen = !menuOpen
    document.querySelector('#site-nav').classList.toggle('open', menuOpen)
    control.setAttribute('aria-expanded', menuOpen)
    return
  }
  if (action === 'reset') {
    if (activeSet()) location.hash = activeSet().section
    else resetRoute()
    return
  }
  if (action === 'start') {
    const set = activeSet()
    return set ? launch(set.items, { mode, setId: set.id }) : launch([...questions.values()], { mode, count, shuffle: true })
  }
  if (action === 'review-all') return launch(wrongItems())
  if (review && questions.has(review)) return launch([questions.get(review)])
  if (!quiz) return
  if (index !== undefined) return move(Number(index))
  if (action === 'previous') return move(quiz.index - 1)
  if (action === 'next') return move(quiz.index + 1)
  if (action === 'submit') {
    saveSubmission(submitAnswer(quiz))
    render()
    const notice = document.querySelector('.explanation, .mode-note')
    notice?.setAttribute('tabindex', '-1')
    notice?.focus()
  }
  if (action === 'finish' && quiz.completedAt !== null) {
    results = quizResults(quiz)
    render(true)
  }
  if (action === 'retry' && results) return launch(results.wrong, { mode: 'study' })
  if (action === 'repeat' && results) return launch(quiz.items, { mode: quiz.mode, setId: quiz.setId })
})

app.addEventListener('change', event => {
  const field = event.target
  if (field.name === 'answer' && quiz) {
    quiz.selected.set(quiz.items[quiz.index].id, Number(field.value))
    document.querySelector('[data-action="submit"]').disabled = false
    return
  }
  if (field.id === 'language') {
    language = field.value
    saveStorage({ ...readStorage(), language })
  } else if (field.id === 'quiz-count') count = Number(field.value)
  else if (field.id === 'quiz-mode') mode = field.value
  else if (field.id === 'wrong-filter') wrongFilter = field.value
  else if (field.id === 'progress-section') progressSection = field.value
  else if (field.id === 'exam-set') examSet = field.value
  else return
  render()
  document.getElementById(field.id)?.focus()
})

window.addEventListener('hashchange', resetRoute)
window.setInterval(() => {
  const clock = document.querySelector('#quiz-clock')
  if (clock) clock.textContent = time(elapsedSeconds(quiz))
}, 1000)
render()
