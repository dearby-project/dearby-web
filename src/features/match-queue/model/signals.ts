/**
 * 맞춤 대기열이 서버에 보낼 신호(시안 "맞춤 대기열 화면", 계약 "맞춤 대기열" 2026-10-24). 프로그램 id 기준이다.
 * 신호를 받는 서버 API가 아직 없어 이름만 한 곳에 모아 둔다: 화면은 sendQueueSignal만 부르고, API가 생기면 이 함수만 채운다.
 */
export const QUEUE_SIGNAL = {
  /** 관심 없음 */
  DISMISS: 'DISMISS',
  /** 건너뛰기 · 아래 카드로 넘김: 카드를 본 지 SKIP_EARLY_WITHIN 안 */
  SKIP_EARLY: 'SKIP_EARLY',
  /** 건너뛰기 · 아래 카드로 넘김: 그보다 오래 본 뒤(끝까지 봄) */
  COMPLETE: 'COMPLETE',
  /** 팔로우(프로그램 팔로우) */
  LIKE: 'LIKE',
  /** 카드나 ⓘ를 눌러 프로그램 화면을 봄 */
  OPEN_DETAIL: 'OPEN_DETAIL',
  /** ⋯ 메뉴의 "이 분야는 덜 보기"(시안 "분야 팔로우"의 반대 신호) */
  LESS_FIELD: 'LESS_FIELD',
  /** ⋯ 메뉴의 "이 프로그램 숨기기"(계약 "시리즈 숨기기") */
  HIDE_PROGRAM: 'HIDE_PROGRAM',
} as const;

export type QueueSignal = (typeof QUEUE_SIGNAL)[keyof typeof QUEUE_SIGNAL];

/** 건너뛰기를 SKIP_EARLY로 보는 시간(ms) */
export const SKIP_EARLY_WITHIN = 3000;

/** 신호를 보낸다. 지금은 보낼 곳이 없어 아무것도 하지 않는다 */
// oxlint-disable-next-line no-unused-vars
export function sendQueueSignal(signal: QueueSignal, programId: string) {}
