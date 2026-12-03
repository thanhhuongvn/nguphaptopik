# TOPIK Grammar Lab – TOPIK 문법 연습실

베트남인 한국어 학습자를 위한 TOPIK II 읽기 1~4번 문법 연습실입니다. 기본 화면 언어는 베트남어입니다. 한국어로 전환해도 문제와 선택지는 원문을 그대로 표시합니다.

## 실행과 빌드

```sh
npm ci
npm run dev
npm run validate:data
npm run build
npm run preview
```

Vite 빌드 전에 문제 데이터를 검사합니다. Netlify 빌드 명령은 `npm run build`, 게시 폴더는 `dist`입니다. 페이지 주소의 해시로 이동하므로 서버 라우팅 설정이 필요하지 않습니다.

## 문제 출처와 채점

루트의 `topik-grammar-140-v4.json`을 그대로 읽습니다. 원본은 빈칸 5세트 50문제, 유사 문법 5세트 50문제, 모의고사 10세트 40문제로 구성됩니다. 루트의 `topik-grammar-official-48.json`은 별도의 TOPIK II 읽기 기출 12회, 48문제를 추가합니다. 두 파일의 기본 카탈로그는 188문항·32세트입니다. `src/data/topik-grammar-huongiu-120-v2.json`은 2027 실전 모의고사 30회, 120문항을 추가합니다. 전체 문항과 세트 수는 등록 데이터에서 집계합니다. 모의고사와 기출문제는 `questionIds`와 선택지 배열의 순서를 유지합니다. 기출 48문항의 정답도 공식 정답표 대조 전 상태인 `provisional`이며 해설은 `draft`로 표시합니다.

- `provisional` 문항은 임시 정답을 표시하고 연습용 점수·정답률에만 반영합니다. 임시 정답 기준 오답 기록에도 같은 표시가 붙습니다.
- 후속 자료에서 `needs_review`로 설정한 문항은 답안 제출과 진도 기록을 지원합니다. 자동 채점, 정답률, 오답 기록에서는 제외합니다. `proposedAnswer`는 채점에 사용하지 않습니다.
- v4의 번역과 구조화된 해설에는 검토 전 상태인 `draft`를 표시합니다.
- 추후 검토가 완료된 문항에는 검증한 `correctOption`과 `confirmed` 상태를 지정합니다. 예전의 임시 점수가 검토 완료 점수로 이동하지 않습니다.
- 제공 자료의 안내에 따라 문항과 정답은 교사 검토 후 공개합니다.

학습 모드에서는 문제별 제출 즉시, 실전 시험 모드에서는 모든 문항 제출 후 점수와 해설을 확인할 수 있습니다. 같은 브라우저에 진행률, 오답 횟수와 복습 상태, 최근 30건의 답안 기록, 모의고사 회차별 최근 10건의 시험 결과 및 언어 설정을 저장합니다. 모의고사 결과에는 전체 세트를 실전 모드로 완료한 기록을 저장합니다. 기출문제와 2027 실전 모의고사는 학습 모드와 실전 모드에서 모두 회차를 완료하면 회차별 결과를 저장합니다. 기출문제와 2027 실전 모의고사의 배점은 문항당 2점이며 검토가 필요한 문항은 채점 가능 점수에서 제외합니다. 랜덤 퀴즈는 전체 카탈로그 또는 선택한 학습 영역에서 중복 없이 뽑습니다.

## 새로운 학습 세트 등록

아래 구조를 따르는 UTF-8 JSON 파일 하나를 `src/data/`의 최상위에 추가하면 자동으로 읽습니다. 필요하면 파일 하나에 여러 세트를 담을 수 있습니다. 수준별·유형별 퀴즈 기능을 다시 구현할 필요가 없습니다.

```text
{
  "schemaVersion": 1,
  "sets": [
    { "id", "section", "titleKo", "titleVi", "questionIds" }
  ],
  "questions": [
    { "id", "exam", "section", "type", "setId", "sourceNumber",
      "question", "underlinedText", "options", "correctOption", "answerStatus" }
  ]
}
```

