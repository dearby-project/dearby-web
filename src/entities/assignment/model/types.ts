import type { Moment, MomentRange } from '@/entities/activity';

// 챕터와 과제(dearby-server docs/api/assignment.md, V62)

export type Chapter = {
  id: string;
  name: string;
  scheduleIds: string[];
  /** 응답만: 그 챕터의 과제(마감 순) */
  assignmentIds: string[];
  /** 응답만: 속한 일정과 과제 가운데 가장 이른 것 ~ 가장 늦은 것 */
  period: MomentRange;
};

export type ChapterInput = { id?: string; name: string; scheduleIds: string[] };

/** 참가자에게 보이는 상태: 아직 안 냄 · 냈어요 · 늦게 냈어요 · 내지 않았어요(마감이 지났고 안 냄) */
export type SubmissionStatus =
  'NOT_SUBMITTED' | 'SUBMITTED' | 'LATE' | 'MISSED';

export type Submission = {
  links: string[];
  memo: string | null;
  submittedAt: string;
  late: boolean;
};

export type Assignment = {
  id: string;
  activityId: string;
  chapterId: string | null;
  title: string;
  description: string | null;
  howToSubmit: string | null;
  opensAt: Moment | null;
  dueAt: Moment;
  acceptLate: boolean;
  trackIds: string[];
  /** 참가자로 본 목록 · 제출 응답에만 */
  status: SubmissionStatus | null;
  submission: Submission | null;
  /** 호스트로 본 목록에만: 대상 수 · 마감 전에 낸 수 · 늦게 낸 수 */
  counts: { targets: number; submitted: number; late: number } | null;
};

export type AssignmentInput = {
  chapterId: string | null;
  title: string;
  description: string | null;
  howToSubmit: string | null;
  opensAt: Moment | null;
  dueAt: Moment;
  acceptLate: boolean;
  trackIds: string[];
};

/** 과제 목록(GET …/assignments): 호스트면 모든 과제와 counts, 확정된 참가자면 내가 대상인 과제와 내 상태 */
export type AssignmentList = { host: boolean; items: Assignment[] };

export type SubmissionRow = {
  userId: string;
  handle: string | null;
  name: string | null;
  imageUrl: string | null;
  trackIds: string[];
  status: SubmissionStatus;
  submission: Submission | null;
};

export type SubmissionList = {
  assignmentId: string;
  totalCount: number;
  items: SubmissionRow[];
};
