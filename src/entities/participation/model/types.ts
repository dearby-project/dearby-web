import type {
  ActivitySummary,
  Moment,
  OccurrenceChange,
  Place,
  ScheduleRepeat,
} from '@/entities/activity';
import type { ProgramKind } from '@/entities/program';

// 서버 내 활동(docs/api/participation.md "내 활동"). 화면이 쓰는 칸만 적는다

/** 앱 참여 신청의 승인 상태. 없으면(null) 본인 기록이다 */
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type MyActivity = {
  activityId: string;
  saveType: 'APPLIED' | 'BOOKMARKED' | 'CALENDAR_ONLY';
  /** 고른 구분 항목(묶음 순서) */
  trackIds?: string[];
  status:
    | 'PARTICIPATING'
    | 'WAITING'
    | 'SELECTING'
    /** 호스트가 연 활동에 "참여했어요"로 낸 참여 확인 요청이 대기 중(서버 2026-11-18). 선발 중이 아니고 선발 단계에 서지 않는다 */
    | 'AWAITING_CONFIRMATION'
    | 'BOOKMARKED'
    | 'ENDED'
    | null;
  approvalStatus: ApprovalStatus | null;
  /** 팀으로 지원한 신청이면 그 팀(서버 #275). 개인 신청 · 옛 서버는 null · 없음 */
  teamId?: string | null;
  /** 끝난 까닭: 탈락(FAILED) · 기간이 끝남(PERIOD_OVER). 끝나지 않았으면 null */
  endReason?: 'FAILED' | 'PERIOD_OVER' | null;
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
  /** 지금 선발 단계의 일정 id(선발 중일 때, 서버가 계산). 옛 서버에는 없다 */
  currentStageId?: string | null;
  /** 이 활동을 날짜로 줄 세우는 날(서울 날짜 `yyyy-MM-dd`): 다음 일정이 있으면 그 날, 없으면 마지막 일정의 날. 모르면 null */
  date?: string | null;
  /** 고른 구분으로 해석한 값. 행에는 장소와 일정 제목, 단계 기록에는 선발 일정의 선택지와 내 기록을 쓴다 */
  resolved: {
    place: Place | null;
    schedules: ResolvedSchedule[];
  };
  /** 수료(V61). 참가자가 아니거나 수료가 아니면 null. 옛 서버에는 없다 */
  completion?: Completion | null;
  /** 담은 활동의 줄이다(개인 기록은 kind가 PERSONAL이고 activity가 null, PersonalActivity). 옛 서버에는 없다 */
  kind?: 'ACTIVITY';
  /** 본인이 남긴 기록인지(화면의 "본인이 기록함"): 앱 참여 신청이 아닌 기록. 옛 서버에는 없다 */
  selfRecorded?: boolean;
  /** 수집한 활동에 "참여했어요"를 누른 때(본인 기록의 참가 확정). 없으면 null */
  attendedAt?: string | null;
  /** 호스트가 연 활동에 "참여했어요"로 낸 참여 확인 요청인지. 상태는 approvalStatus(PENDING이면 "확인 기다리는 중") */
  confirmationRequest?: boolean;
  /** 참여 확인 요청에서 수료했다고 했는지 */
  requestedCompletion?: boolean;
  activity: ActivitySummary;
};

/** 개인 기록(목록에 없는 지난 활동을 적은 것)의 요청 상태. 이어진 요청(LINKED)은 개인 기록이 아니라 그 활동의 참가 기록이다 */
export type PersonalRequestStatus = 'PENDING' | 'REJECTED';

/** 지난 활동 등록 요청의 값(요청 본문과 같은 칸). from · to는 `yyyy-MM`이고 to가 null이면 아직 하는 중이다 */
export type PastActivityValues = {
  name: string;
  organizationId: string | null;
  organizationName: string | null;
  kind: ProgramKind;
  from: string;
  to: string | null;
  url: string | null;
  completed: boolean;
};

/** 요청 하나를 고칠 때 폼이 받는 값: 쓴 값과 요청 id(고치기 · 지우기), 고른 조직 */
export type PastActivityEditable = PastActivityValues & {
  id: string;
  organization: { id: string; name: string } | null;
};

/** 개인 기록의 값(내 활동 · 명함 활동 기록의 personal). id는 요청 id라 고치기 · 지우기에 쓴다 */
export type PersonalRecord = PastActivityEditable & {
  requestStatus: PersonalRequestStatus;
  reason: string | null;
};

/**
 * 개인 기록 한 줄(서버 docs/api/participation.md "지난 활동 추가"): 활동이 없어 activityId · activity가 null이고 kind가 PERSONAL이다.
 * 내 활동 목록 · 프로필 활동 기록에 섞여 나온다
 */
export type PersonalActivity = {
  kind: 'PERSONAL';
  activityId: null;
  activity: null;
  status: 'PARTICIPATING' | 'WAITING' | 'ENDED' | null;
  endReason?: 'FAILED' | 'PERIOD_OVER' | null;
  date?: string | null;
  savedAt: string;
  completion?: Completion | null;
  selfRecorded?: boolean;
  personal: PersonalRecord;
};

/** 내 활동 목록의 줄: 담은 활동 아니면 개인 기록. 활동 행에 맞추는 화면은 isPersonal로 개인 기록을 건너뛴다 */
export type MyEntry = MyActivity | PersonalActivity;

