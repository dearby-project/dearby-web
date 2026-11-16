import type { Moment } from '@/entities/activity';
import type { Assignment, AssignmentInput } from '@/entities/assignment';

// 과제 폼의 값(서버 assignment.md "과제"의 글자 수 · 규칙)

export type AssignmentForm = {
  title: string;
  description: string;
  howToSubmit: string;
  /** yyyy-MM-dd(비우면 바로) */
  opensDate: string;
  opensTime: string;
  dueDate: string;
  /** 비우면 그날 23:59 */
  dueTime: string;
  acceptLate: boolean;
  chapterId: string;
  trackIds: string[];
};

export const emptyForm = (chapterId = ''): AssignmentForm => ({
  title: '',
  description: '',
  howToSubmit: '',
  opensDate: '',
  opensTime: '',
  dueDate: '',
  dueTime: '',
  acceptLate: false,
  chapterId,
  trackIds: [],
});

export const formOf = (assignment: Assignment): AssignmentForm => ({
  title: assignment.title,
  description: assignment.description ?? '',
  howToSubmit: assignment.howToSubmit ?? '',
  opensDate: assignment.opensAt?.date ?? '',
  opensTime: assignment.opensAt?.time ?? '',
  dueDate: assignment.dueAt.date,
  dueTime: assignment.dueAt.time ?? '',
  acceptLate: assignment.acceptLate,
  chapterId: assignment.chapterId ?? '',
  trackIds: assignment.trackIds,
});

const moment = (date: string, time: string): Moment => ({
  date,
  time: time || null,
});

export const inputOf = (form: AssignmentForm): AssignmentInput => ({
  title: form.title.trim(),
  description: form.description.trim() || null,
  howToSubmit: form.howToSubmit.trim() || null,
  opensAt: form.opensDate ? moment(form.opensDate, form.opensTime) : null,
  dueAt: moment(form.dueDate, form.dueTime),
  acceptLate: form.acceptLate,
  chapterId: form.chapterId || null,
  trackIds: form.trackIds,
});

const key = (date: string, time: string, fill: string) =>
  `${date}T${time || fill}`;

/** 저장을 막는 까닭. 없으면 undefined */
export function formProblem(form: AssignmentForm) {
  if (!form.title.trim()) return '제목을 넣어 주세요';
  if (!form.dueDate) return '마감 날짜를 넣어 주세요';
  if (
    form.opensDate &&
    key(form.opensDate, form.opensTime, '00:00') >
      key(form.dueDate, form.dueTime, '23:59')
  )
    return '마감은 열리는 때보다 뒤여야 해요';
  return undefined;
}
