import {
  isChoiceKind,
  type Question,
  type QuestionInput,
  type QuestionKind,
} from '@/entities/participation';

// 지원서 질문 편집의 값(docs/api/participation.md "지원서 질문과 답변"). 글자 수 · 개수는 서버 규칙과 같다

/** 편집 중인 질문 하나. key는 화면의 자리(받은 질문은 id, 새 질문은 만든 때 붙인 값)이고 id가 없으면 새 질문이다 */
export type QuestionDraft = {
  key: string;
  id?: string;
  kind: QuestionKind;
  title: string;
  description: string;
  required: boolean;
  options: string[];
};

export const MAX_QUESTIONS = 30;
export const MAX_OPTIONS = 20;

export const draftOf = (question: Question): QuestionDraft => ({
  key: question.id,
  id: question.id,
  kind: question.kind,
  title: question.title,
  description: question.description ?? '',
  required: question.required,
  options: question.options,
});

let next = 0;
/** 새 질문(짧은 답, 필수 아님) */
export const newDraft = (): QuestionDraft => ({
  key: `new-${(next += 1)}`,
  kind: 'SHORT_TEXT',
  title: '',
  description: '',
  required: false,
  options: [],
});

/** 종류를 바꾼다. 고르는 질문끼리는 선택지를 남기고, 고르는 질문이 되면 빈 선택지 두 칸에서 시작한다 */
export function withKind(draft: QuestionDraft, kind: QuestionKind) {
  if (!isChoiceKind(kind)) return { ...draft, kind, options: [] };
  return {
    ...draft,
    kind,
    options: isChoiceKind(draft.kind) ? draft.options : ['', ''],
  };
}

/** 보낼 질문(빈 선택지 칸은 뺀다) */
export const inputOf = (draft: QuestionDraft): QuestionInput => ({
  ...(draft.id && { id: draft.id }),
  kind: draft.kind,
  title: draft.title.trim(),
  description: draft.description.trim() || null,
  required: draft.required,
  options: isChoiceKind(draft.kind)
    ? draft.options.map((option) => option.trim()).filter(Boolean)
    : [],
});

/** 저장을 막는 까닭(시트 아래 한 줄). 없으면 undefined */
export function draftProblem(draft: QuestionDraft) {
  const { title, description, options } = inputOf(draft);
  if (!title) return '질문을 넣어 주세요';
  if (title.length > 200) return '질문은 200자까지 쓸 수 있어요';
  if ((description?.length ?? 0) > 1000)
    return '설명은 1000자까지 쓸 수 있어요';
  if (!isChoiceKind(draft.kind)) return undefined;
  if (options.length < 2) return '선택지를 두 개 이상 넣어 주세요';
  if (options.some((option) => option.length > 100))
    return '선택지는 100자까지 쓸 수 있어요';
  const lower = options.map((option) => option.toLowerCase());
  if (new Set(lower).size !== lower.length) return '같은 선택지가 있어요';
  return undefined;
}

/** 받은 질문과 내용이 같은지(잠긴 질문인지 · 바꾼 게 있는지 볼 때) */
export const sameQuestions = (a: QuestionDraft[], b: QuestionDraft[]) =>
  JSON.stringify(a.map(inputOf)) === JSON.stringify(b.map(inputOf));
