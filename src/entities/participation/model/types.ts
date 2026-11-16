import type { ActivitySummary, Moment, Place } from '@/entities/activity';

// 서버 내 활동(docs/api/participation.md "내 활동"). 화면이 쓰는 칸만 적는다

/** 앱 참여 신청의 승인 상태. 없으면(null) 본인 기록이다 */
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type MyActivity = {
  activityId: string;
  saveType: 'APPLIED' | 'BOOKMARKED' | 'CALENDAR';
  status:
    'PARTICIPATING' | 'WAITING' | 'SELECTING' | 'BOOKMARKED' | 'ENDED' | null;
  approvalStatus: ApprovalStatus | null;
  /** 지나지 않은 가장 이른 일정(끝났거나 없으면 null) */
  next: {
    type:
      | 'RECRUITMENT_START'
      | 'RECRUITMENT_END'
      | 'SCHEDULE'
      | 'PERIOD_START'
      | 'PERIOD_END';
    scheduleId: string | null;
    at: Moment;
  } | null;
  /** 고른 구분으로 해석한 값. 행에는 장소와 일정 제목만 쓴다 */
  resolved: {
    place: Place | null;
    schedules: { id: string; title: string }[];
  };
  activity: ActivitySummary;
};

/** 신청자(GET /v1/activities/{id}/participants의 항목). 기본 프로필만 오고, 프로필이 없으면 셋이 null이다 */
export type Participant = {
  userId: string;
  handle: string | null;
  name: string | null;
  imageUrl: string | null;
  approvalStatus: ApprovalStatus;
  appliedAt: string;
  decidedAt: string | null;
};

/** 지원서 질문 종류(docs/api/participation.md "지원서 질문과 답변") */
export type QuestionKind =
  'SHORT_TEXT' | 'LONG_TEXT' | 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'LINK';

/** 지원서 질문 하나. 고르는 질문만 선택지(2~20개)가 있다 */
export type Question = {
  id: string;
  kind: QuestionKind;
  title: string;
  description: string | null;
  required: boolean;
  options: string[];
};

/** 활동의 지원서(GET · PUT /v1/activities/{id}/questions). 신청이 하나라도 있으면 locked */
export type QuestionSet = { questions: Question[]; locked: boolean };

/** 질문 바꾸기 본문의 질문 하나. id가 없으면 새 질문이다 */
export type QuestionInput = Omit<Question, 'id'> & { id?: string };

/** 신청할 때 보내는 답 하나: 글 질문은 text, 고르는 질문은 choices */
export type AnswerInput =
  | { questionId: string; text: string }
  | { questionId: string; choices: string[] };

/** 낸 답 하나(질문 순서). title · kind는 그 질문의 지금 값이다 */
export type Answer = {
  questionId: string;
  kind: QuestionKind;
  title: string;
  text: string | null;
  choices: string[];
};

/** 내 신청과 답(GET /v1/my-applications/{activityId}) */
export type MyApplication = {
  activityId: string;
  approvalStatus: ApprovalStatus;
  appliedAt: string;
  decidedAt: string | null;
  trackIds: string[];
  answers: Answer[];
};

/** 신청자 한 사람과 답(GET /v1/activities/{id}/participants/{userId}) */
export type ParticipantDetail = Participant & {
  trackIds: string[];
  answers: Answer[];
};
