import type {
  Answer,
  AnswerInput,
  Question,
  QuestionKind,
} from '../model/types';

// 지원서 질문과 답의 순수 함수(docs/api/participation.md "지원서 질문과 답변"). 글자 수 · 형식은 서버 규칙과 같다

/** 종류 이름. 디자인 시스템 FormQuestionRow의 종류 글(FORM_KIND_LABEL)과 같은 말이다 */
export const KIND_NAMES: Record<QuestionKind, string> = {
  SHORT_TEXT: '짧은 답',
  LONG_TEXT: '긴 답',
  SINGLE_CHOICE: '하나 고르기',
  MULTIPLE_CHOICE: '여러 개 고르기',
  LINK: '링크',
};

export const isChoiceKind = (kind: QuestionKind) =>
  kind === 'SINGLE_CHOICE' || kind === 'MULTIPLE_CHOICE';

/** 답 칸의 값: 글 질문은 글, 하나 고르기는 고른 것(없으면 null), 여러 개 고르기는 고른 것들 */
export type AnswerValue = string | string[] | null;

/** 처음 여는 답 칸. 낸 답이 있으면(다시 신청 · 답 고치기) 그것에서 시작한다 */
export function emptyAnswer(question: Question, saved?: Answer): AnswerValue {
  switch (question.kind) {
    case 'MULTIPLE_CHOICE':
      return saved?.choices ?? [];
    case 'SINGLE_CHOICE':
      return saved?.choices[0] ?? null;
    default:
      return saved?.text ?? '';
  }
}

const isEmpty = (value: AnswerValue) =>
  value === null ||
  (typeof value === 'string' ? value.trim() === '' : value.length === 0);

const isHttps = (text: string) => {
  try {
    return new URL(text.trim()).protocol === 'https:';
  } catch {
    return false;
  }
};

/** 답 칸의 문제(칸 옆에 보일 한 줄). 없으면 undefined */
export function answerProblem(question: Question, value: AnswerValue) {
  if (isEmpty(value)) return question.required ? '꼭 답해 주세요' : undefined;
  if (typeof value !== 'string' || isChoiceKind(question.kind))
    return undefined;
  const text = value.trim();
  switch (question.kind) {
    case 'LINK':
      if (!isHttps(text)) return 'https로 시작하는 주소를 넣어 주세요';
      return text.length > 500 ? '500자까지 쓸 수 있어요' : undefined;
    case 'LONG_TEXT':
      return text.length > 5000 ? '5000자까지 쓸 수 있어요' : undefined;
    default:
      return text.length > 200 ? '200자까지 쓸 수 있어요' : undefined;
  }
}

/** 보낼 답(answers). 비운 칸은 싣지 않는다(서버도 답하지 않은 것으로 본다) */
export function answersBody(
  questions: Question[],
  values: Record<string, AnswerValue>,
): AnswerInput[] {
  return questions.flatMap((question): AnswerInput[] => {
    const value = values[question.id] ?? null;
    if (isEmpty(value) || value === null) return [];
    return typeof value === 'string'
      ? [
          isChoiceKind(question.kind)
            ? { questionId: question.id, choices: [value] }
            : { questionId: question.id, text: value.trim() },
        ]
      : [{ questionId: question.id, choices: value }];
  });
}

/** 낸 답의 글: 글 질문은 그 글, 고르는 질문은 고른 것을 쉼표로 */
export const answerText = (answer: Answer) =>
  answer.text ?? answer.choices.join(', ');

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/** 서버 오류 문장 끝의 질문 id(ANSWER_REQUIRED · QUESTIONS_LOCKED · answers.{id}). 없으면 undefined */
export const questionIdOf = (detail: string | undefined) =>
  detail?.match(UUID)?.[0];