/** 지난 활동 등록 요청(GET /v1/past-activity-requests/me의 항목). LINKED면 activity가 그 활동이다 */
export type PastActivityRequest = PastActivityEditable & {
  status: 'PENDING' | 'LINKED' | 'REJECTED';
  activityId: string | null;
  activity: ActivitySummary | null;
  reason: string | null;
  createdAt: string;
  decidedAt: string | null;
  /** 운영자 응답에만. 프로필이 없으면 null */
  requester?: { id: string; handle: string; name: string } | null;
};

/** 선발 단계 표시(발표 전). 결과를 알리는 방식이 바로 알림이면 표시가 곧 발표다 */
export type StageMark = 'PASSED' | 'FAILED';

/** 선발 단계(GET …/selection의 stages). 단계를 적지 않은 활동은 단계가 하나이고 id · name이 null이다 */
export type SelectionStageRef = { id: string | null; name: string | null };

/** 상태 선택지(선발 과정의 일정에만): 통과 · 탈락 · 운영자가 더한 그 밖의 것(예비 합격 등) */
export type StatusOption = {
  id: string;
  kind: 'PASSED' | 'FAILED' | 'OTHER';
  label: string;
};

/** 고른 구분으로 해석한 일정 하나. record는 지원함일 때 내가 남긴 단계 기록 */
export type ResolvedSchedule = {
  id: string;
  title: string;
  /** 활동 일정의 반복 · 보강 · 회차 예외(활동 응답의 일정과 같은 칸, 서버 #262). 옛 서버에는 없다 */
  repeat?: ScheduleRepeat | null;
  makeup?: boolean;
  exceptions?: OccurrenceChange[];
  phase?: 'SELECTION' | 'ACTIVITY';
  /** 일정의 시작(선발 단계에서는 발표 시각). 날짜만 있으면 time이 null이다 */
  from?: Moment | null;
  statusOptions?: StatusOption[];
  record?: {
    statusOptionId: string;
    kind: StatusOption['kind'];
    label: string;
    recordedAt: string;
  } | null;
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
  /** 호스트가 수료로 표시한 시각(V61). 없으면 null */
  completedAt?: string | null;
  /** 호스트가 연 활동에 "참여했어요"로 낸 참여 확인 요청인지(지난 활동 추가). 옛 서버에는 없다 */
  confirmationRequest?: boolean;
  /** 참여 확인 요청에서 수료했다고 했는지 */
  requestedCompletion?: boolean;
  /** 지금 구분 항목(V60). 옛 서버에는 없다 */
  trackIds?: string[];
  /** 팀으로 지원했으면 그 팀(서버 #275 V74). 개인 신청 · 옛 서버는 null · 없음. 지원한 팀에서 신청을 둔 채 빠지면 비워진다(#281) */
  teamId?: string | null;
  /** 지금 든 팀(지원한 팀 · 활동 안에서 꾸린 팀 · 호스트가 나눈 팀, 서버 #281). 없으면 null, 옛 서버는 없음 */
  currentTeamId?: string | null;
  /** 선발 진행(V60): 대기 중일 때 지금 단계와 발표 전 표시, 단계 발표로 거절됐으면 그 단계 */
  selection?: {
    currentStage: SelectionStageRef | null;
    mark: StageMark | null;
    failedStage: SelectionStageRef | null;
    /** 지금 단계가 그 사람의 마지막 단계인지(합격을 발표하면 확정, #259). 대기가 아니거나 옛 서버면 없다 */
    lastStage?: boolean | null;
    /** 지금 단계 다음에 그 사람이 거칠 단계(#259) */
    nextStage?: { id: string; name: string } | null;
  } | null;
};

/** 결과를 알리는 방식: 바로 알림(기본) · 한꺼번에 발표 */
export type ResultNotice = 'IMMEDIATE' | 'BATCH';

/** 활동의 선발 설정(GET /v1/activities/{id}/selection) */
export type SelectionSetting = {
  resultNotice: ResultNotice;
  stages: { id: string; name: string }[];
};

/** 발표 미리 보기(GET …/selection-announcement-preview, #259): 발표와 같은 계산. 정원을 넘으면 발표가 409 FULL이다 */
export type AnnouncePreview = AnnounceResult & {
  overCapacity: boolean;
  capacity: number | null;
  approvedAfter: number;
  /** 정원을 둔 트랙 가운데 넘는 것이 있다. true면 발표가 409 TRACK_FULL이다(서버 #272, 옛 서버에는 없다) */
  overTrackCapacity?: boolean;
  /** 정원을 둔 트랙마다 발표 뒤 확정된 수(묶음 · 항목 순서). over는 이번에 그 트랙으로 확정되는 사람이 있고 정원을 넘는 것 */
  tracks?: {
    trackId: string;
    capacity: number;
    approvedAfter: number;
    over: boolean;
  }[];
};

/** 발표 결과(POST …/selection-announcements): 다음 단계로 · 확정 · 거절된 수 */
export type AnnounceResult = {
  advanced: number;
  confirmed: number;
  rejected: number;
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

/** 수료(V61). recordedBy가 SELF면 본인이 남긴 기록이다("본인이 기록함") */
export type Completion = { completedAt: string; recordedBy: 'HOST' | 'SELF' };
