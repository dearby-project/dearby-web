import type { ActivityKind, Thumb } from '@dearby/design-system';

/** 대기열 프로그램 화면의 "모집 중" 행으로 싣는 예시 활동 */
export type QueueActivity = {
  id: string;
  kind: ActivityKind;
  title: string;
  host: { logo?: string; initial?: string; text: string };
  thumb: Thumb;
  /** 모집 마감(시간대가 붙은 ISO 문자열) */
  deadline: string;
  placeShort?: string;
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