| 항목 | 작성 방법 |
| --- | --- |
| 세트 `id`, 문제 `id` | 각 종류 안에서 모든 파일에 걸쳐 고유한 문자열입니다. 같은 문항과 세트는 기존 ID를 유지합니다. |
| `section` | 세트와 문항의 학습 영역. `fill`, `similar`, `mock`, `official`, `huongiu` 중 하나입니다. |
| `titleKo`, `titleVi` | 세트의 한국어와 베트남어 이름입니다. |
| `questionIds`, `setId` | `questionIds`는 같은 파일의 문제 ID 문자열 배열입니다. 배열 순서가 출제 순서이며 각 문제의 `setId`는 소속 세트 ID와 일치해야 합니다. |
| `exam`, `type` | 시험 이름 (예를 들어 `TOPIK II`)과 유형 (`fill` 또는 `similar`)입니다. |
| `sourceNumber`, `mockNumber` | 원본 문항 번호를 양의 정수로 입력합니다. 모의고사 회차는 `mockNumber`에 별도로 기록할 수 있습니다. |
| `question`, `underlinedText` | 원문을 그대로 입력합니다. 대화의 줄바꿈은 JSON에서 `\n`으로 기록합니다. 유사 문법은 원문에 정확히 한 번 나오는 밑줄 표현을 별도 입력합니다. |
| `options` | ①, ②, ③, ④ 순서로 한국어 선택지 문자열 네 개를 담습니다. |
| `correctOption`, `answerStatus` | 정답 번호는 숫자 1~4입니다. 상태는 `confirmed`, `provisional`, `needs_review` 중 하나입니다. 채점을 보류한 문제에는 `null`을 넣을 수 있습니다. |

새 기출 회차를 등록할 때 세트와 문항에 `section: "official"`과 같은 양의 정수 `examNumber`를 입력합니다. 한 회차의 `questionIds`는 1~4번 순으로 넣고, 1·2번의 `type`은 `fill`, 3·4번은 `similar`로 지정합니다. 회차, 세트 ID, 문항 ID는 등록 파일 전체에서 중복될 수 없습니다. 예를 들어 후속 자료는 `src/data/official-103.json`에 넣습니다. 독립 JSON 파일 안에 세트와 소속 문항을 함께 넣으면 기존 기출 목록과 퀴즈 엔진에서 자동으로 사용합니다.

2027 실전 모의고사는 세트와 문항에 `section: "huongiu"`와 같은 양의 정수 `mockNumber`를 사용합니다. 회차 번호는 이 학습 영역 내에서 고유해야 합니다. 출제 순서와 유형은 기출 회차와 동일합니다. 화면의 회차명은 `mockNumber`와 선택한 언어에서 생성합니다.

### 해설 및 번역 추가

문제 객체에 아래 선택 필드를 추가합니다. 필드를 생략하거나 값이 `null`이면 화면에서 빠진 번역과 핵심 해설에 준비 중 안내를 표시합니다.

| 필드 | 형식 |
| --- | --- |
| `translationVi` | 문항 원문의 베트남어 번역 문자열 |
| `explanationVi` | 구조화된 해설이 없을 때 표시할 베트남어 해설 문자열 |
| `grammarPoint` | 핵심 문법과 쓰임을 담은 문자열 |
| `optionExplanationsVi` | 선택지 순서대로 베트남어 분석 문자열 네 개를 담은 배열 |
| `vocabularyVi` | 핵심 어휘 표에 사용할 `ko`와 `vi` 문자열 객체 배열 |
| `explanationStatus` | 해설 초안은 `draft`, 검토 완료는 `confirmed` |
| `correctReasonVi` | 정답 선택 이유의 베트남어 설명 문자열 |
| `optionReasonsVi` | 선택지 순서대로 이유 문자열 네 개를 담은 배열. 비어 있는 개별 항목에는 `null` 사용 가능 |
| `reviewNote` | 해설에서 참고 사항으로 표시할 문자열. 채점에는 `answerStatus`와 `correctOption`을 사용합니다. |
| `relatedGrammar` | 문법과 예문 객체 배열. 각 항목의 `grammar`는 필수이며 `exampleKo`, `exampleVi`는 선택 |

### Excel과 CSV로 준비하기

1. Excel에 `sets`, `questions` 시트를 만들고 각각 한 행에 세트 또는 문항을 입력합니다. 사용 중인 ID가 Excel에서 숫자로 변환되지 않도록 ID 셀은 텍스트 형식으로 저장합니다.
2. 세트 시트에는 `id, section, titleKo, titleVi`를 두고 문항 시트에는 위 문항 필드와 함께 출제 순서 열, 선택지 열 `option1`~`option4`를 둡니다. 번호가 반복되는 여러 모의고사는 세트 ID로 구분합니다.
3. 두 시트를 각각 CSV UTF-8로 내보냅니다. 표를 JSON으로 변환할 때 CSV 파서로 쉼표와 대화 줄바꿈을 보존하고, 세트별 출제 순서로 정렬해 `questionIds`를 만듭니다. 네 선택지 열은 순서대로 `options` 배열에 넣습니다. `sourceNumber`, `mockNumber`, `correctOption`은 숫자로, 비어 있는 선택 항목은 `null`로 변환합니다.
4. 최종 JSON을 `src/data/`에 저장하고 `npm run validate:data`를 실행합니다. 원문과 선택지, 정답 및 밑줄 표시를 확인한 뒤 `npm run build`를 실행합니다. 앱이 직접 불러오는 파일은 JSON입니다.

문항과 세트 구조 및 검증은 `src/question-schema.js`, 퀴즈 진행과 채점은 `src/quiz.js`, 기록 저장은 `src/storage.js`에서 관리합니다.
