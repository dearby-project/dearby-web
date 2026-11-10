import type { ActivityKind, Step, Thumb } from '@dearby/design-system';

/** 조직 · 프로그램(행의 조직 줄) */
export type ActivityHost = {
  logo?: string;
  initial?: string;
  organization: string;
  program: string;
};

/** 구분 묶음(캠퍼스 · 트랙). 값은 줄이지 않고 모두 보인다 */
export type ActivityBundle = {
  kind: 'campus' | 'track';
  label: string;
  values: string[];
};

/** 상세의 일정 묶음(선발 과정 · 활동 일정). time이 참이면 시각까지 쓰고 마감으로 본다 */
export type ActivitySchedule = {
  title: string;
  items: { title: string; at: string; time?: boolean }[];
};

/** 활동 한 개. 날짜는 시간대가 붙은 ISO 문자열 */
export type HomeActivity = {
  id: string;
  programId: string;
  kind: ActivityKind;
  title: string;
  host: ActivityHost;
  thumb: Thumb;
  /** 상세 커버(없으면 커버 없이 머리부터) */
  cover?: string;
  /** 모집 기간. 없으면 모집 목록에 나오지 않는다(내 활동에만 있는 활동) */
  recruit?: { from?: string; to?: string };
  /** 짧은 장소(시·도 + 구·군) */
  placeShort?: string;
  bundles?: ActivityBundle[];
  /** 상세의 장소 줄(없으면 placeShort) */
  placeDetail?: string;
  /** 상세의 활동 줄 */
  period?: string;
  /** 구분(캠퍼스 · 트랙)을 고르는 활동 */
  picker?: boolean;
  /** 상세의 일정 묶음. 없으면 모집 마감(시작) 한 줄만 그린다 */
  schedule?: ActivitySchedule[];
  /** 일정 카드 아래 안내 */
  note?: string;
  /** 신청하는 곳(공식 사이트). 없으면 신청 버튼을 누를 수 없다 */
  applyUrl?: string;
};

/** 내 활동의 상태. 홈은 이 순서로 늘어놓는다 */
export type MyActivityStatus = 'participating' | 'waiting' | 'selecting';

/** 내가 담은 활동: 상태 · 다음 일정 · 진행 단계 */
export type MyActivity = {
  activityId: string;
  status: MyActivityStatus;
  /** 다음 일정(참여 중이면 종료) */
  next: { label: string; at: string };
  /** 고른 구분으로 해석한 장소 */
  placeShort?: string;
  steps: Step[];
  more?: number;
  timetable?: boolean;
};

/** 맞춤 대기열 카드의 태그 칩 */
export type QueueTag = {
  icon: 'eligibility' | 'period' | 'free' | 'benefit' | 'field';
  label?: string;
  text: string;
};

/** 추천 이유 칩(둘까지) */
export type QueueReason = { kind: 'follow' | 'similar'; text: string };

/** 맞춤 대기열의 프로그램 한 장 */
export type QueueProgram = {
  id: string;
  kind: ActivityKind;
  title: string;
  organization: string;
  logo?: string;
  /** 전면 커버. 없으면 로고와 브랜드 색 바탕 */
  cover?: string;
  color?: string;
  tags: QueueTag[];
  reasons: QueueReason[];
  /** 모집 마감 */
  deadline?: string;
  /** 모집 예정이면 모집 시작(마감 대신) */
  opensAt?: string;
  /** 프로그램 화면의 분야 칩 */
  fields: string[];
  desc: string;
  /** 모집 중 · 모집 예정 · 지난 활동 개수 */
  counts: [number, number, number];
  /** 이 프로그램의 활동 id(모집 중 · 모집 예정) */
  activityIds: string[];
};
