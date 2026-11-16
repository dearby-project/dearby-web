import type { Moment, MomentRange, Schedule, TrackIcon } from './activity';

// 활동의 타임라인(dearby-server docs/api/participation.md "선발 단계 묶기" · "선발 과정 selection" · "활동의 타임라인")

/** 단계 안의 일정 하나(진행 일시 · 발표). 날짜를 가렸으면(datesHidden) from · to · dateLabel이 모두 null이다 */
export type StageStep = {
  scheduleId: string;
  title: string;
  from: Moment | null;
  to: Moment | null;
  dateLabel: string | null;
};

/** 내 진행 상태: 지나간 단계 · 지금 단계 · 남은 단계 · 탈락을 남긴 단계 */
export type StageStatus = 'PASSED' | 'CURRENT' | 'UPCOMING' | 'FAILED';

/** 선발 단계 하나: 진행 일정들(steps)과 발표(announcement). 이름은 첫 진행 일정의 제목이다 */
export type SelectionStage = {
  id: string;
  name: string;
  steps: StageStep[];
  announcement: StageStep | null;
  /** 지원함으로 담은 내 구분일 때만 있다. 방문자와 다른 구분을 둘러볼 때는 null */
  status: StageStatus | null;
};

export type Selection = {
  stages: SelectionStage[];
  currentStageId: string | null;
  /** 지금 단계의 진행 일정이 모두 지나 발표만 남았는지 */
  awaitingResult: boolean;
  /** 지금 단계에서 다음에 올 날짜: 지나지 않은 첫 진행 일정(STEP), 없으면 발표(ANNOUNCEMENT). 모르면 null */
  next: {
    kind: 'STEP' | 'ANNOUNCEMENT';
    scheduleId: string;
    at: Moment;
  } | null;
};

/** 일정이 갈려 골라야 하는 구분과 그 항목 */
export type TrackChoiceGroup = {
  id: string;
  label: string;
  /** 화면에 그대로 쓰는 이름("캠퍼스", "과정") */
  name: string;
  icon: TrackIcon | null;
  tracks: { id: string; name: string }[];
};

/** 활동 상세의 선발 과정 카드와 일정 카드의 재료(GET /v1/activities/{id}/timeline?trackIds=) */
export type ActivityTimeline = {
  activityId: string;
  trackChoice: {
    /** 이 활동의 일정이 구분에 따라 갈리는지 */
    required: boolean;
    groups: TrackChoiceGroup[];
    /** 이번 응답을 계산한 항목(묶음 순서) */
    trackIds: string[];
    /** 내 참가 기록이 고른 구분. 담지 않았거나 토큰이 없으면 null */
    myTrackIds: string[] | null;
    /** 이번 응답이 내 구분으로 계산한 것인지 */
    mine: boolean;
  };
  /** 갈리는 구분을 다 고르지 않아 날짜를 주지 않았다(단계 이름만 온다) */
  datesHidden: boolean;
  selection: Selection;
  /** 고른 구분으로 해석한 활동 기간(개강 · 수료). 날짜를 가렸으면 null */
  period: MomentRange | null;
  /** 고른 구분으로 해석한 활동 일정(phase ACTIVITY). 날짜를 가렸으면 빈 목록 */
  schedules: Schedule[];
};
